// Compares supply-runway options by playing bot games with changed data. Run: node tests/runway.mjs [games]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as E from '../js/engine.js';
import { rand, pick } from '../js/rng.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
const base = E.buildData(read('game_data.json'), read('events.json'));
const N = Number(process.argv[2] || 400);
const clone = (o) => JSON.parse(JSON.stringify(o));

const variants = {
  'A. Current (10 water, 10 food)': (d) => d,
  'B. Start 12 water, 12 food': (d) => { d.supplies.find((s) => s.id === 'water').start = 12; d.supplies.find((s) => s.id === 'food').start = 12; return d; },
  'C. Start 12 water, 14 food': (d) => { d.supplies.find((s) => s.id === 'water').start = 12; d.supplies.find((s) => s.id === 'food').start = 14; return d; },
  'D. Start 14 water, 14 food': (d) => { d.supplies.find((s) => s.id === 'water').start = 14; d.supplies.find((s) => s.id === 'food').start = 14; return d; },
  'E. Richer visits (find 70%, +3 water/food)': (d) => { for (const l of d.locations) if (l.visitYield) { l.visitYield.chance = 0.7; if (['water', 'food'].includes(l.visitYield.supply)) l.visitYield.amount = 3; } return d; },
  'F. Earlier story (betrayals on days 3-8)': (d) => { d.config.storySchedule.betrayalWindow = { minDay: 3, maxDay: 8 }; return d; },
  'G. Combo: start 12/12 + richer visits': (d) => { d = variants['B. Start 12 water, 12 food'](d); return variants['E. Richer visits (find 70%, +3 water/food)'](d); },
};

function play(data, seed, bot) {
  const br = { rng: (seed * 7919 + 13) >>> 0 };
  const s = E.newGame(data, seed);
  const answer = () => {
    while (s.pendingEvents.length && !s.ending) {
      const it = s.pendingEvents[0];
      const ch = E.listChoices(s, data, it).filter((c) => c.ok);
      const pref = ['verify', 'warn', 'report', 'give', 'search', 'question', 'let_in', 'negotiate', 'flee'];
      const c = ch.find((x) => pref.includes(x.id)) || pick(br, ch);
      const sub = c.subChoices ? pick(br, c.subChoices.filter((x) => x.ok)) : null;
      E.chooseOption(s, data, it.uid, c.id, sub?.id ?? null);
    }
  };
  const live = () => Object.keys(s.contacts).filter((id) => s.contacts[id].known && ['active', 'injured', 'unknown'].includes(s.contacts[id].status));
  const tryDo = (f) => { try { f(); return true; } catch { return false; } };
  while (!s.ending && s.day < 60) {
    answer(); if (s.ending) break;
    for (let i = 0; i < 3 && s.actionsLeft > 0 && !s.pendingEvents.length && !s.ending; i++) {
      if (bot === 'forager') {
        // a sensible player: restock when low, feed the hungry when there is spare, keep everyone in contact
        if (s.supplies.food <= 6 && tryDo(() => E.visit(s, data, 'farmstead'))) continue;
        if (s.supplies.water <= 6 && tryDo(() => E.visit(s, data, 'dam'))) continue;
        if (s.supplies.fuel <= 1 && tryDo(() => E.visit(s, data, 'overpass'))) continue;
        const hungry = live().find((id) => s.contacts[id].food !== null && s.contacts[id].food <= 2);
        if (hungry && s.supplies.food > 7 && tryDo(() => E.giveHelp(s, data, hungry, 'food', 1))) continue;
        const stale = live().sort((a, b) => s.contacts[a].lastSeenDay - s.contacts[b].lastSeenDay)[0];
        if (stale && tryDo(() => E.radioCheckIn(s, data, stale))) continue;
      } else {
        const r = rand(br);
        if (r < 0.4 && live().length) tryDo(() => E.radioCheckIn(s, data, pick(br, live())));
        else tryDo(() => E.visit(s, data, pick(br, data.locations.filter((l) => l.residents)).id));
      }
    }
    answer(); if (s.ending) break;
    E.endDay(s, data);
  }
  return { reached7: s.schedule.firedEvents.includes('e7_bishops_secret'), ending: s.ending?.id, day: s.day, alive: E.contactsAlive(s), starved: s.memorial.filter((m) => m.cause === 'starvation').length };
}

const pct = (n, d) => Math.round((100 * n) / d) + '%';
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const rows = [];
for (const [name, mod] of Object.entries(variants)) {
  for (const bot of ['random', 'forager']) {
    const data = mod(clone(base));
    const res = Array.from({ length: N }, (_, i) => play(data, i + 1, bot));
    rows.push({
      option: name, bot,
      'reach Bishop reveal': pct(res.filter((r) => r.reached7).length, N),
      'player starves first': pct(res.filter((r) => r.ending === 'starvation').length, N),
      'median last day': med(res.map((r) => r.day)),
      'avg contacts alive': (res.reduce((s, r) => s + r.alive, 0) / N).toFixed(1),
      'avg contact deaths': (res.reduce((s, r) => s + r.starved, 0) / N).toFixed(2),
    });
  }
}
console.table(rows);
