// Seeded random numbers: one small generator the whole game shares,
// so a given seed always builds the same starfield and the same planets.

// Mulberry32 — tiny, fast, and deterministic for a 32-bit seed.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a number in [min, max) from a seeded generator. The upper bound
// is exclusive, so a roll never lands exactly on max.
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

// Pick one entry from a list with a seeded generator.
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

// Turn a short string into a 32-bit seed, so a planet's name seeds its art.
export function seedFromName(name) {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
