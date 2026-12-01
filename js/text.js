// Small text helpers: placeholder filling and journal writing.
import { pick } from './rng.js';

export const snake = (s) => s.replace(/([A-Z])/g, (m) => '_' + m.toLowerCase());

// Replaces {name} placeholders. Unknown placeholders are left in place so tests can catch them.
export function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
}

export function addJournal(state, text) {
  state.journal.push({ day: state.day, text });
  if (state.journal.length > 500) state.journal.splice(0, state.journal.length - 500);
}

// A journal template may be a single string or a list to choose from.
export function chooseLine(state, template) {
  return Array.isArray(template) ? pick(state, template) : template;
}
