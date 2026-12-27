// Karahantepe: what makes the place itself. Everything is cut from the living rock: the great hall, the pillar room with the watching head,
// the house of the pillar with a face, the quarry. See kar_hall.js, kar_room.js, kar_house.js, kar_quarry.js; tools in kar_kit.js, sculptures in kar_figures.js.
import { buildHall } from './kar_hall.js';
import { buildRoom } from './kar_room.js';
import { buildHouse } from './kar_house.js';
import { buildQuarry } from './kar_quarry.js';
export async function build(kit) {
  const hall = await buildHall(kit); await kit.breathe(); const room = await buildRoom(kit); await kit.breathe(); const house = await buildHouse(kit); await kit.breathe(); await buildQuarry(kit);
  return { fires: [...hall.fires, ...room.fires, ...house.fires], pillars: hall.pillars, markers: true, api: { procession: room.procession } };
}
