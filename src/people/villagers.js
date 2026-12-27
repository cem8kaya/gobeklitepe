// The people of the settlement. Pure data (host-testable, no three.js).
// Names are invented: short sound pairs, not taken from any living community. No kings, no priest class:
// `role` is what somebody is known to be good at, everybody also does the shared work.
// age group: 'adult' | 'elder' | 'child'
export const VILLAGER_DEFS = [
  { id: 'v1', name: { tr: 'Aru', en: 'Aru' }, role: 'hunter', roleName: { tr: 'Avcı', en: 'Hunter' }, age: 'adult', sex: 'm', house: 'h2' },
  { id: 'v2', name: { tr: 'Neshi', en: 'Neshi' }, role: 'hunter', roleName: { tr: 'Avcı', en: 'Hunter' }, age: 'adult', sex: 'f', house: 'h4' },
  { id: 'v3', name: { tr: 'Sela', en: 'Sela' }, role: 'forager', roleName: { tr: 'Toplayıcı', en: 'Forager' }, age: 'adult', sex: 'f', house: 'h3' },
  { id: 'v4', name: { tr: 'Tamu', en: 'Tamu' }, role: 'forager', roleName: { tr: 'Toplayıcı', en: 'Forager' }, age: 'adult', sex: 'm', house: 'h5' },
  { id: 'v5', name: { tr: 'Teshu', en: 'Teshu' }, role: 'carver', roleName: { tr: 'Taş ustası', en: 'Stone carver' }, age: 'adult', sex: 'm', house: 'h7' },
  { id: 'v6', name: { tr: 'Daro', en: 'Daro' }, role: 'carver', roleName: { tr: 'Taş ustası', en: 'Stone carver' }, age: 'elder', sex: 'm', house: 'h8' },
  { id: 'v7', name: { tr: 'Mirru', en: 'Mirru' }, role: 'hideworker', roleName: { tr: 'Deri ustası', en: 'Hide worker' }, age: 'adult', sex: 'f', house: 'h2' },
  { id: 'v8', name: { tr: 'Huna', en: 'Huna' }, role: 'grinder', roleName: { tr: 'Öğütücü', en: 'Grinder' }, age: 'adult', sex: 'f', house: 'h3' },
  { id: 'v9', name: { tr: 'Oma', en: 'Oma' }, role: 'storyteller', roleName: { tr: 'Hikâye anlatıcısı', en: 'Storyteller' }, age: 'elder', sex: 'f', house: 'h6' },
  { id: 'v10', name: { tr: 'Koru', en: 'Koru' }, role: 'firekeeper', roleName: { tr: 'Ateş bekçisi', en: 'Fire keeper' }, age: 'elder', sex: 'm', house: 'h6' },
  { id: 'v11', name: { tr: 'Lilu', en: 'Lilu' }, role: 'child', roleName: { tr: 'Çocuk', en: 'Child' }, age: 'child', sex: 'f', house: 'h3' },
  { id: 'v12', name: { tr: 'Beno', en: 'Beno' }, role: 'child', roleName: { tr: 'Çocuk', en: 'Child' }, age: 'child', sex: 'm', house: 'h5' },
];
export const VILLAGER_IDS = VILLAGER_DEFS.map((v) => v.id);
