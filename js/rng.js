// Seeded random numbers (mulberry32). The generator's state lives in the save
// file (state.rng), so reloading the page can never re-roll anything.

export function rand(state) {
  const a = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randInt = (state, min, max) => min + Math.floor(rand(state) * (max - min + 1));
export const chance = (state, p) => rand(state) < p;
export const pick = (state, arr) => (arr.length ? arr[Math.floor(rand(state) * arr.length)] : undefined);

export function shuffle(state, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(state) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// items: array, weightOf: item -> number (default 1)
export function weighted(state, items, weightOf = (x) => x.weight ?? 1) {
  const total = items.reduce((s, x) => s + weightOf(x), 0);
  let r = rand(state) * total;
  for (const x of items) {
    r -= weightOf(x);
    if (r < 0) return x;
  }
  return items[items.length - 1];
}
