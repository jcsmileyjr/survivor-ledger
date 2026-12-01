// Events: firing them (actors, rolls, scene), listing the choices a player can pick,
// and resolving a chosen option. All event content comes from events.json.
import { rand, chance, pick, shuffle, weighted, randInt } from './rng.js';
import { addJournal, fill, snake, chooseLine } from './text.js';
import {
  info, nameOf, supplyName, locationName, skillName, shownTrust, honestDamStanding, profile,
} from './derived.js';
import { applyEffects, applyEffect, meet, setEnding, ref } from './effects.js';

export const findEvent = (data, id) =>
  data.ev.events.find((e) => e.id === id) || data.ev.templateEvents.find((e) => e.id === id);

// ---------- placeholders ----------

export function buildVars(state, data, item) {
  const v = { day: state.day, n: state.supplies.medicine };
  for (const [k, id] of Object.entries(item.actors)) {
    const nm = nameOf(state, data, id);
    v[k] = nm;
    v[snake(k)] = nm;
  }
  for (const [k, val] of Object.entries(item.vars)) {
    const out = data.supplies.some((s) => s.id === val) ? supplyName(data, val) : val;
    v[k] = out;
    v[snake(k)] = out;
  }
  return v;
}

export function journalLine(state, data, item, key) {
  const text = fill(data.ev.journal[key], buildVars(state, data, item));
  addJournal(state, text);
  return text;
}

export function renderScene(state, data, item) {
  const ev = findEvent(data, item.eventId);
  const vars = buildVars(state, data, item);
  return ev.scene.lines.map((l) =>
    l.narration
      ? { type: 'narration', text: fill(l.narration, vars) }
      : { type: 'speech', speaker: nameOf(state, data, ref(item, l.speaker)), tag: l.tag || null, text: fill(l.say, vars) },
  );
}

// ---------- costs and checks ----------

const mergeCost = (...cs) => {
  const out = { actions: 0, supplies: {} };
  for (const c of cs) {
    if (!c) continue;
    out.actions += c.actions || 0;
    for (const [k, n] of Object.entries(c.supplies || {})) out.supplies[k] = (out.supplies[k] || 0) + n;
  }
  return out;
};
const canPay = (state, cost) =>
  state.actionsLeft >= cost.actions && Object.entries(cost.supplies).every(([k, n]) => state.supplies[k] >= n);
const pay = (state, cost) => {
  state.actionsLeft -= cost.actions;
  for (const [k, n] of Object.entries(cost.supplies)) state.supplies[k] -= n;
};
const costText = (data, cost) =>
  Object.entries(cost.supplies).map(([k, n]) => `${n} ${supplyName(data, k)}`).join(' and ');

const available = (state, id) => state.contacts[id]?.known && ['active', 'unknown', 'injured'].includes(state.contacts[id].status);

function evalWhen(state, data, item, when) {
  if (!when) return true;
  for (const [k, v] of Object.entries(when.flag || {})) if (item.rolls[k] !== v) return false;
  if (when.available && !when.available.every((id) => available(state, id))) return false;
  const chk = when.check;
  if (chk) {
    if (chk.type === 'honestDamStanding' && !(honestDamStanding(state, data) >= chk.gte)) return false;
    if (chk.type === 'supply' && !(state.supplies[chk.id] >= chk.gte)) return false;
  }
  return true;
}

function isHidden(state, item, c) {
  const h = c.hideUnless;
  if (!h) return false;
  return h.mode === 'any' ? !h.available.some((id) => available(state, id)) : !h.available.every((id) => available(state, id));
}

function choiceStatus(state, data, item, ch, sub) {
  const parts = [ch.cost, sub?.cost];
  let cost = mergeCost(...parts);
  const req = ch.requires;
  if (req?.supply && !(state.supplies[req.supply.id] >= req.supply.gte)) return { ok: false, reason: 'Not enough ' + supplyName(data, req.supply.id) };
  if (req?.actorPresent && !item.actors[req.actorPresent]) return { ok: false, reason: 'Nobody to stand with you' };
  if (ch.costAnyOf) {
    const alt = ch.costAnyOf.find((a) => canPay(state, mergeCost(cost, a)));
    if (!alt) return { ok: false, reason: 'Nothing to pay with' };
    cost = mergeCost(cost, alt);
  }
  if (!canPay(state, cost)) return { ok: false, reason: state.actionsLeft < cost.actions ? 'No actions left' : 'Not enough supplies' };
  return { ok: true, cost };
}

// What the UI (or a test bot) can show for a pending event.
export function listChoices(state, data, item) {
  const ev = findEvent(data, item.eventId);
  return ev.choices
    .filter((ch) => !item.restrict || item.restrict.includes(ch.id))
    .filter((ch) => !isHidden(state, item, ch))
    .map((ch) => {
      if (ch.subChoices) {
        const subs = ch.subChoices
          .filter((s) => !isHidden(state, item, s))
          .map((s) => ({ id: s.id, label: s.label, ...choiceStatus(state, data, item, ch, s) }));
        return { id: ch.id, label: ch.label, ok: subs.some((s) => s.ok), subChoices: subs };
      }
      return { id: ch.id, label: ch.label, ...choiceStatus(state, data, item, ch, null) };
    });
}

// ---------- picking people ----------

function generateStranger(state, data) {
  const g = data.strangerGenerator;
  const used = new Set(Object.keys(state.contacts).map((id) => nameOf(state, data, id)));
  const free = g.names.filter((n) => !used.has(n));
  const n = ++state.uidCounter;
  const name = free.length ? pick(state, free) : `${pick(state, g.names)} ${n}`;
  const skills = shuffle(state, data.skills.map((s) => s.id)).slice(0, g.skillCount);
  const id = 'stranger_' + n;
  // They knock at the Shelter, but they live somewhere else. The Shelter has no residents, so it could never be visited.
  const homes = data.locations.filter((l) => l.residents).map((l) => l.id);
  state.contacts[id] = {
    known: false, status: 'unknown', baseTrust: g.startTrust, food: g.startFood, faction: g.faction,
    location: pick(state, homes), lastSeenDay: null, tips: { right: 0, wrong: 0 }, notes: '', skillsRevealed: false,
    generated: true,
    profile: { id, name, skills, trueFaction: g.faction, roles: [], address: 'neutral' },
  };
  return id;
}

function pickActor(state, data, spec, item) {
  const ids = Object.keys(state.contacts).filter((id) => {
    const c = state.contacts[id];
    const p = spec.pick;
    if (p.visibleFaction && c.faction !== p.visibleFaction) return false;
    if (p.status && !p.status.includes(c.status)) return false;
    if (p.known && !c.known) return false;
    if (p.sameLocationAsHostile && c.location !== state.contacts[item.actors.hostile].location) return false;
    if (p.shownTrustAtLeast && shownTrust(state, data, id) < p.shownTrustAtLeast) return false;
    if (id === item.actors.hostile) return false;
    return true;
  });
  return pick(state, ids);
}

const GONE = ['dead', 'missing'];

function resolveAgent(state, data, def) {
  const story = state.story;
  let id = story.substitutes[def] ?? def;
  if (GONE.includes(state.contacts[id].status)) {
    const taken = new Set([...story.agents, ...Object.values(story.substitutes), story.villainId, 'maya', 'static']);
    const cands = Object.keys(state.contacts).filter((x) => state.contacts[x].status === 'active' && !taken.has(x));
    if (!cands.length) return null;
    const chosen = pick(state, cands);
    story.substitutes[def] = chosen;
    story.agents = story.agents.map((a) => (a === id ? chosen : a));
    state.contacts[chosen].trueFactionOverride = 'raiders'; // a substitute becomes one of the villain's agents
    id = chosen;
  }
  meet(state, id); // they come to you, so you meet them if you had not
  return id;
}

function promoteVillain(state, data) {
  const story = state.story;
  const taken = new Set([...story.agents, story.villainId, 'maya', 'static']);
  const cands = Object.keys(state.contacts).filter((x) => state.contacts[x].status === 'active' && !taken.has(x));
  if (cands.length) {
    const id = pick(state, cands);
    story.villainId = id;
    state.contacts[id].trueFactionOverride = 'raiders';
    state.contacts[id].food = null; // the villain does not eat
    return id;
  }
  // Nobody to promote: a brand-new Raider leader arrives.
  const f = data.newVillainFallback;
  const populated = data.locations.filter((l) => l.residents).map((l) => l.id);
  const id = 'villain_' + ++state.uidCounter;
  const location = pick(state, populated);
  state.contacts[id] = {
    known: true, status: 'active', baseTrust: 3, food: null, faction: f.faction, location,
    lastSeenDay: state.day, tips: { right: 0, wrong: 0 }, notes: '', skillsRevealed: false, generated: true,
    profile: { id, name: f.name, skills: f.skills, trueFaction: f.trueFaction, roles: ['villain'], address: 'polite, unsettling' },
  };
  story.villainId = id;
  addJournal(state, fill(data.ev.journal.villain_arrives, { day: state.day, name: f.name, location: locationName(data, location) }));
  return id;
}

function resolveActors(state, data, ev, item, hint) {
  for (const [key, spec] of Object.entries(ev.actors || {})) {
    let id = null;
    if (spec.from === 'trigger') id = hint[key];
    else if (spec.generate) id = generateStranger(state, data);
    else if (spec.pick) {
      id = pickActor(state, data, spec, item);
      if (!id && spec.optional) continue;
    } else if (spec.slot) id = state.story.agents[spec.slot - 1];
    else if (spec.role === 'agent') id = resolveAgent(state, data, spec.default);
    else if (spec.role === 'villain') {
      id = state.story.villainId;
      if (GONE.includes(state.contacts[id].status)) id = promoteVillain(state, data);
      meet(state, id);
    } else if (spec.role) id = data.characters.find((c) => c.roles.includes(spec.role))?.id;
    if (!id) return false;
    const c = state.contacts[id];
    for (const bad of spec.skipIf || []) {
      if (bad === 'hostile' ? shownTrust(state, data, id) === 1 : c.status === bad) return false;
    }
    if (spec.ifNotKnown === 'introduce') meet(state, id);
    item.actors[key] = id;
  }
  return true;
}

// ---------- firing ----------

function extraVars(state, data, ev, item) {
  const v = item.vars;
  if (ev.id === 'e1_bridge') {
    const truth = item.rolls.rumorTrue;
    v.lin_says = truth ? 'fine' : 'out';
    v.static_says = truth ? 'out' : 'fine';
    const staticAnswer = item.rolls.staticLies ? !truth : truth;
    v.answer = staticAnswer ? 'fine' : 'out';
  }
  if (item.actors.rumorSource || item.actors.recruiter) {
    v.location = locationName(data, state.contacts[item.actors.rumorSource || item.actors.recruiter].location);
  }
  if (ev.id === 'e5_stranger') {
    const sk = profile(state, data, item.actors.stranger).skills;
    v.skill_1 = skillName(data, sk[0]);
    v.skill_2 = skillName(data, sk[1]);
  }
  if (ev.id === 'e6_gone_quiet') {
    const c = state.contacts[item.actors.missing];
    v.name = nameOf(state, data, item.actors.missing);
    v.location = locationName(data, c.location);
    v.last_seen_day = c.lastSeenDay;
  }
  if (ev.id === 't_confrontation') {
    const c = state.contacts[item.actors.hostile];
    v.contact = nameOf(state, data, item.actors.hostile);
    v.location = locationName(data, c.location);
  }
}

export function fireEvent(state, data, eventId, hint = {}) {
  const ev = findEvent(data, eventId);
  const item = { uid: ++state.uidCounter, eventId, actors: {}, vars: {}, rolls: {}, restrict: null };
  if (!resolveActors(state, data, ev, item, hint)) return null;

  for (const r of ev.rolls || []) {
    if (r.flag) item.rolls[r.flag] = chance(state, r.chance);
    else if (r.var) {
      let opts = r.pickWeighted;
      if (r.var === 'supplyLost') {
        const stocked = opts.filter((o) => state.supplies[o.id] > 0);
        if (stocked.length) opts = stocked;
      }
      item.vars[r.var] = weighted(state, opts).id;
    }
  }
  extraVars(state, data, ev, item);
  applyEffects(state, data, item, ev.onFire);
  if (ev.id === 'e6_gone_quiet') journalLine(state, data, item, 'e6_open');
  if (ev.id === 'e7_bishops_secret') journalLine(state, data, item, 'e7_reveal');

  state.pendingEvents.push(item);
  if (ev.ifNoChoiceAvailable && !listChoices(state, data, item).some((c) => c.ok)) {
    applyEffect(state, data, item, ev.ifNoChoiceAvailable);
  }
  return item;
}

// ---------- choosing ----------

function pickOutcome(state, data, item, outcomes) {
  for (const o of outcomes) if (o.when && evalWhen(state, data, item, o.when)) return o;
  const open = outcomes.filter((o) => !o.when);
  return open.length > 1 ? weighted(state, open) : open[0];
}

export function chooseOption(state, data, uid, choiceId, subId = null, opts = {}) {
  if (state.ending) throw new Error('The game is over.');
  const item = state.pendingEvents.find((p) => p.uid === uid);
  if (!item) throw new Error('No such pending event: ' + uid);
  const ev = findEvent(data, item.eventId);
  const ch = ev.choices.find((c) => c.id === choiceId);
  if (!ch || (item.restrict && !item.restrict.includes(ch.id))) throw new Error('Not a choice here: ' + choiceId);
  const sub = ch.subChoices ? ch.subChoices.find((s) => s.id === subId) : null;
  if (ch.subChoices && !sub) throw new Error('Pick one of the ways to do it.');

  const status = choiceStatus(state, data, item, ch, sub);
  if (!status.ok) throw new Error(status.reason);
  let cost = mergeCost(ch.cost, sub?.cost);
  if (ch.costAnyOf) {
    // Negotiate: pay with the first option the player can afford, or the one they name (opts.payWith = index).
    const alt = (opts.payWith !== undefined ? ch.costAnyOf[opts.payWith] : null) ?? ch.costAnyOf.find((a) => canPay(state, mergeCost(cost, a)));
    if (!alt || !canPay(state, mergeCost(cost, alt))) throw new Error('Cannot pay');
    item.vars.cost = costText(data, mergeCost(alt));
    cost = mergeCost(cost, alt);
  }
  pay(state, cost);

  const outcome = pickOutcome(state, data, item, (sub ?? ch).outcomes);
  applyEffects(state, data, item, outcome.effects);
  if (outcome.journal) journalLine(state, data, item, outcome.journal);
  if (ev.afterChoice && !state.ending) {
    applyEffects(state, data, item, ev.afterChoice);
    if (ev.type === 'betrayal') state.story.betrayalsSeen.push(item.actors.agent);
  }
  if (state.ending) return { outcome, ending: state.ending };

  if (ch.followUp) item.restrict = ch.followUp;
  else state.pendingEvents = state.pendingEvents.filter((p) => p.uid !== uid);
  return { outcome };
}

// ---------- random events (used by the day change) ----------

export function eligibleRandomEvents(state, data) {
  return data.ev.events.filter((ev) => {
    const t = ev.trigger;
    if (t.kind !== 'random') return false;
    if (state.day < t.fromDay || state.day > t.toDay) return false;
    return (state.eventFires[ev.id] || 0) < t.maxFires;
  });
}

export const dangerMultiplier = (data, locationId) =>
  data.config.locationDangerMultiplier[data.locations.find((l) => l.id === locationId).danger];

export { rand, randInt, chance };
