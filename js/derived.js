// Values that are always calculated, never saved: shown trust, faction standing,
// hostile list, honest Dam standing, names.

export const PRESENT = ['active', 'injured', 'unknown']; // alive and in the game

export const charData = (data, id) => data.characters.find((c) => c.id === id);

// Static facts for a contact: from game_data.json, or from the profile saved with generated contacts.
export function profile(state, data, id) {
  return charData(data, id) || state.contacts[id].profile;
}

export function info(state, data, id) {
  const c = state.contacts[id];
  const p = profile(state, data, id);
  return { ...p, ...c, id, trueFaction: c.trueFactionOverride ?? p.trueFaction };
}

export const nameOf = (state, data, id) => (id ? profile(state, data, id).name : '?');
export const supplyName = (data, id) => data.supplies.find((s) => s.id === id)?.name ?? id;
export const locationName = (data, id) => data.locations.find((l) => l.id === id)?.name ?? id;
export const skillName = (data, id) => data.skills.find((s) => s.id === id)?.name ?? id;

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const isPresent = (state, id) => PRESENT.includes(state.contacts[id].status);

// Standing of one faction: average base trust of its Active members, rounded (4.5 -> 5).
export function factionStanding(state, data, factionId) {
  const ids = Object.keys(state.contacts).filter((id) => {
    const c = state.contacts[id];
    return c.status === 'active' && c.faction === factionId;
  });
  if (!ids.length) return { count: 0, avg: null, rounded: 3, label: 'neutral', modifier: 0 };
  const avg = ids.reduce((s, id) => s + state.contacts[id].baseTrust, 0) / ids.length;
  const rounded = Math.floor(avg + 0.5);
  const band = data.config.standing.bands.find((b) => rounded >= b.min && rounded <= b.max);
  return { count: ids.length, avg, rounded, label: band.label, modifier: band.modifier };
}

export function shownTrust(state, data, id) {
  const c = state.contacts[id];
  const mod = factionStanding(state, data, c.faction).modifier;
  return clamp(c.baseTrust + mod, data.config.trust.min, data.config.trust.max);
}

// Hostile: an Active or Unknown contact whose shown trust is 1.
export function hostileIds(state, data) {
  return Object.keys(state.contacts).filter((id) => {
    const c = state.contacts[id];
    return c.known && ['active', 'unknown'].includes(c.status) && shownTrust(state, data, id) === 1;
  });
}

export const honestDamIds = (state, data) =>
  Object.keys(state.contacts).filter((id) => info(state, data, id).trueFaction === 'dam' && state.contacts[id].status === 'active');

// Used by the Exposed check. 0 means nobody honest is left to vouch.
export function honestDamStanding(state, data) {
  const ids = honestDamIds(state, data);
  if (!ids.length) return 0;
  const avg = ids.reduce((s, id) => s + state.contacts[id].baseTrust, 0) / ids.length;
  return Math.floor(avg + 0.5);
}

export function isSlowDecay(state, data, id) {
  const slow = data.config.contactFood.slowDecaySkills;
  return profile(state, data, id).skills.some((s) => slow.includes(s));
}

export const contactsAlive = (state) => Object.values(state.contacts).filter((c) => c.known && PRESENT.includes(c.status)).length;
