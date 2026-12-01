// Effect operations: the small vocabulary events use to change the game.
// Everything an event can do to the state goes through applyEffect().
import { pick, chance } from './rng.js';
import { addJournal, fill } from './text.js';
import { clamp, info, nameOf, supplyName, locationName, contactsAlive, honestDamIds, PRESENT, profile } from './derived.js';

// "$name" refers to an actor or rolled value on the event item. Also works inside longer strings.
export function ref(item, v) {
  if (typeof v !== 'string') return v;
  if (v.startsWith('$')) return item.actors[v.slice(1)] ?? item.vars[v.slice(1)] ?? v;
  return v.replace(/\$(\w+)/g, (m, k) => item.actors[k] ?? item.vars[k] ?? m);
}

export function changeSupply(state, id, delta) {
  state.supplies[id] = Math.max(0, state.supplies[id] + delta);
}

export function changeTrust(state, data, id, delta) {
  const c = state.contacts[id];
  if (!c) return;
  c.baseTrust = clamp(c.baseTrust + delta, data.config.trust.min, data.config.trust.max);
}

export function changeFood(state, data, id, delta) {
  const c = state.contacts[id];
  if (!c || c.food === null) return; // the villain does not eat
  c.food = clamp(c.food + delta, data.config.contactFood.min, data.config.contactFood.max);
}

export function setEnding(state, data, endingId, extra = {}) {
  if (state.ending) return;
  state.ending = { id: endingId, day: state.day, vars: extra };
  state.pendingEvents = [];
}

// Turns an unmet contact into a known one (met today, not yet verified).
export function meet(state, id) {
  const c = state.contacts[id];
  if (!c.known) {
    c.known = true;
    c.status = 'unknown';
    c.lastSeenDay = state.day;
  }
}

// Used by the Visit action and by events that send the player somewhere.
export function visitEffects(state, data, locationId, { introduce = true } = {}) {
  const result = { introduced: null };
  for (const id of Object.keys(state.contacts)) {
    const c = state.contacts[id];
    if (c.location === locationId && c.known && PRESENT.includes(c.status)) c.lastSeenDay = state.day;
  }
  if (introduce) {
    const unmet = Object.keys(state.contacts).filter((id) => {
      const c = state.contacts[id];
      return !c.known && c.location === locationId && !c.generated;
    });
    if (unmet.length && chance(state, data.config.visit.introduceChance)) {
      result.introduced = pick(state, unmet);
      meet(state, result.introduced);
    }
  }
  return result;
}

export function addMemorial(state, id, cause) {
  if (!state.memorial.some((m) => m.id === id)) state.memorial.push({ id, cause, day: state.day });
}

export function applyEffect(state, data, item, e) {
  switch (e.op) {
    case 'trust':
      changeTrust(state, data, ref(item, e.target), e.delta);
      break;
    case 'trustGroup':
      if (e.group === 'honestDam') for (const id of honestDamIds(state, data)) changeTrust(state, data, id, e.delta);
      break;
    case 'supply':
      changeSupply(state, ref(item, e.id), e.delta);
      break;
    case 'supplyRandom': {
      const s = pick(state, e.from);
      changeSupply(state, s, e.delta);
      item.vars.supply = s;
      break;
    }
    case 'food':
      changeFood(state, data, ref(item, e.target), e.delta);
      break;
    case 'scoreTip':
      state.contacts[ref(item, e.target)].tips[e.result] += 1;
      break;
    case 'setFlag':
      state.flags[ref(item, e.flag)] = ref(item, e.value);
      break;
    case 'reveal': {
      const id = ref(item, e.target);
      state.contacts[id].faction = info(state, data, id).trueFaction;
      break;
    }
    case 'visit':
      visitEffects(state, data, e.location);
      break;
    case 'addToLedger': {
      const id = ref(item, e.target);
      meet(state, id);
      break;
    }
    case 'removeContact': {
      const id = ref(item, e.target);
      // The record stays (the journal line still needs the name) but they are out of the game.
      state.contacts[id].known = false;
      if (state.contacts[id].generated) state.contacts[id].status = 'gone';
      break;
    }
    case 'revealSkills':
      state.contacts[ref(item, e.target)].skillsRevealed = true;
      break;
    case 'memorial':
      addMemorial(state, ref(item, e.target), e.cause);
      break;
    case 'cooldown':
      state.cooldowns[ref(item, e.target)] = state.day + e.days;
      break;
    case 'endGame':
      setEnding(state, data, e.ending, endingExtras(state, data, item));
      break;
    default:
      throw new Error('Unknown effect op: ' + e.op);
  }
}

export const applyEffects = (state, data, item, list = []) => list.forEach((e) => applyEffect(state, data, item, e));

function endingExtras(state, data, item) {
  const extra = {};
  if (item?.actors?.hostile) {
    extra.hostile_contact = nameOf(state, data, item.actors.hostile);
    extra.location = locationName(data, state.contacts[item.actors.hostile].location);
  }
  return extra;
}

// Fills in an ending screen from the saved ending and current state.
export function renderEnding(state, data) {
  const end = state.ending;
  if (!end) return null;
  const def = data.endings.find((x) => x.id === end.id);
  const [b1, b2] = state.story.agents;
  const vars = {
    day: end.day,
    contacts_alive: contactsAlive(state),
    betrayer_1: nameOf(state, data, b1),
    betrayer_2: nameOf(state, data, b2),
    villain: nameOf(state, data, state.story.villainId),
    ...end.vars,
  };
  return { id: def.id, name: def.name, type: def.type, lines: def.screen.map((l) => fill(l, vars)), button: data.endingButtonLabel };
}

export { profile, supplyName, addJournal };
