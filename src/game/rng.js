// mulberry32 with its state in a plain object, so it can be saved: rngNext(store, 'loot')
export function rngNext(store, key) {
  const a = (store[key] + 0x6d2b79f5) >>> 0; store[key] = a;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
