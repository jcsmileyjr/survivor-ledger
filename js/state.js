// New Game setup and saving/loading. The whole game lives in one plain object.
import { randInt, shuffle, pick } from './rng.js';

export const SAVE_KEY = 'survivorLedger.save';
export const SAVE_VERSION = 1;

export function newGame(data, seed = Math.floor(Math.random() * 4294967296)) {
  const state = {
    saveVersion: SAVE_VERSION,
    rng: seed >>> 0,
    seed: seed >>> 0,
    day: 1,
    actionsLeft: data.config.actionsPerDay,
    supplies: Object.fromEntries(data.supplies.map((s) => [s.id, s.start])),
    flags: {},
    schedule: {},
    story: { villainId: 'bishop', agents: ['maya', 'static'], substitutes: {}, betrayalsSeen: [] },
    contacts: {},
    journal: [],
    memorial: [],
    cooldowns: {},
    eventFires: {},
    arrivals: { lost: 0, dueDay: null }, // contacts lost since the last arrival, and the day the next one lands
    usedToday: { radio: [], visit: [], trade: [], help: [] },
    pendingEvents: [],
    lastDaySummary: null,
    uidCounter: 0,
    ending: null,
  };

  placeCharacters(state, data);
  rollSchedule(state, data);
  state.journal.push({ day: 1, text: 'Day 1. Opened a new book. Counted the supplies twice. Same number both times. Good sign.' });
  return state;
}

function placeCharacters(state, data) {
  const populated = data.locations.filter((l) => l.residents).map((l) => l.id); // everything except the Shelter
  const placement = { bishop: data.config.placement.villainStartLocation };
  const others = shuffle(state, data.characters.filter((c) => c.id !== 'bishop').map((c) => c.id));
  const needCover = populated.filter((l) => l !== placement.bishop); // every other location needs someone
  others.forEach((id, i) => {
    placement[id] = i < needCover.length ? needCover[i] : pick(state, populated);
  });

  const [fMin, fMax] = data.config.contactFood.startRange;
  for (const ch of data.characters) {
    state.contacts[ch.id] = {
      known: false,
      status: 'unknown',
      baseTrust: ch.startTrust,
      food: ch.id === 'bishop' ? null : randInt(state, fMin, fMax),
      faction: ch.faction,
      location: placement[ch.id],
      lastSeenDay: null,
      tips: { right: 0, wrong: 0 },
      notes: '',
      skillsRevealed: false,
    };
  }
  // Starting ledger: one random person from each populated location. The villain is the Dam's pick.
  for (const loc of populated) {
    const here = data.characters.filter((c) => placement[c.id] === loc).map((c) => c.id);
    const chosen = here.includes('bishop') ? 'bishop' : pick(state, here);
    Object.assign(state.contacts[chosen], { known: true, status: 'active', lastSeenDay: 1 });
  }
}

// Story days are rolled once here and saved, so reloading never re-rolls them.
function rollSchedule(state, data) {
  const w = data.config.storySchedule;
  const days = [];
  for (let d = w.betrayalWindow.minDay; d <= w.betrayalWindow.maxDay; d++) days.push(d);
  const [a, b] = shuffle(state, days); // two different days, random order
  state.schedule = {
    event3Day: a,
    event4Day: b,
    event7Day: Math.max(a, b) + w.revealMinGapDaysAfterLastBetrayal + randInt(state, 0, 2),
    firedEvents: [],
  };
}

// ---- Saving and loading ----

export function saveGame(state, storage) {
  storage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadGame(storage) {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    return s.saveVersion === SAVE_VERSION ? s : null;
  } catch {
    return null;
  }
}

export const clearSave = (storage) => storage.removeItem(SAVE_KEY);

// A tiny stand-in for localStorage, used by tests (Node has no localStorage).
export function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
