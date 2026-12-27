// Daily tasks: 1-2 per phase, chosen from the article's day. Progress is detected from the player's own actions.
// Text lives in src/data/content.js (TASK_TEXT[id]); ids here are stable.
// What counts for each task (n / goal):
//   kindle_ember   dawn       rekindle the communal hearth from its ember, or feed it while it still burns (1)
//   carry_water    dawn       pour sips from the waterskin into the communal trough: share('water', n) (3 sips)
//   grind_flour    dawn       grind wild cereal into cracked grain (1 batch)
//   gather_cereal  morning    gather wild einkorn or barley ears (6)
//   gather_wild    morning    gather other wild foods: herbs, lentils, almonds, pistachio, hawthorn, acorns (6)
//   gather_wood    morning    gather firewood or branches (4)
//   hunt           morning    bring down and butcher an animal (1)
//   rest_shade     noon       rest in the shade or inside a building (0.5 game hours)
//   warm_fire      noon       winter: sit by a fire (0.5 game hours)
//   make_tool      noon       make any tool, cord, basket or garment (1)
//   meet_people    noon       early days: speak with neighbours (2 different people today)
//   teach_child    noon       give a child a lesson: teach() (1)
//   ask_help       noon       ask a neighbour to do some work: assignJob() (1)
//   help_neighbour afternoon  bring what a neighbour asked for: fulfil() (1)
//   swap_goods     afternoon  exchange something with a neighbour; a gift alone does not count (1)
//   quarry_work    afternoon  a work session on the pillar: carving, or hauling it with everyone (1)
//   butcher        afternoon  butcher an animal, dry meat, or work a hide (1)
//   share_food     evening    give food to the community: share(id, n) (2 portions)
//   hear_story     evening    sit and listen to a story by the hearth (ritual 'story') (1)
//   ceremony       evening    take part in a rite: ancestors, pour, feast or raising (1)
//   sleep_home     night      sleep at home, 4 hours in all (1)
// v0.3, none of them on the first day:
//   learn_knap     noon       knap a tool that is at least sound: blade, scraper, arrows, spear, bow (1)
//   set_snare      morning    set a snare: snareSet() (1)
//   check_snare    morning    look at a snare that stood overnight, or take what it caught: snareTake() (1)
//   start_house    afternoon  choose a plot and a shape: houseStart() (1)
//   build_house    afternoon  a work session on the house: houseWork() (1)
//   drive_hunt     morning    take part in a drive hunt to its end: driveFinish() (1)
// v0.4. `open` ones are not bound to an hour and stay on the list while one is away:
//   journey_first  morning    walk to another settlement for the first time (1)
//   journey_all    morning    see all three of them (3 places)
//   shell_necklace noon       make a shell necklace (1)
//   obsidian_blade noon       strike a blade from obsidian (1)
// v0.5, only when the season asks for them:
//   stock_wood     morning    autumn: carry firewood into the store: store('wood', n) (5)
//   dry_food       noon       autumn: dry meat or berries for the winter (2 batches)
//   sow_trial      noon       open the trial plot or sow it: trialWork() (1)
//   tend_trial     morning    look after what grows there, or reap it: trialWork() (1)
//   guests         afternoon  look after a guest from another place: talk, give, exchange, or raise the pillar with their help (1); offered when one is there
import { mulberry32 } from '../core/rng.js';
import { socialToday } from './community.js';
import { driveReason } from './hunt.js';
import { HOUSE } from './house.js';
import { SITE_IDS } from '../data/network.js';
import { isAway } from './place.js';
import { PHASES, phaseIndex, phaseWindow } from './clock.js';

export const TASKS = {
  kindle_ember:  { phase: 'dawn', goal: 1, bond: 1.5 },
  carry_water:   { phase: 'dawn', goal: 3, bond: 1.6 },
  grind_flour:   { phase: 'dawn', goal: 1, bond: 1.4 },
  gather_cereal: { phase: 'morning', goal: 6, bond: 1.6 },
  gather_wild:   { phase: 'morning', goal: 6, bond: 1.6 },
  gather_wood:   { phase: 'morning', goal: 4, bond: 1.6 },
  hunt:          { phase: 'morning', goal: 1, bond: 2.6 },
  rest_shade:    { phase: 'noon', goal: 0.5, bond: 0.8 },
  warm_fire:     { phase: 'noon', goal: 0.5, bond: 0.8 },
  make_tool:     { phase: 'noon', goal: 1, bond: 1.4 },
  meet_people:   { phase: 'noon', goal: 2, bond: 1.4 },
  teach_child:   { phase: 'noon', goal: 1, bond: 1.4 },
  ask_help:      { phase: 'noon', goal: 1, bond: 1.2 },
  help_neighbour:{ phase: 'afternoon', goal: 1, bond: 1.8 },
  swap_goods:    { phase: 'afternoon', goal: 1, bond: 1.4 },
  quarry_work:   { phase: 'afternoon', goal: 1, bond: 2.0 },
  butcher:       { phase: 'afternoon', goal: 1, bond: 1.6 },
  share_food:    { phase: 'evening', goal: 2, bond: 1.6 },
  hear_story:    { phase: 'evening', goal: 1, bond: 1.0 },
  ceremony:      { phase: 'evening', goal: 1, bond: 1.6 },
  sleep_home:    { phase: 'night', goal: 1, bond: 1.0 },
  learn_knap:    { phase: 'noon', goal: 1, bond: 1.6 },
  set_snare:     { phase: 'morning', goal: 1, bond: 1.2 },
  check_snare:   { phase: 'morning', goal: 1, bond: 1.2 },
  start_house:   { phase: 'afternoon', goal: 1, bond: 1.6 },
  build_house:   { phase: 'afternoon', goal: 1, bond: 2.0 },
  drive_hunt:    { phase: 'morning', goal: 1, bond: 2.4 },
  journey_first: { phase: 'morning', goal: 1, bond: 2.6, open: true },
  journey_all:   { phase: 'morning', goal: 3, bond: 4.0, open: true },
  shell_necklace:{ phase: 'noon', goal: 1, bond: 1.8, open: true },
  obsidian_blade:{ phase: 'noon', goal: 1, bond: 1.6, open: true },
  guests:        { phase: 'afternoon', goal: 1, bond: 1.8, open: true },
  stock_wood:    { phase: 'morning', goal: 5, bond: 1.6 },
  dry_food:      { phase: 'noon', goal: 2, bond: 1.6 },
  sow_trial:     { phase: 'noon', goal: 1, bond: 1.6 },
  tend_trial:    { phase: 'morning', goal: 1, bond: 1.4 },
};
export const TASK_IDS = Object.keys(TASKS);

const CEREAL = new Set(['einkorn', 'barley']);
const WILD = new Set(['herbs', 'lentil', 'almond', 'pistachio', 'hawthorn', 'acorn']);
const FUEL = new Set(['wood', 'stick']);
const TOOLS = new Set(['hammerstone', 'blade', 'scraper', 'arrows', 'spear', 'bow', 'awl', 'rope', 'snare', 'torch', 'basket', 'waterskin', 'cloak', 'sandals', 'sunhat', 'beads', 'necklace', 'obsidian_blade', 'shell_necklace']);
const PROCESS = new Set(['leather', 'dried_meat']), DRIED = new Set(['dried_meat', 'dried_fruit']);
const RITES = new Set(['ancestors', 'pour', 'feast', 'raising', 'site']);

const ANY = { request: true, ask: true, teach: true, meet: true }, ALL = { knap: true, snare: true, check: true, start: true, build: true, drive: true }, NET = { first: true, all: true, shell: true, obsidian: true, guests: false }, YEAR = { wood: false, dry: false, sow: false, tend: false };
/** which of the v0.3 tasks make sense today */
export function handsToday(g) {
  const s = g.state, h = s.house; return { knap: !g.priv.flags.sound, snare: !s.snares.length, check: s.snares.length > 0, start: !h, build: !!h && h.stage < HOUSE.roofed, drive: !driveReason(g, true) };
}
const total = (s, id) => (s.inv[id] || 0) + (s.storage[id] || 0);
/** the same for the v0.4 tasks: only what the player could really set out to do */
export function roadToday(g) {
  const s = g.state, f = g.priv.flags, seen = SITE_IDS.filter((id) => s.network.visited[id] > 0).length;
  return { first: !seen && s.vitals.bond >= 30, all: seen > 0 && seen < SITE_IDS.length, shell: !f.did_shell_necklace && total(s, 'shell') >= 4, obsidian: !f.did_obsidian_blade && total(s, 'obsidian') > 0, guests: s.network.visitors.length > 0 };
}
/** the same for the v0.5 tasks. They take the place of an everyday errand, so that no part of the day asks for more than before */
export function yearToday(g) {
  const s = g.state, t = s.trial, n = s.day - s.year.from, autumn = s.season === 'autumn' && (n > 0 || s.year.turns > 0), seeds = (s.inv.seed || 0) + (s.storage.seed || 0) + ((s.inv.einkorn || 0) + (s.storage.einkorn || 0)) / 3, grows = !!t && !['empty'].includes(t.stage);
  return { wood: autumn && n % 2 === 0, dry: autumn && n % 2 === 1, sow: s.day >= 3 && !grows && ['autumn', 'spring'].includes(s.season) && n % 4 === 2 && (!t || seeds >= 2), tend: grows && n % 3 === (t.stage === 'ripe' ? 0 : 1) };
}
/** as a guest: lend a hand, talk, exchange, share the evening */
export function chooseAway({ season, day, rite = false }) {
  const d = day - 1, winter = season === 'winter'; return ['carry_water', winter || d % 2 ? 'gather_wood' : 'gather_wild', d % 2 ? 'make_tool' : 'meet_people', 'swap_goods', 'share_food', rite ? 'ceremony' : 'hear_story'];
}
/** the ids offered on a given day, never more than two per phase. Deterministic for (seed, day, season, pillar stage, social).
 *  road: which of the v0.4 tasks make sense today
 *  social: which of the tasks about people are possible today (community.js, socialToday); hands: the same for the v0.3 tasks */
export function chooseTasks({ season, day, seed, pillarStage = 0, social = ANY, hands = ALL, road = NET, year = YEAR }) {
  const rng = mulberry32((seed * 7919 + day * 104729) >>> 0);
  const winter = season === 'winter', d = day - 1, ids = [];
  // dawn: the ember comes first, then water or grinding
  ids.push('kindle_ember', (winter || d % 3 !== 1) ? 'carry_water' : 'grind_flour');
  // morning: one gentle errand and one bigger one
  const errands = winter ? ['gather_wood', 'gather_wood', 'gather_wild'] : season === 'autumn' ? ['gather_wild', 'gather_wood', 'gather_wild'] : ['gather_cereal', 'gather_wild', 'gather_wood'];
  ids.push(year.tend ? 'tend_trial' : year.wood ? 'stock_wood' : errands[d % errands.length]);
  const hunt = d % 2 === 1 || winter || rng() < 0.45, snares = [hands.check && 'check_snare', hands.snare && 'set_snare'];
  if (road.first && d % 6 === 3) ids.push('journey_first'); else if (road.all && d % 6 === 1 && d > 5) ids.push('journey_all');
  else if (hands.drive && d % 3 === 2) ids.push('drive_hunt');
  else if (d >= 2 && d % 2 === 0 && (snares[0] || snares[1])) ids.push(snares[(d >> 1) % 2] || snares[((d >> 1) + 1) % 2]);
  else if (hunt) ids.push('hunt');
  // noon: rest from the heat (or the cold), then the neighbours or fine hand work
  ids.push(winter ? 'warm_fire' : 'rest_shade');
  if (d < 2 && social.meet) ids.push('meet_people'); else if (year.sow) ids.push('sow_trial'); else if (year.dry) ids.push('dry_food');
  else if (road.shell && d % 12 === 8) ids.push('shell_necklace'); else if (road.obsidian && d % 12 === 11) ids.push('obsidian_blade');
  else if (d % 2 === 0) ids.push(hands.knap && d % 4 === 2 ? 'learn_knap' : 'make_tool');
  else { const turn = [social.teach && 'teach_child', social.ask && 'ask_help']; ids.push(turn[(d >> 1) % 2] || turn[((d >> 1) + 1) % 2] || 'make_tool'); }
  // afternoon: shared work
  const hauled = pillarStage >= 4;
  if (!hauled) ids.push('quarry_work');
  const house = d < 1 ? null : hands.start && d % 3 === 1 ? 'start_house' : hands.build && d % 3 !== 0 ? 'build_house' : null;
  if (house) ids.push(house); else if (hauled || d % 2 === 1) ids.push('butcher');
  if (road.guests) { if (ids.filter((id) => TASKS[id].phase === 'afternoon').length > 1) ids.pop(); ids.push('guests'); }
  else if (hauled || (d % 2 === 0 && !house)) ids.push(social.request && d % 4 !== 2 ? 'help_neighbour' : 'swap_goods');
  // evening: shared meal, then a story or a rite
  ids.push('share_food', d % 2 === 0 ? 'hear_story' : 'ceremony');
  ids.push('sleep_home');
  return ids;
}

const fresh = (s, id) => ({ id, phase: TASKS[id].phase, done: false, n: 0, goal: TASKS[id].goal, day: s.day });
/** late = somewhere else within the day (a journey has ended): what is done stays, and only what the rest of the day still allows is offered */
export function newDayTasks(g, late = false) {
  const s = g.state, away = isAway(g), now = late ? dayClock(g) : 0;
  let ids = s.journey ? [] : away ? chooseAway({ season: s.season, day: s.day, rite: g.riteToday() }) : chooseTasks({ season: s.season, day: s.day, seed: g.priv.seed, pillarStage: s.pillar.stage, social: socialToday(g), hands: handsToday(g), road: roadToday(g), year: yearToday(g) });
  const keep = s.tasks.filter((t) => (late && t.done) || (!t.done && TASKS[t.id]?.open && (away || late))); if (late) ids = ids.filter((id) => phaseWindow(TASKS[id].phase)[1] > now + 0.75);
  s.tasks = [...keep, ...ids.filter((id) => !keep.some((t) => t.id === id)).map((id) => fresh(s, id))]; if (!late) { g.priv.taskDay = s.day; g.priv.timed = {}; }
}
/** something came up during the day */
export function offerTask(g, id) { const s = g.state; if (!s.tasks.some((t) => t.id === id)) s.tasks.push(fresh(s, id)); }
/** open tasks count by what has been reached, whatever the hour; a finished one is noted even if nobody had set it */
function reach(g, id, n) {
  const s = g.state, f = g.priv.flags, T = TASKS[id], once = id !== 'guests'; let t = s.tasks.find((x) => x.id === id); if (t?.done || (once && f['did_' + id])) return; if (n < T.goal && !t) return;
  if (!t) s.tasks.push((t = fresh(s, id))); t.n = Math.min(T.goal, n); if (t.n < T.goal) return; t.done = true; if (once) f['did_' + id] = 1; s.stats.tasks++; g.addBond(T.bond); g.emit('task', { id });
}

/** hours since this task day's 05:00 */
const dayClock = (g) => (g.state.day - g.priv.taskDay) * 24 + g.state.hour - 5;

function advanceTask(g, id, n) {
  let t = null; for (const k of g.state.tasks) if (k.id === id) { t = k; break; }
  if (!t || t.done || !(n > 0)) return;
  // open from an hour before its phase until the end of the following phase; late help earns a little less
  const now = dayClock(g), [from, to] = phaseWindow(t.phase);
  const i = phaseIndex(t.phase), grace = i + 1 < PHASES.length ? phaseWindow(PHASES[i + 1].id)[1] : to;
  if (now < from - 1 || now > grace) return;
  const T = g.priv.timed, sum = (T[id] || 0) + n; T[id] = sum;      // the shown n moves in tenths, so the panels are not redrawn every frame
  t.n = Math.min(t.goal, Math.floor(sum * 10 + 1e-6) / 10);
  if (sum >= t.goal - 1e-6) {
    t.n = t.goal; t.done = true; g.state.stats.tasks++;
    g.addBond(TASKS[id].bond * (now <= to ? 1 : 0.6));
    g.emit('task', { id });
  }
}

/** called by every action; kind + detail -> task progress */
export function noteAction(g, kind, a, n = 1) {
  switch (kind) {
    case 'fire': if (a === 'hearth') advanceTask(g, 'kindle_ember', 1); break;
    case 'pour': advanceTask(g, 'carry_water', n); break;
    case 'gather':
      if (CEREAL.has(a)) advanceTask(g, 'gather_cereal', n);
      else if (WILD.has(a)) advanceTask(g, 'gather_wild', n);
      else if (FUEL.has(a)) advanceTask(g, 'gather_wood', n);
      break;
    case 'butcher': advanceTask(g, 'hunt', 1); advanceTask(g, 'butcher', 1); break;
    case 'craft':
      if (a === 'flour') advanceTask(g, 'grind_flour', 1);
      else if (TOOLS.has(a)) advanceTask(g, 'make_tool', 1);
      if (DRIED.has(a)) advanceTask(g, 'dry_food', 1);
      if (TASKS[a]?.open) reach(g, a, 1);
      else if (PROCESS.has(a)) advanceTask(g, 'butcher', 1);
      break;
    case 'stock': if (a === 'wood') advanceTask(g, 'stock_wood', n); break;
    case 'trial': advanceTask(g, a === 'open' || a === 'sow' ? 'sow_trial' : 'tend_trial', 1); break;
    case 'shade': advanceTask(g, 'rest_shade', n); break;
    case 'warm': advanceTask(g, 'warm_fire', n); break;
    case 'sound': g.priv.flags.sound = 1; advanceTask(g, 'learn_knap', 1); break;
    case 'snareSet': advanceTask(g, 'set_snare', 1); break;
    case 'snareCheck': advanceTask(g, 'check_snare', 1); break;
    case 'houseStart': advanceTask(g, 'start_house', 1); break;
    case 'houseWork': advanceTask(g, 'build_house', 1); break;
    case 'drive': advanceTask(g, 'drive_hunt', 1); break;
    case 'work': advanceTask(g, 'quarry_work', 1); break;
    case 'talk': advanceTask(g, 'meet_people', 1); break;
    case 'help': advanceTask(g, 'help_neighbour', 1); break;
    case 'swap': advanceTask(g, 'swap_goods', 1); break;
    case 'teach': advanceTask(g, 'teach_child', 1); break;
    case 'ask': advanceTask(g, 'ask_help', 1); break;
    case 'share': advanceTask(g, 'share_food', n); break;
    case 'ritual': if (a === 'story') advanceTask(g, 'hear_story', 1); else if (RITES.has(a)) advanceTask(g, 'ceremony', 1); break;
    case 'journey': { const seen = SITE_IDS.filter((id) => g.state.network.visited[id] > 0).length; reach(g, 'journey_first', 1); reach(g, 'journey_all', seen); break; }
    case 'guest': reach(g, 'guests', 1); break;
    case 'hostMeal': advanceTask(g, 'share_food', 1); break;
    case 'sleep': advanceTask(g, 'sleep_home', n / 4); break;
  }
}
