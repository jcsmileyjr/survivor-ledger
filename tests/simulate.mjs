// Plays many bot games against the engine and checks the rules hold.
// Run:  node tests/simulate.mjs [gamesPerBot]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as E from '../js/engine.js';
import { rand, pick, chance } from '../js/rng.js';
import { isSlowDecay } from '../js/derived.js';
import { fireEvent } from '../js/events.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
const data = E.buildData(read('game_data.json'), read('events.json'));
const N = Number(process.argv[2] || 300);
const MAX_DAYS = 80;

const failures = [];
const fail = (msg, seed, bot) => { if (failures.length < 25) failures.push(`[${bot} seed ${seed}] ${msg}`); };

// A bot has its own random generator so it never disturbs the game's.
function botRng(seed) { const s = { rng: (seed * 7919 + 13) >>> 0 }; return s; }

function resolveEvents(state, bot, br) {
  let guard = 0;
  while (state.pendingEvents.length && !state.ending) {
    if (++guard > 50) throw new Error('event loop');
    const item = state.pendingEvents[0];
    const choices = E.listChoices(state, data, item).filter((c) => c.ok);
    if (!choices.length) throw new Error('pending event with no available choice: ' + item.eventId);
    let c = pick(br, choices);
    if (bot === 'smart') {
      // prefer verifying, warning, reporting and helping over confronting
      const pref = ['verify', 'warn', 'report', 'give', 'search', 'question', 'let_in', 'negotiate', 'flee'];
      c = choices.find((x) => pref.includes(x.id)) || c;
    }
    const sub = c.subChoices ? pick(br, c.subChoices.filter((s) => s.ok)) : null;
    E.chooseOption(state, data, item.uid, c.id, sub?.id ?? null);
  }
}

function dayActions(state, bot, br) {
  const ids = Object.keys(state.contacts);
  const reachable = ids.filter((id) => state.contacts[id].known && ['active', 'injured', 'unknown'].includes(state.contacts[id].status));
  const tries = bot === 'random' ? 3 : 4;
  for (let i = 0; i < tries && state.actionsLeft > 0 && !state.pendingEvents.length && !state.ending; i++) {
    try {
      const roll = rand(br);
      if (bot === 'feeder') {
        // keep the contacts who can starve fed, then spread contact so nobody goes Missing
        const hungry = reachable.filter((id) => state.contacts[id].food !== null && state.contacts[id].food <= 2 && state.supplies.food > 6);
        if (hungry.length) { E.giveHelp(state, data, hungry[0], 'food', 1); continue; }
        const stale = reachable.sort((a, b) => state.contacts[a].lastSeenDay - state.contacts[b].lastSeenDay)[0];
        if (stale && state.supplies.batteries > 0) { E.radioCheckIn(state, data, stale); continue; }
      }
      if (roll < 0.4 && reachable.length) E.radioCheckIn(state, data, pick(br, reachable));
      else if (roll < 0.8) E.visit(state, data, pick(br, data.locations.filter((l) => l.residents)).id);
      else if (roll < 0.9 && reachable.length) E.giveHelp(state, data, pick(br, reachable), pick(br, ['scrap', 'food', 'medicine']), 1);
      else if (reachable.length) E.trade(state, data, pick(br, reachable), { scrap: 2 }, { fuel: 1 });
    } catch (e) {
      if (!/Already|No |Not enough|Keep at least|Cannot reach|They will not|waiting|Nothing/.test(e.message)) throw e; // rule refusals are fine
    }
  }
}

function checkInvariants(state, seed, bot) {
  for (const [k, v] of Object.entries(state.supplies)) if (v < 0 || !Number.isFinite(v)) fail(`supply ${k} = ${v}`, seed, bot);
  for (const [id, c] of Object.entries(state.contacts)) {
    if (c.baseTrust < 1 || c.baseTrust > 5) fail(`trust out of range ${id}`, seed, bot);
    if (c.food !== null && (c.food < 0 || c.food > 5)) fail(`food out of range ${id}=${c.food}`, seed, bot);
    if (c.status === 'dead' && !state.memorial.some((m) => m.id === id)) fail(`dead ${id} not in memorial`, seed, bot);
  }
  if (state.contacts[state.story.villainId]?.food !== null && state.contacts[state.story.villainId]) fail('villain has food', seed, bot);
  const j = state.journal.map((x) => x.text).join('\n');
  const left = j.match(/\{\w+\}/);
  if (left) fail('unfilled placeholder in journal: ' + left[0], seed, bot);
}

const stats = {};
for (const bot of ['idle', 'random', 'smart', 'feeder']) {
  const s = (stats[bot] = { games: 0, endings: {}, days: [], aliveAtEnd: [], firstDeath: [], deaths: 0, eventsSeen: {}, order: 0 });
  for (let seed = 1; seed <= N; seed++) {
    const br = botRng(seed);
    let state = E.newGame(data, seed);
    // save/load round trip at start
    const store = E.memoryStorage();
    E.saveGame(state, store);
    const copy = E.loadGame(store);
    if (JSON.stringify(copy) !== JSON.stringify(state)) fail('save/load changed the state', seed, bot);

    // schedule invariants
    const sc = state.schedule;
    if (sc.event3Day === sc.event4Day) fail('betrayals on same day', seed, bot);
    if (sc.event7Day < Math.max(sc.event3Day, sc.event4Day) + 2) fail('event 7 too early', seed, bot);
    for (const d of [sc.event3Day, sc.event4Day]) if (d < 4 || d > 10) fail('betrayal day out of window', seed, bot);
    // placement invariants
    const locs = new Set(Object.values(state.contacts).map((c) => c.location));
    for (const l of data.locations.filter((x) => x.residents)) if (!locs.has(l.id)) fail('empty location ' + l.id, seed, bot);
    if (locs.has('shelter')) fail('someone starts in shelter', seed, bot);
    if (state.contacts.bishop.location !== 'dam' || !state.contacts.bishop.known) fail('bishop not at dam in ledger', seed, bot);
    const ledger = Object.values(state.contacts).filter((c) => c.known);
    if (ledger.length !== 5) fail('starting ledger size ' + ledger.length, seed, bot);

    let firstDeath = null;
    try {
      while (!state.ending && state.day < MAX_DAYS) {
        resolveEvents(state, bot, br);
        if (state.ending) break;
        dayActions(state, bot, br);
        resolveEvents(state, bot, br);
        if (state.ending) break;
        E.endDay(state, data);
        for (const p of state.pendingEvents) s.eventsSeen[p.eventId] = (s.eventsSeen[p.eventId] || 0) + 1;
        checkInvariants(state, seed, bot);
        if (firstDeath === null && state.memorial.some((m) => m.cause === 'starvation')) firstDeath = state.day;
        // save and reload mid-game, as a page refresh would
        E.saveGame(state, store);
        state = E.loadGame(store);
      }
    } catch (e) {
      fail('exception: ' + e.stack.split('\n').slice(0, 3).join(' | '), seed, bot);
      continue;
    }
    s.games++;
    if (!state.ending) { fail('no ending after ' + MAX_DAYS + ' days', seed, bot); continue; }
    s.endings[state.ending.id] = (s.endings[state.ending.id] || 0) + 1;
    s.days.push(state.day);
    s.aliveAtEnd.push(E.contactsAlive(state));
    s.deaths += state.memorial.filter((m) => m.cause === 'starvation').length;
    if (firstDeath !== null) s.firstDeath.push(firstDeath);
    const text = E.renderEnding(state, data).lines.join(' ');
    if (/\{\w+\}/.test(text)) fail('unfilled placeholder in ending: ' + text.match(/\{\w+\}/)[0], seed, bot);
    checkInvariants(state, seed, bot);
  }
}

// Deterministic checks of the food table: unfed contacts die on the days the rules say.
{
  const table = [];
  for (const slow of [false, true]) for (const start of [3, 4, 5]) {
    const state = E.newGame(data, 99);
    // keep the player alive and everyone in contact so only food matters
    const id = slow ? 'lin' : 'dave';
    state.contacts[id].food = start;
    let died = null;
    for (let d = 2; d <= 30 && died === null; d++) {
      state.day = d - 1; state.supplies.water = 99; state.supplies.food = 99;
      state.pendingEvents = []; state.ending = null;
      for (const c of Object.values(state.contacts)) if (c.known) c.lastSeenDay = d; // nobody goes Missing
      state.contacts[id].known = true; state.contacts[id].status = 'active'; state.contacts[id].lastSeenDay = d;
      E.endDay(state, data);
      if (state.contacts[id].status === 'dead') died = state.day;
    }
    table.push({ who: id, slow, start, diedOnDay: died, slowFlag: isSlowDecay(state, data, id) });
  }
  const expect = { false: { 3: 6, 4: 8, 5: 10 }, true: { 3: 12, 4: 16, 5: 20 } };
  for (const r of table) if (r.diedOnDay !== expect[r.slow][r.start]) failures.push(`FOOD TABLE: ${r.who} start ${r.start} died day ${r.diedOnDay}, expected ${expect[r.slow][r.start]}`);
  console.log('\nFood table (unfed contact, day of death):');
  console.table(table.map((r) => ({ contact: r.who, startFood: r.start, diedOnDay: r.diedOnDay })));
}


// Targeted scenarios: the paths bots almost never reach (wins, escapes, replacements, confrontations).
{
  const ok = (cond, msg) => { if (!cond) failures.push('SCENARIO: ' + msg); };
  const fresh = (seed = 5) => E.newGame(data, seed);
  const choose = (s, item, id, sub) => E.chooseOption(s, data, item.uid, id, sub);
  const meetAll = (s) => Object.values(s.contacts).forEach((c) => { c.known = true; c.status = 'active'; c.lastSeenDay = s.day; });

  // Event 7 endings
  for (const [name, setup, pickId, expectEnd] of [
    ['exposed with Ortiz at 5', (s) => { s.contacts.ortiz.baseTrust = 5; }, 'warn', 'exposed'],
    ['warn without enough trust', (s) => { s.contacts.ortiz.baseTrust = 4; }, 'warn', 'bishops_victory'],
    ['escape with 5 Fuel', (s) => { s.supplies.fuel = 5; }, 'flee', 'escape'],
    ['flee with 4 Fuel', (s) => { s.supplies.fuel = 4; }, 'flee', 'bishops_victory'],
    ['confront', () => {}, 'confront', 'bishops_victory'],
  ]) {
    const s = fresh(); meetAll(s); setup(s);
    const item = fireEvent(s, data, 'e7_bishops_secret');
    choose(s, item, pickId);
    ok(s.ending?.id === expectEnd, `${name}: got ${s.ending?.id}, wanted ${expectEnd}`);
    const text = E.renderEnding(s, data).lines.join(' ');
    ok(!/\{\w+\}/.test(text), `${name}: ending has unfilled placeholder`);
  }

  // Exposed is impossible if Ortiz is gone (decided: option 4)
  { const s = fresh(); meetAll(s); s.contacts.ortiz.baseTrust = 5; s.contacts.ortiz.status = 'dead';
    const item = fireEvent(s, data, 'e7_bishops_secret'); choose(s, item, 'warn');
    ok(s.ending.id === 'bishops_victory', 'dead Ortiz must make Exposed fail'); }

  // Dead agent is replaced; substitute is revealed as Raider after the choice
  { const s = fresh(); meetAll(s); s.contacts.static.status = 'dead';
    const item = fireEvent(s, data, 'e3_supplies_missing');
    const sub = item.actors.agent;
    ok(sub !== 'static' && s.story.agents.includes(sub), 'substitute not recorded');
    ok(s.story.substitutes.static === sub, 'substitutes map missing');
    choose(s, item, 'let_go');
    ok(s.contacts[sub].faction === 'raiders', 'substitute not revealed as Raiders');
    ok(s.story.betrayalsSeen.includes(sub), 'betrayal not logged'); }

  // Missing villain is replaced by a promoted contact; with nobody left, a new Raider leader arrives
  { const s = fresh(); meetAll(s); s.contacts.bishop.status = 'missing';
    const item = fireEvent(s, data, 'e7_bishops_secret');
    const v = s.story.villainId;
    ok(v !== 'bishop' && !['maya', 'static'].includes(v), 'bad promotion: ' + v);
    ok(s.contacts[v].food === null && s.contacts[v].faction === 'raiders', 'promoted villain not exempt/revealed');
    choose(s, item, 'confront'); ok(s.ending, 'no ending after promotion'); }
  { const s = fresh(); meetAll(s);
    for (const [id, c] of Object.entries(s.contacts)) if (!['maya', 'static'].includes(id)) c.status = 'dead';
    const item = fireEvent(s, data, 'e7_bishops_secret');
    const v = s.story.villainId;
    ok(v.startsWith('villain_') && s.contacts[v].profile.name === 'Cade', 'fallback villain missing');
    ok(s.journal.some((j) => /Cade turned up/.test(j.text)), 'arrival line missing');
    choose(s, item, 'confront');
    ok(E.renderEnding(s, data).lines.join(' ').includes('Cade'), 'ending does not name the new villain'); }

  // Cornered, and the three confrontation answers
  { const s = fresh(); meetAll(s); s.supplies.fuel = 0; s.supplies.scrap = 1; s.supplies.medicine = 0;
    fireEvent(s, data, 't_confrontation', { hostile: 'dave' });
    ok(s.ending?.id === 'cornered', 'should be cornered with nothing to answer with');
    ok(E.renderEnding(s, data).lines.join(' ').includes('Dave'), 'cornered text should name the hostile contact'); }
  { const s = fresh(); meetAll(s); s.supplies.fuel = 2; const item = fireEvent(s, data, 't_confrontation', { hostile: 'dave' });
    choose(s, item, 'flee'); ok(s.supplies.fuel === 1 && s.cooldowns.dave > s.day, 'flee should cost 1 Fuel and set a cooldown'); }
  { const s = fresh(); meetAll(s); s.supplies.scrap = 6; s.supplies.fuel = 0; const item = fireEvent(s, data, 't_confrontation', { hostile: 'dave' });
    choose(s, item, 'negotiate'); ok(s.supplies.scrap === 4, 'negotiate should cost 2 Scrap'); ok(s.journal.at(-1).text.includes('2 Scrap'), 'cost text'); }
  { const s = fresh(); meetAll(s); s.supplies.scrap = 0; s.supplies.fuel = 0; s.supplies.medicine = 3;
    const item = fireEvent(s, data, 't_confrontation', { hostile: 'dave' });
    choose(s, item, 'negotiate'); ok(s.supplies.medicine === 2, 'negotiate falls back to 1 Medicine'); }
  { const s = fresh(); meetAll(s); s.supplies.fuel = 0; s.supplies.scrap = 0; s.supplies.medicine = 0;
    // an ally with trust 4+ at the same location lets the player fight
    const here = s.contacts.dave.location; s.contacts.ortiz.location = here; s.contacts.ortiz.baseTrust = 4;
    const item = fireEvent(s, data, 't_confrontation', { hostile: 'dave' });
    ok(!s.ending && item.actors.ally === 'ortiz', 'ally should be found'); choose(s, item, 'fight'); }

  // Stranger: question first, then decide
  { const s = fresh(); const item = fireEvent(s, data, 'e5_stranger'); const id = item.actors.stranger;
    ok(!s.contacts[id].known, 'stranger should start unmet');
    choose(s, item, 'question');
    ok(s.pendingEvents.length === 1 && item.restrict.join() === 'let_in,turn_away', 'question should leave let in / turn away');
    ok(s.contacts[id].skillsRevealed, 'skills should be revealed');
    choose(s, item, 'let_in'); ok(s.contacts[id].known && s.pendingEvents.length === 0, 'let in should add to ledger'); }
  { const s = fresh(); const item = fireEvent(s, data, 'e5_stranger'); const id = item.actors.stranger;
    choose(s, item, 'turn_away'); ok(!s.contacts[id].known, 'turned away stranger should not be known'); }

  // Arrivals: every 2 contacts lost (Missing or starved) bring a stranger the next day, while 3 or fewer are Active
  {
    const clearEvents = (s) => {
      for (let n = 0; s.pendingEvents.length && !s.ending && n < 10; n++) {
        const it = s.pendingEvents[0];
        const ch = E.listChoices(s, data, it).find((c) => c.ok);
        E.chooseOption(s, data, it.uid, ch.id, ch.subChoices?.find((x) => x.ok)?.id ?? null);
      }
    };
    // Everyone active, then Static, Old Tom and Bishop removed. Maya, Dave and Ortiz stay (3 Active). Rhea and Lin are the two that will be lost.
    const thin = (keep = ['maya', 'dave', 'ortiz']) => {
      const s = fresh(); meetAll(s); s.eventFires.e5_stranger = 99; // no random stranger muddying the test
      for (const id of ['static', 'old_tom', 'bishop']) if (!keep.includes(id)) s.contacts[id].status = 'dead';
      return s;
    };
    const strangers = (s) => s.pendingEvents.filter((p) => p.eventId === 'e5_stranger');

    { const s = thin(); s.contacts.rhea.lastSeenDay = -5; s.contacts.lin.lastSeenDay = -5;
      E.endDay(s, data);
      ok(s.contacts.rhea.status === 'missing' && s.contacts.lin.status === 'missing', 'arrivals: setup should mark two Missing');
      ok(strangers(s).length === 0, 'arrivals: no stranger on the day of the losses');
      ok(s.arrivals.lost === 0 && s.arrivals.dueDay === 3, `arrivals: counter should reset and be due day 3 (got ${JSON.stringify(s.arrivals)})`);
      clearEvents(s); E.endDay(s, data);
      const st = strangers(s);
      ok(st.length === 1, 'arrivals: one stranger the day after');
      if (st.length) { const loc = s.contacts[st[0].actors.stranger].location; ok(loc !== 'shelter' && data.locations.find((l) => l.id === loc)?.residents, 'arrivals: stranger should live somewhere visitable, got ' + loc); }
      ok(s.arrivals.dueDay === null, 'arrivals: due day should clear after the arrival'); }

    { const s = thin(['maya', 'dave', 'ortiz', 'static']); s.contacts.rhea.lastSeenDay = -5; s.contacts.lin.lastSeenDay = -5;
      E.endDay(s, data); clearEvents(s); E.endDay(s, data);
      ok(strangers(s).length === 0, 'arrivals: no stranger while more than 3 are Active'); }

    { const s = thin(); s.contacts.rhea.lastSeenDay = -5; s.contacts.lin.lastSeenDay = 0; // Rhea lost on day 2, Lin on day 3
      E.endDay(s, data); clearEvents(s);
      ok(s.arrivals.lost === 1 && s.arrivals.dueDay === null, 'arrivals: one loss should only be counted');
      E.endDay(s, data); clearEvents(s);
      ok(s.arrivals.lost === 0 && s.arrivals.dueDay === 4, 'arrivals: second loss should schedule day 4'); }

    // Day 4 is when every contact's Food drops (it is a multiple of both 2 and 4), so slow eaters starve too
    { const s = thin(); s.day = 3; Object.values(s.contacts).forEach((c) => { c.lastSeenDay = 3; });
      s.contacts.rhea.food = 1; s.contacts.lin.food = 1;
      E.endDay(s, data);
      ok(s.contacts.rhea.status === 'dead' && s.contacts.lin.status === 'dead', 'arrivals: setup should starve two');
      ok(s.arrivals.dueDay === 5, 'arrivals: starvation should count as a loss'); }

    { const s = thin(); delete s.arrivals; s.contacts.rhea.lastSeenDay = -5; E.endDay(s, data);
      ok(s.arrivals?.lost === 1, 'arrivals: an old save without the counter should still work'); }

    const names = data.strangerGenerator.names;
    ok(names.length === 15 && new Set(names).size === 15, 'arrivals: need 15 distinct stranger names');
    const homes = new Set();
    for (let seed = 1; seed <= 40; seed++) { const s = fresh(seed); const it = fireEvent(s, data, 'e5_stranger'); homes.add(s.contacts[it.actors.stranger].location); }
    ok(!homes.has('shelter') && homes.size > 1, 'arrivals: stranger homes should vary and never be the Shelter');
  }

  // Event 1: honest wording in the disagreement line, and Lin hidden when neither Lin nor Static is known
  { const s = fresh(); meetAll(s); const item = fireEvent(s, data, 'e1_bridge'); item.rolls.staticLies = true; item.rolls.rumorTrue = true;
    item.vars.lin_says = 'fine'; item.vars.static_says = 'out';
    choose(s, item, 'verify', 'radio');
    ok(/Lin says fine\. Static says out/.test(s.journal.at(-1).text), 'disagreement line wrong: ' + s.journal.at(-1).text); }
  { const s = fresh(); for (const id of ['lin', 'static']) { s.contacts[id].known = false; s.contacts[id].status = 'unknown'; }
    const item = fireEvent(s, data, 'e1_bridge');
    const v = E.listChoices(s, data, item).find((c) => c.id === 'verify');
    ok(!v.subChoices.some((x) => x.id === 'radio'), 'radio option should be hidden'); 
    ok(v.subChoices.some((x) => x.id === 'go_look' && x.ok), 'go look should be available'); }
  { const s = fresh(); meetAll(s); const item = fireEvent(s, data, 'e1_bridge'); item.rolls.rumorTrue = true;
    const fuel = s.supplies.fuel; choose(s, item, 'verify', 'go_look');
    ok(s.supplies.fuel === fuel - 1 && s.actionsLeft === 2 && s.flags.bridgeOpen, 'go look costs 1 Fuel + 1 action and opens the bridge');
    const before = s.supplies.fuel; E.visit(s, data, 'overpass'); ok(s.supplies.fuel >= before, 'overpass visits are free once the bridge is open (the visit may even find Fuel)'); }

  // Missing check boundary and Missing is permanent
  { const s = fresh(); const id = Object.keys(s.contacts).find((x) => s.contacts[x].known && x !== 'bishop');
    E.endDay(s, data); s.pendingEvents = []; E.endDay(s, data);
    ok(s.contacts[id].status === 'active', 'still active after 2 days'); 
    s.pendingEvents = []; E.endDay(s, data);
    ok(s.contacts[id].status === 'missing', 'missing after 3 days without contact');
    ok(s.pendingEvents.some((p) => p.eventId === 'e6_gone_quiet'), 'event 6 queued'); }

  // Starvation ends the game and wins over events
  { const s = fresh(); s.supplies.water = 1; E.endDay(s, data);
    ok(s.ending?.id === 'starvation', 'starvation expected'); ok(!s.pendingEvents.length, 'no events after starvation');
    ok(E.renderEnding(s, data).lines.join(' ').includes('water'), 'starvation text should name water'); 
    let threw = false; try { E.endDay(s, data); } catch { threw = true; } ok(threw, 'cannot End Day after the game is over'); }

  // Rule refusals
  { const s = fresh(); const id = Object.keys(s.contacts).find((x) => s.contacts[x].known);
    s.supplies.food = 1; let threw = false; try { E.giveHelp(s, data, id, 'food', 1); } catch { threw = true; } ok(threw, 'must keep at least 1 Food');
    E.radioCheckIn(s, data, id); threw = false; try { E.radioCheckIn(s, data, id); } catch { threw = true; } ok(threw, 'one radio check-in per contact per day');
    const e = fireEvent(s, data, 'e5_stranger'); threw = false; try { E.endDay(s, data); } catch { threw = true; } ok(threw, 'End Day blocked while an event waits'); }

  // Saving in the middle of an event keeps everything
  { const s = fresh(); fireEvent(s, data, 'e5_stranger'); const st = E.memoryStorage(); E.saveGame(s, st);
    ok(JSON.stringify(E.loadGame(st)) === JSON.stringify(s), 'mid-event save/load'); }

  // Same seed, same game
  { const run = (seed) => { const s = fresh(seed); for (let i = 0; i < 6 && !s.ending; i++) { while (s.pendingEvents.length && !s.ending) { const it = s.pendingEvents[0]; const c = E.listChoices(s, data, it).find((x) => x.ok); E.chooseOption(s, data, it.uid, c.id, c.subChoices?.find((x) => x.ok)?.id ?? null); } if (!s.ending) E.endDay(s, data); } return JSON.stringify(s); };
    ok(run(42) === run(42), 'same seed must give the same game'); ok(run(42) !== run(43), 'different seeds should differ'); }
  console.log('Scenario checks done.');
}

const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-');
console.log(`\nSimulated ${N} games per bot (max ${MAX_DAYS} days)\n`);
for (const [bot, s] of Object.entries(stats)) {
  console.log(`== ${bot}: ${s.games} games finished`);
  console.log('   endings:', s.endings);
  console.log('   avg days:', avg(s.days), '| avg contacts alive at end:', avg(s.aliveAtEnd), '| avg starvation deaths/game:', (s.deaths / s.games).toFixed(2), '| avg day of first death:', avg(s.firstDeath), `(${s.firstDeath.length} games had one)`);
  console.log('   events queued:', s.eventsSeen);
}
console.log('\n' + (failures.length ? 'FAILURES:\n' + failures.join('\n') : 'ALL CHECKS PASSED'));
process.exit(failures.length ? 1 : 0);
