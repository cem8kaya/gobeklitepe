// Gobeklitepe - Anadolu : entry point. Builds the world, runs the loop, wires rules <-> 3D <-> UI.
import * as THREE from 'three';
import './core/shared.js';
import { createCtx, syncEnv } from './core/ctx.js';
import { Interactions } from './core/interact.js';
import { Input } from './core/input.js';
import { Player } from './core/player.js';
import { CamRig } from './core/cam.js';
import { Projectiles } from './core/projectiles.js';
import { createActions } from './core/actions.js';
import { createRites } from './core/rites.js';
import { clamp, lerp, smoothstep } from './core/rng.js';
import { SEASONS } from './data/seasons.js';
import { ITEMS } from './data/items.js';
import * as LAYOUT from './world/layout.js';
import { ENCLOSURE, HEARTH, HOUSES, PLOTS, SITE, setLayout } from './world/layout.js';
import { createTerrain } from './world/terrain.js';
import { createWater } from './world/water.js';
import * as waterMod from './world/water.js';
import { createSky } from './sky/sky.js';
import { setupAtmosphere, createPrecipitation } from './fx/atmosphere.js';
import { createPost } from './fx/post.js';
import { createFlora } from './flora/flora.js';
import { createArch } from './arch/arch.js';
import { createFires } from './props/fire.js';
import * as fireMod from './props/fire.js';
import { itemMesh } from './props/items.js';
import { createDressing } from './props/dressing.js';
import { createPeople } from './people/people.js';
import { createFauna } from './fauna/fauna.js';
import { createAudio } from './audio/audio.js';
import { createGame } from './game/index.js';
import { createUI } from './ui/ui.js';
import { S as UI_S } from './ui/strings.js';
import { access } from './ui/access.js';
import { advise, gpuName, measure } from './core/measure.js';
import { freeSocket } from './data/kin.js';
import { stonesOf } from './game/year.js';
import { SEASON_TEXT, INTRO, ENDINGS, PHASE_TEXT, KNOWLEDGE, SKILL_TEXT } from './data/content.js';

const $ = (id) => document.getElementById(id), T = (tr, en) => ({ tr, en });
const store = { get(k) { try { return JSON.parse(localStorage.getItem('gobeklitepe.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('gobeklitepe.' + k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem('gobeklitepe.' + k); } catch { /* private mode */ } } };
const coarse = matchMedia?.('(pointer: coarse)').matches;
const settings = Object.assign({ lang: 'tr', quality: null, volume: 0.8, sens: 1, invert: false }, store.get('settings') || {});
const canvas = $('game'), boot = $('boot');
/** first visit: pick a quality from the graphics chip; the player can change it on the title screen */
function guessQuality(r) { if (coarse) return 'low'; let n = ''; try { const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* hidden by the browser */ } return /swiftshader|llvmpipe|software|basic render/i.test(n) ? 'low' : /intel(?!.*arc)|uhd|iris|hd graphics|mali|adreno|powervr/i.test(n) ? 'medium' : 'high'; }
const G = { timers: [], fx: { hurt: 0, vision: 0, sleep: 0 }, acting: false, mode: 'boot', saveNow() {}, stationSpot: null };
let renderer, world = null, input, scale = 1, dprCap = 1.5, last = 0, slow = 1 / 60, frames = 0;

function fail(msg) { boot.style.opacity = 1; boot.style.display = 'grid'; boot.innerHTML = msg; }
function setSize() { const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, dprCap) * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false); if (world) { world.ctx.camera.aspect = w / h; world.ctx.camera.updateProjectionMatrix(); world.post.setSize(Math.round(w * r), Math.round(h * r)); } }

// ---------------------------------------------------------------- world
const tick = () => new Promise((r) => setTimeout(r, 0));
async function buildWorld(season, quality, progress = () => {}, site = 'home', line = lineIn(null)) {
  if (world) disposeWorld(); setLayout(site); if (site === 'home') ENCLOSURE.emptySocket = line.socket;
  dprCap = quality === 'high' ? 1.5 : quality === 'medium' ? 1.25 : 1; scale = 1;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, 0.001);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.12, 1600);
  renderer.shadowMap.enabled = quality !== 'low'; renderer.shadowMap.type = THREE.PCFShadowMap;
  const ctx = createCtx({ renderer, scene, camera, quality, season, lang: settings.lang }); ctx.interact = new Interactions(); ctx.playerState = { moving: 'idle', crouch: false, threat: 0, torch: false, nearFire: false }; ctx.fires = []; ctx.site = site; ctx.line = line;
  const S = SEASONS[season]; Object.assign(ctx.env, { snow: S.snow, dry: S.dry, temp: S.dayTemp }); syncEnv(ctx, 0);
  const w = { ctx, scene, camera, season, quality, site, line }; const steps = [
    ['atmos', () => setupAtmosphere(ctx)], ['sky', () => createSky(ctx)], ['terrain', () => createTerrain(ctx)], ['water', () => createWater(ctx)], ['arch', () => createArch(ctx)], ['fires', () => createFires(ctx)], ['dressing', () => createDressing(ctx)], ['flora', () => createFlora(ctx)], ['people', () => createPeople(ctx)], ['fauna', () => createFauna(ctx)], ['precip', () => createPrecipitation(ctx)], ['post', () => createPost(ctx)],
  ];
  for (let i = 0; i < steps.length; i++) { progress(i / steps.length); await tick(); const t0 = performance.now(); w[steps[i][0]] = await steps[i][1](); (w.times ||= {})[steps[i][0]] = Math.round(performance.now() - t0); }
  w.water.setLevel(S.water); w.flora.setAbundance(S.plants); w.fauna.setAbundance(S.game);
  w.fireMap = new Map(); for (const f of w.arch.firePlaces) { const x = w.fires.add(f); x.setFuel(0.8); w.fireMap.set(f.id, { f, x }); ctx.fires.push({ x: f.x, z: f.z, size: f.size, lit: false, ref: x }); }
  if (fireMod.createTorchFlame) { w.torch = fireMod.createTorchFlame(ctx); w.torch.visible = false; scene.add(w.torch); }
  w.player = new Player(ctx, w.people.player); w.player.waterLevel = waterMod.waterSurfaceAt || ctx.waterAt; w.player.ice = () => w.water.ice || 0; w.cam = new CamRig(ctx); w.proj = new Projectiles(ctx, w.fauna); for (const s of ctx.interact.map.values()) { if (s.kind === 'station') s.pri = s.data.station === 'hearth' ? 1.4 : 0.45; /* somebody may be at work there: who faces the place gets the place, who faces the person the person */ if (s.kind === 'ritual' || s.kind === 'quarry' || s.kind === 'home') s.pri = 0.6; }
  w.audio = G.audio || createAudio(ctx); G.audio ? (G.audio.setCtx ? G.audio.setCtx(ctx) : (w.audio = createAudio(ctx))) : 0; w.audio.setVolume(settings.volume); if (G.audioOn) w.audio.start();
  G.camBlock = block; Object.assign(G, { ctx, flora: w.flora, dressing: w.dressing, fauna: w.fauna, people: w.people, player: w.player, audio: w.audio, fires: w.fires, arch: w.arch, cam: w.cam, proj: w.proj, water: w.water });
  world = w; wire(w); setSize(); progress(1);
  await w.arch.ready?.(); await precompile(w); return w;
}
function disposeWorld() { const w = world; world = null; G.audio?.dispose?.(); G.audio = null; for (const k in held) delete held[k]; w.people.player.setHeld?.(null);
  for (const k of ['fauna', 'people', 'flora', 'dressing', 'fires', 'arch', 'water', 'terrain', 'precip', 'sky', 'atmos']) try { w[k]?.dispose?.(); } catch (e) { console.warn(k, e); }
  w.ctx.U.uHeightTex.value?.dispose(); w.ctx.U.uMaskTex.value?.dispose(); const seen = new Set(), maps = new Set(), all = []; w.scene.traverse((o) => all.push(o)); all.forEach((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); if (m.isMaterial) { for (const v of [...Object.values(m), ...Object.values(renderer.properties.get(m).uniforms || m.uniforms || {}).map((u) => u?.value)]) if (v?.isTexture) maps.add(v); m.dispose(); } } o.dispose?.(); }); for (const t of maps) (t.renderTarget || t).dispose(); /* everything a material of this world looked at */ w.post.dispose?.(); renderer.renderLists?.dispose?.(); }
/** compile every program in parallel before the first frame, for the very target the scene is drawn into (otherwise three builds a second set) */
async function precompile(w) { const t0 = performance.now(), prev = renderer.getRenderTarget(); try { for (const k of ['atmos', 'sky', 'water', 'flora', 'arch', 'fires', 'dressing', 'people', 'fauna', 'precip']) w[k].update?.(0.016, w.ctx); renderer.setRenderTarget(w.post.target || null); if (!renderer.extensions.has('KHR_parallel_shader_compile')) { renderer.compile(w.scene, w.camera); renderer.setRenderTarget(prev); } else { const p = renderer.compileAsync(w.scene, w.camera); renderer.setRenderTarget(prev); await Promise.race([p, new Promise((r) => setTimeout(r, 15000))]); } } catch (e) { console.warn(e); renderer.setRenderTarget(prev); } w.times.compile = Math.round(performance.now() - t0); await tick(); }
/** same season again: put picked plants, stones and arrows back instead of rebuilding everything */
function resetWorld() { const w = world; w.arch.playerHouse?.sync(null); w.fauna.setSnares?.([]); w.fauna.endDrive?.(); for (let i = 0; i < 24; i++) w.flora.regrow(); w.dressing.setUsedNodes?.([]); for (const a of [...w.proj.list]) w.proj.remove(a); w.people.reset?.(); w.people.setGathering(null); w.ctx.herdMarks = null; w.cam.cine = null; w.cam.fp = false; for (const s of [...w.ctx.interact.map.values()]) if (s.kind === 'carcass') w.fauna.removeCarcass(s.data.id); }
function wire(w) {
  const { ctx } = w;
  w.player.onStep = (surface, mode) => { G.audio.play('step:' + surface, { x: ctx.playerPos.x, z: ctx.playerPos.z, gain: mode === 'run' ? 1 : mode === 'sneak' ? 0.3 : 0.6 }); if (mode !== 'sneak') w.fauna.noise?.(ctx.playerPos.x, ctx.playerPos.z, mode === 'run' ? 26 : 10); };
  ctx.on('fauna:attack', (d) => { if (!G.game || G.mode !== 'play') return; G.game.hurt(d.damage, 'animal'); G.fx.hurt = 1; w.cam.shake = 1; w.people.player.play('hurt', 0.6); G.audio.play('hurt', { x: ctx.playerPos.x, z: ctx.playerPos.z }); });
  ctx.on('fauna:call', (d) => { if (d.kind === 'takeoff') G.audio.play('rustle', { x: d.x, z: d.z, gain: 1.3, pitch: 1.4 }); });
  ctx.on('people:shoot', (d) => G.audio.play('bow', { x: d.x, z: d.z, gain: 0.7 }));
  ctx.on('people:follow', (d) => { if (!d.on && G.follower?.npc === d.npc) G.follower = null; });
  ctx.on('fauna:died', (d) => { if (d.wounded && G.mode === 'play') G.ui.toast({ ...T('Yaraladığın hayvan ileride düştü. İzini sür.', 'The animal you wounded has fallen farther on. Follow its trail.'), kind: 'hunt' }); });
  ctx.on('sky:lightning', (d) => ctx.emit('lightning', d));
  w.proj.onHit = (a, h) => { const dead = w.fauna.damage(h.animal, a.damage * (h.vital ? 2 : 1), ctx.playerPos.x, ctx.playerPos.z)?.dead; G.audio.play('arrowHit', { x: h.x, z: h.z }); if (h.animal && !dead && a.kind === 'arrow') w.fauna.noise?.(h.x, h.z, 30); if (dead) G.ui.toast({ ...T('Av düştü. Bıçağınla parçala.', 'The animal has fallen. Butcher it with your blade.'), kind: 'hunt' }); };
  w.proj.onLand = (a) => { const p = a.m.position; G.audio.play('arrowHit', { x: p.x, z: p.z, gain: 0.5 }); w.fauna.noise?.(p.x, p.z, 14); };
}

// ---------------------------------------------------------------- game session
function startGame({ season, save }) {
  const seed = save?.game?.seed ?? (Math.random() * 1e9) | 0, g = createGame({ season, seed, save: save?.game || null, hourSeconds: 45 }); G.game = g; const w = world, st = g.state;
  G.actions = createActions(G); G.rites = createRites(G); G.fx.hurt = G.fx.vision = 0; G.timers.length = 0;
  const away = SITE.id !== 'home', p = save?.pos || [-8.6, 24.4, Math.atan2(HEARTH.x + 8.6, HEARTH.z - 24.4)]; G.site = SITE.id; G.homeNodes = save?.homeNodes || null; w.player.teleport(p[0], p[1], p[2]); w.cam.yaw = p[2] + Math.PI; w.cam.pitch = 0.2; w.cam.cine = null; w.cam.init = true; w.player.setBusy(null);
  w.arch.playerPillar.setMotif(st.pillar.motif || 'fox'); w.arch.playerPillar.setStage(st.pillar.stage, st.pillar.progress); syncGear(true); copyEnv(0, true);
  g.on('day', () => { w.flora.regrow(); w.dressing.regrow?.(); }); g.on('phase', (e) => { G.ui.phaseBanner(e.phase, st.day); });
  g.on('collapse', async () => { w.ctx.env._jump = true; w.player.setBusy('sleep'); await G.ui.fade(1, 0.15); await new Promise((r) => setTimeout(r, 900)); w.player.setBusy(null); G.ui.fade(0, 2); });
  g.on('toast', (e) => G.ui.toast(e));
  g.on('house', () => G.syncHouse()); g.on('visitor', () => G.syncNetwork()); w.ctx.on?.('people:join', (e) => { syncTiers(); const q = e?.as === 'company' && w.ctx.interact.get('npc-' + e.npc); if (q) { q.pri = -1.1; q.r = 1.5; } }); /* the companion is always near: everything else comes first */
  g.on('snare', () => away || w.fauna.setSnares?.(st.snares)); g.on('trial', () => G.syncTrial()); g.on('skill', (e) => { const l = SKILL_TEXT?.[e.id]?.up?.[e.tier - 1]; if (l) G.ui.toast({ tr: l.tr, en: l.en, kind: 'work', npc: l.by }); G.actions.learn('skilled_hands'); });
  g.on('job', (e) => { if (away) return; if (e.phase === 'done' && e.job === 'build') G.syncHouse(); if (e.phase === 'done') { w.people.setJob?.(e.npc, null); if (e.job === 'quarry') w.arch.playerPillar.setStage(st.pillar.stage, st.pillar.progress); } }); g.on('relation', () => syncTiers()); G.follower = null;
  for (const h of away ? [] : st.community?.helpers || []) w.people.setJob?.(h.npc, h.job, { ...jobOpts(h.job), hoursLeft: Math.max(0.1, (h.until.day - st.day) * 24 + h.until.hour - st.hour) }); syncTiers(); g.on('card', () => {}); g.on('over', (e) => over(e.cause)); g.on('won', () => won());
  G.saveNow = (checkpoint) => { const s = { v: 1, season: st.season, site: G.site, homeNodes: G.homeNodes || undefined, guide: G.ui.guide.save() || undefined, quality: w.quality, game: g.serialize(), pos: [w.ctx.playerPos.x, w.ctx.playerPos.z, w.player.yaw], cut: [...(w.flora.nodes?.values?.() || w.flora.nodes || [])].filter((n) => n.cut).map((n) => n.id), mined: w.dressing.usedNodes?.() || [] }; s.game.seed ??= seed; if (st.over) return; store.set('save', s); if (checkpoint || !store.get('checkpoint')) store.set('checkpoint', s); };
  if (save) { for (const id of save.cut || []) w.flora.harvest(id); w.dressing.setUsedNodes?.(save.mined || []); }
  if (st.design) w.arch.playerPillar.setDesign?.(st.design); if (st.pillar.motif === 'own') w.arch.playerPillar.setMotif('own'); G.syncHouse(); if (!away) w.fauna.setSnares?.(st.snares || []); G.syncNetwork(); G.syncTrial();
  if (!save) store.del('checkpoint'); G.ui.startHud(g); G.ui.guide.load(save?.guide); G.saveNow(true); G.mode = 'play'; input.setEnabled(true); canvas.focus({ preventScroll: true });
}
/** a new life begins where this one began, whatever season it has reached */
const firstSeason = () => G.game.state.year?.start || G.game.state.season;
async function over(cause) { if (G.mode !== 'play') return; G.mode = 'over'; input.setEnabled(false); input.unlock(); G.ui.close(); G.rites.active = null; world.player.setBusy('die'); world.cam.cine = { x: world.ctx.playerPos.x, z: world.ctx.playerPos.z, r: 4.6, h: 2.6, look: 0.3, speed: 0.12 }; await new Promise((r) => setTimeout(r, 2600)); const a = await G.ui.showEnd({ won: false, cause, stats: { ...G.game.state.stats, day: G.game.state.day } }); if (a === 'title') return toTitle(); const cp = a === 'continue' ? store.get('checkpoint') : null; await begin({ season: cp?.season || firstSeason(), save: cp, intro: !cp }); }
async function won() { G.pausedBy = 'won'; /* the season waits until the last word is said */ await new Promise((r) => setTimeout(r, 5200)); if (G.mode !== 'play') { G.pausedBy = null; return; } G.pausedBy = 'end'; input.setEnabled(false); input.unlock(); G.saveNow(true); const a = await G.ui.showEnd({ won: true, stats: { ...G.game.state.stats, day: G.game.state.day } }); G.pausedBy = null; if (a === 'title') toTitle(); else if (a === 'again') begin({ season: firstSeason() }); else input.setEnabled(true); }
async function begin({ season, save = null, intro = true, quality = settings.quality }) {
  G.mode = 'load'; await G.ui.fade(1, 0.5); const site = save?.site || 'home', line = lineIn(save); if (world && world.season === season && world.quality === quality && world.site === site && world.line.key === line.key) resetWorld(); else { G.ui.loading(0, T('Taşlar yerini buluyor…', 'The stones find their places…')); await buildWorld(season, quality, (p) => G.ui.loading(p, T('Taşlar yerini buluyor…', 'The stones find their places…')), site, line); G.ui.loading(1); }
  startGame({ season, save }); await G.ui.fade(0, 1.8); if (intro && !save) { const lines = [].concat(INTRO).map((l) => l), t = SEASON_TEXT[season].intro; G.acting = true; const W = (k) => T(...UI_S[k]), ask = W('gd_ask'), first = settings.guided ? 1 : 0, pick = await G.ui.dialog({ name: T(SEASONS[season].tr, SEASONS[season].en), text: { tr: [lines.map((l) => l.tr).join(' '), t.tr, ask.tr].join('\n\n'), en: [lines.map((l) => l.en).join(' '), t.en, ask.en].join('\n\n') }, choices: first ? [T('Güne başla', 'Begin the day'), W('gd_offer')] : [W('gd_offer'), W('gd_alone')] }); G.acting = false; if (pick === first) G.ui.guide.start(); if (pick >= 0) G.ui.opts.onSettings({ guided: true }); /* the next life asks the other way round */ G.ui.phaseBanner(G.game.state.phase, G.game.state.day); }
}
/** what the generations have made of the village: heir = which of the two children the player is (or null), gen, the stones that were raised and the free place in the ring. key changes when the world must be built anew */
function lineIn(save) { const s = save?.game?.state, y = s?.year, gen = y?.gen || 1, raised = s ? stonesOf(s) : [], heir = gen > 1 ? y.who : null; return { heir, gen, raised, socket: freeSocket(raised), key: [heir, gen, raised.map((r) => r.socket + r.motif)].join() }; }
/** v0.5: the season is over. The rules let the weeks pass, a stone tells what they cost, then the land is built anew in its new dress */
G.nextSeason = async () => {
  const g = G.game; if (G.acting || !g?.seasonStatus?.().ok) return; G.acting = true;
  try { G.saveNow(true); input.setEnabled(false); input.unlock(); await G.ui.fade(1, 1.4); const r = g.turnSeason(); if (!r?.ok) { await G.ui.fade(0, 0.8); if (G.mode === 'play') input.setEnabled(true); return; } G.mode = 'load'; G.audio.play('fireWhoosh', G.player.pos); await G.ui.fade(0, 0.8); const c = await G.ui.season(r); await goOn(c?.pass, r.to === 'autumn' ? 'seasons_round' : null); } catch (e) { console.error('season', e); } finally { G.acting = false; }
};
/** from the memory panel, on the first day of a new year only */
async function handover() { const g = G.game; if (G.acting || !g?.seasonStatus?.().handover) return; G.acting = true; try { const c = await G.ui.heirs(g.heirs()); if (c?.pass) { input.setEnabled(false); input.unlock(); G.mode = 'load'; await goOn(c.pass); } } finally { G.acting = false; } }
async function goOn(pass, card) {
  const g = G.game, quality = world.quality; if (pass) { const p = g.passOn(pass); if (p?.ok) await G.ui.generation(p); } const snap = { game: g.serialize(), guide: G.ui.guide.save(), site: 'home', homeNodes: null, pos: null, cut: [], mined: [] }, season = g.state.season, say = T('Mevsim dönüyor…', 'The season turns…');
  await G.ui.fade(1, 0.6); G.ui.loading(0, say); await buildWorld(season, quality, (p) => G.ui.loading(p, say), 'home', lineIn(snap)); G.ui.loading(1); startGame({ season, save: snap }); await G.ui.fade(0, 1.8); G.ui.phaseBanner(G.game.state.phase, G.game.state.day); if (card) G.actions.learn(card);
}
/** companion beside the player, guests from other places in the village (rules -> people) */
G.syncNetwork = () => { const w = world, s = G.game?.state; if (!s) return; w.people.setCompany?.(G.site === 'home' ? null : s.site?.companion || null); w.people.setVisitors?.(G.site === 'home' ? (s.network?.visitors || []).map((v) => v.npc) : []); };
/** the road: rules decide, ui.journey tells it, then the other settlement is built while the last stretch is walked */
G.travel = async (to, companion) => {
  const g = G.game, r = g.journeyStart(to, { companion }); if (!r?.ok) { if (r?.reason) G.ui.toast({ ...r.reason, kind: 'warn' }); return r; } const w0 = world, season = w0.season, quality = w0.quality;
  if (G.site === 'home') G.homeNodes = { cut: [...(w0.flora.nodes?.values?.() || w0.flora.nodes || [])].filter((n) => n.cut).map((n) => n.id), mined: w0.dressing.usedNodes?.() || [] };
  const homeNodes = G.homeNodes, left = g.state.day; G.saveNow(true); G.ui.close(); G.mode = 'travel'; input.setEnabled(false); input.unlock(); const J = G.ui.journey(r); await J.open();
  try { for (let i = 0; i < 40; i++) { const s = g.journeyStep(); await J.leg(s); if (s.arrived) break; if (s.event) { const c = await J.event(s.event); const q = g.journeyChoose(c.id, c.score); if (q?.ok !== false && s.event.choices?.find((x) => x.id === c.id)?.sound) G.audio.play(s.event.choices.find((x) => x.id === c.id).sound, G.player.pos); await J.result(q); } } } catch (e) { console.error('journey', e); }
  const done = g.journeyArrive(); if (homeNodes) { homeNodes.day ??= left; if (to === 'home' && g.state.day > homeNodes.day) homeNodes.cut = []; } const snap = { game: g.serialize(), guide: G.ui.guide.save(), site: to, homeNodes, pos: null, cut: to === 'home' ? homeNodes?.cut : [], mined: to === 'home' ? homeNodes?.mined : [] }; await J.approach();
  await buildWorld(season, quality, (p) => J.progress(p), to, lineIn(snap)); snap.pos = [SITE.arrive.x, SITE.arrive.z, SITE.arrive.yaw]; startGame({ season, save: snap }); G.saveNow(true); await J.close(); G.ui.arrival?.(to, done); G.actions.arrived?.(to, done); return { ok: true };
};
function toTitle() { G.mode = 'title'; G.game = null; input.setEnabled(false); input.unlock(); G.ui.close?.(); world.people.setGathering(null); titleCam(); G.ui.showTitle({ canContinue: !!store.get('save') }); }
function titleCam() { const e = world.ctx.env, s = SEASONS[world.season]; e.hour = world.season === 'winter' ? 16.1 : 18; e.cloud = 0.35; e.rain = e.snowfall = e.storm = 0; e.mist = 0.25; e.temp = s.dayTemp; e.snow = s.snow; e.dry = s.dry; e.wet = 0; world.player.teleport(ENCLOSURE.x + 1, ENCLOSURE.z + 19.5, Math.PI); world.cam.cine = { x: ENCLOSURE.x, z: ENCLOSURE.z, r: 19, h: 6.4, look: 1.6, speed: 0.022, a: 1.05, fov: 46 }; world.cam.init = true; }

// ---------------------------------------------------------------- per-frame helpers
/** the player's own house and its hearth follow the rules */
G.syncHouse = () => { const w = world, s = G.game?.state; if (!w?.arch.playerHouse) return; w.arch.playerHouse.sync(s?.house || null, s?.design || null); const f = w.arch.playerHouse.firePlace; if (f && !w.fireMap.has('own')) { const x = w.fires.add(f); w.fireMap.set('own', { f, x }); w.ctx.fires.push({ x: f.x, z: f.z, size: f.size, lit: false, ref: x }); } if (f) { const c = w.ctx.fires[[...w.fireMap.keys()].indexOf('own')]; if (c) { c.x = f.x; c.z = f.z; } } };
G.syncTrial = () => world?.arch.trial?.sync(G.game?.state?.trial || null);
/** builders need to know where and what */
function jobOpts(job) { const h = job === 'build' && G.game.state.house, P = h && PLOTS.find((p) => p.id === h.plot); return P ? { plot: { x: P.x, z: P.z }, stage: h.stage } : {}; }
function syncTiers() { const g = G.game; if (g?.relation) for (const v of world.people.villagers) v.tier = g.relation(v.id).tier; }
/** twice a second: herds the children have seen, sharper senses after the pouring rite, a child tagging along */
function communityTick() { const w = world, g = G.game; if (!g.perks) return; const p = g.perks(); w.ctx.herdMarks = p.herdMarks && w.fauna.herds ? w.fauna.herds() : null; const v = !!g.state.vision; if (v !== w.sense) { w.sense = v; w.fauna.setSense?.(v); }
  if (!G.acting && !G.pausedBy && G.site === 'home' && !G.rites?.active && !G.ui.blocking && g.seasonStatus?.().ok) G.nextSeason();
  if (G.follower && (g.state.hour > G.follower.until || g.state.day !== G.follower.day || w.ctx.env.night > 0.4)) { w.people.follow?.(G.follower.npc, false); G.follower = null; } }
let gear = ''; const held = {};
function syncGear(force) { const s = G.game.state, sig = s.hand + JSON.stringify(s.wear); if (sig === gear && !force) return; gear = sig; const h = world.people.player; h.setWear({ ...s.wear, necklace: !!(s.wear.necklace || s.wear.shell_necklace) }); h.setHeld(s.hand ? (held[s.hand] ||= itemMesh(s.hand)) : null); if (world.torch) { const on = s.hand === 'torch'; world.torch.visible = on; if (on && world.torch.parent !== held.torch) { held.torch.add(world.torch); world.torch.position.set(0, held.torch.userData.flameY ?? 0.5, 0); world.torch.rotation.set(0, 0, 0); } } }
function copyEnv(dt, jump) {
  const o = G.game.env(), e = world.ctx.env; if (e._jump) { jump = true; e._jump = false; } const k = jump ? 1 : 1 - Math.exp(-dt * 0.7); e.day = o.day; e.hour = o.hour;
  for (const f of ['cloud', 'rain', 'snowfall', 'mist', 'storm', 'snow', 'wet', 'dry', 'temp']) e[f] = lerp(e[f], o[f], k); e.wind.x = lerp(e.wind.x, o.windX, k); e.wind.y = lerp(e.wind.y, o.windZ, k);
}
function updateFires() {
  const e = world.ctx.env, s = G.game?.state, cold = e.temp < 6, eve = e.hour > e.set - 0.8 && e.hour < 23.6, dawn = e.hour > e.rise - 1 && e.hour < e.rise + 1.4;
  let i = 0; for (const [, { f, x }] of world.fireMap) { let lit, fuel = 0.7; if (f.kind === 'hearth') { const q = s && (G.game.fireState?.('hearth') || s.hearth); lit = q ? q.lit : true; fuel = q ? q.fuel : 0.9; } else if (f.id === 'home' || f.id === 'own' || f.house === 'home') { const q = s && (G.game.fireState?.('home') || s.home); lit = q ? q.lit : eve; fuel = q ? q.fuel : 0.6; } else if (f.kind === 'house') lit = eve || dawn || cold; else lit = (eve && e.hour < 22.5) || G.rites?.active === 'ancestors' || G.rites?.active === 'raising' || G.mode === 'title'; if (lit !== x.lit) x.setLit(lit); x.setFuel(fuel); world.ctx.fires[i++].lit = lit; }
}
const FWD = new THREE.Vector3(), FROM = new THREE.Vector3(), act = { moving: 'idle', working: false, heat: 0, shelter: 0, shade: 0, inWater: 0 }, inp = {}, opt = {}, camO = {};
/** an action is running and holds the player; in the walking part of a rite (ancestors, drive hunt) the player is free again */
const busyHands = () => G.acting && G.rites?.phase !== 'walk';
let ctick = false, spot = null, prog = 0, latch = false, sndT = 0, charge = 0, cool = 0, envT = 0, saveT = 0, warnT = 0, treeShade = 0;
function interaction(dt) {
  const g = G, p = g.player, free = !busyHands() && !g.ui.blocking && !inp.aim && g.mode === 'play' && !(g.rites.active && g.rites.phase !== 'walk');
  if (!inp.interact) latch = false; const s = free ? g.ctx.interact.nearest(p.pos.x, p.pos.z, p.fx, p.fz, g.actions.filter) : null;
  if (s !== spot) { if (spot && prog > 0) { p.setBusy(null); } spot = s; prog = 0; }
  if (!spot) { input.on.interact = false; g.ui.setPrompt(null); return; } const d = g.actions.describe(spot);
  if (inp.interact && !latch) { if (prog === 0) { p.face(spot.x, spot.z); if (d.anim) p.setBusy(d.anim, spot); sndT = 0; } prog += dt / d.hold; sndT -= dt; if (d.sound && sndT <= 0) { g.audio.play(d.sound, { x: spot.x, z: spot.z }); sndT = d.every; }
    if (prog >= 1) { const t = spot; prog = 0; input.on.interact = false; latch = !['forage', 'mine'].includes(t.kind); p.setBusy(null); spot = null; g.actions.run(t); g.ui.setPrompt(null); return; } }
  else if (prog > 0) { prog = 0; p.setBusy(null); }
  g.ui.setPrompt({ key: 'E', label: d.label, sub: d.sub, progress: prog > 0 ? prog : null });
}
function combat(dt) {
  const g = G, s = g.game.state, hand = s.hand, p = g.player; cool -= dt; const can = inp.aim && hand && hand !== 'torch' && !busyHands() && !g.ui.blocking && !g.rites.active; opt.aiming = can;
  if (!can) { p.h.arrowNocked = false; if (charge) { charge = 0; held.bow?.userData.setDraw?.(0); } g.ui.crosshair(false, 0); if (inp.fire && hand === 'spear' && cool <= 0 && !busyHands() && !g.ui.blocking) thrust(); return; }
  g.ctx.camera.getWorldDirection(FWD); g.people.player.aimPitch = Math.asin(clamp(FWD.y, -1, 1));
  if (hand === 'bow') {
    if (inp.fire && cool <= 0) { if (charge === 0) { if (!(s.inv.arrow > 0)) { cool = 1.2; g.ui.toast({ ...T('Okun kalmadı. Yontma yerinde yenisini yapabilirsin.', 'No arrows left. Make more at the knapping place.'), kind: 'warn' }); return; } g.audio.play('bowDraw', p.pos); } charge = Math.min(1, charge + dt / 0.95); held.bow?.userData.setDraw?.(charge); }
    else if (charge > 0) { if (charge > 0.18) { const wob = (1 - (g.game.aim?.() ?? 1)) * 0.02; FWD.x += (Math.random() - 0.5) * wob; FWD.y += (Math.random() - 0.5) * wob; FWD.z += (Math.random() - 0.5) * wob; FWD.normalize(); const r = g.game.shoot(); if (r?.ok) { FROM.set(p.pos.x + p.fx * 0.4 + Math.cos(g.cam.yaw) * 0.12, p.y + 1.42, p.pos.z + p.fz * 0.4 - Math.sin(g.cam.yaw) * 0.12); aimFrom(FROM, FWD); g.proj.shoot('arrow', FROM, FWD, 17 + 27 * charge, (r.damage || 30) * (0.45 + 0.55 * charge)); g.audio.play('bow', p.pos); g.people.player.play('shoot', 0.45); cool = 0.55; } else g.ui.toast({ ...r?.reason, kind: 'warn' }); } charge = 0; held.bow?.userData.setDraw?.(0); }
  } else if (hand === 'spear' && inp.fire && cool <= 0) thrust();
  g.people.player.arrowNocked = hand === 'bow' && s.inv.arrow > 0 && cool <= 0; g.ui.crosshair(true, charge);
}
const TGT = new THREE.Vector3();
function aimFrom(from, dir) { const c = G.ctx.camera.position; let t = 60; for (let s = 3; s < 90; s += 1.5) { const x = c.x + dir.x * s, y = c.y + dir.y * s, z = c.z + dir.z * s; if (y < G.ctx.heightAt(x, z) || G.fauna.segmentHit(x, y, z, x + dir.x * 1.5, y + dir.y * 1.5, z + dir.z * 1.5)) { t = s; break; } } TGT.copy(c).addScaledVector(dir, t); dir.copy(TGT).sub(from).normalize(); const v = 17 + 27 * charge, d = Math.min(t, 24); dir.y += 0.5 * 9.81 * d / (v * v); dir.normalize(); }
function thrust() { cool = 0.8; const g = G, p = g.player; g.people.player.play('thrust', 0.55); g.audio.play('spear', p.pos); let h = null; for (const y of [0.45, 0.8, 1.2]) { h = g.fauna.segmentHit(p.pos.x, p.y + y, p.pos.z, p.pos.x + p.fx * 2.5, p.y + y * 0.8, p.pos.z + p.fz * 2.5); if (h) break; } if (h) { const r = g.game.spearHit(); const dead = g.fauna.damage(h.animal, (r?.damage || 35) * (h.vital ? 1.6 : 1), p.pos.x, p.pos.z)?.dead; g.audio.play('arrowHit', p.pos); if (dead) g.ui.toast({ ...T('Av düştü. Bıçağınla parçala.', 'The animal has fallen. Butcher it with your blade.'), kind: 'hunt' }); } }
function quickEat() { const s = G.game.state; if (s.vitals.water < Math.min(70, s.vitals.hunger + 5) && s.sips > 0) { const r = G.game.eat('waterskin'); if (r?.ok !== false) { G.audio.play('drink', G.player.pos); G.people.player.play('drink', 1); return; } } const f = Object.keys(s.inv).filter((i) => s.inv[i] > 0 && ITEMS[i].food && ITEMS[i].cat === 'food').sort((a, b) => ITEMS[b].food.hunger - ITEMS[a].food.hunger).find((i) => ITEMS[i].food.hunger <= 104 - s.vitals.hunger) ; if (f) { const r = G.game.eat(f); if (r?.ok !== false) { G.audio.play('eat', G.player.pos); G.people.player.play('eat', 1.2); G.ui.toast({ tr: `Yedin: ${ITEMS[f].tr}`, en: `You ate: ${ITEMS[f].en}`, kind: 'item' }); } } else { G.ui.guide.tried(); G.ui.toast({ ...T('Şimdi yiyecek bir şey yok ya da tok karnına gerek yok.', 'Nothing to eat right now, or you are full enough.'), kind: 'info' }); } }
function hotkeys() {
  const i = input, g = G; if (busyHands() || g.rites.active && g.rites.phase !== 'walk') { return; } if (g.ui.blocking) return;
  const open = { KeyK: 'community', KeyI: 'inventory', KeyU: 'craft', KeyJ: 'journal', KeyM: 'map', KeyH: 'help', Escape: 'pause' }; for (const k in open) if (i.hit(k)) { G.stationSpot = null; g.ui.open(open[k], k === 'KeyU' ? { station: 'hand' } : undefined); return; }
  if (i.hit('KeyG')) g.ui.guide.skip(); if (i.hit('KeyP')) toggleFps(); if (i.hit('KeyV')) g.cam.fp = !g.cam.fp; if (i.hit('KeyF')) quickEat(); const q = { Digit1: 'bow', Digit2: 'spear', Digit3: 'torch' }; for (const k in q) if (i.hit(k)) { const s = g.game.state; if (s.hand === q[k]) g.game.equip(null); else if (s.inv[q[k]] > 0) { const r = g.game.equip(q[k]); if (r?.ok === false) g.ui.toast({ ...r.reason, kind: 'warn' }); } else g.ui.toast({ tr: `${ITEMS[q[k]].tr} yok.`, en: `You have no ${ITEMS[q[k]].en.toLowerCase()}.`, kind: 'warn' }); } if (i.hit('Digit4')) g.game.equip(null);
}
/** walls hide the camera: only tall ring walls count */
function block(x, y, z) { const A = G.ctx.colliders; if (!camO.inside) for (const h of G.arch.houses) { const d = Math.hypot(x - h.x, z - h.z), R = h.r + 1.1; if (d < R && y < (h.y ?? 0) + 1.5 + (1 - d / R) * 2.6) return true; } for (let i = 0; i < A.length; i++) { const c = A[i]; if (c.off || !c.top || y >= c.top) continue; if (c.type === 'box') { const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0), dx = x - c.x, dz = z - c.z; if (Math.abs(dx * co + dz * si) < c.hx + 0.12 && Math.abs(-dx * si + dz * co) < c.hz + 0.12) return true; continue; } if (c.type !== 'ring') continue; const d = Math.hypot(x - c.x, z - c.z); if (d > c.r0 - 0.15 && d < c.r1 + 0.15 && y < c.top) { if (c.gapHalf) { const ux = Math.cos(c.gap), uz = Math.sin(c.gap), dx = x - c.x, dz = z - c.z; if (dx * ux + dz * uz > 0 && Math.abs(-dx * uz + dz * ux) < c.gapHalf) continue; } return true; } } return false; }

// ---------------------------------------------------------------- loop
let probe = null; // listens to the time of every frame while the game is measured
async function measureHere() {
  if (G.acting || G.mode !== 'play' || G.rites?.active) return; G.acting = true; const t = (k, o = {}) => { const r = { tr: UI_S[k][0], en: UI_S[k][1] }; for (const n in o) for (const l of ['tr', 'en']) r[l] = r[l].replace(`{${n}}`, o[n]?.[l] ?? o[n]); return r; };
  try {
    G.ui.toast({ ...t('m_wait'), kind: 'info' }); const r = await measure(G, (f) => { probe = f; }, renderer), a = r.all, n = Math.round, say = [...r.views.map(([k, v]) => t('m_line', { w: t('m_' + k), f: n(v.fps), l: n(v.low) })), t('m_long', { ms: n(a.long), n: a.hitches })], tip = t('m_' + advise(a, world.quality, scale));
    const facts = [`Gobeklitepe v${__VERSION__}, ${world.quality}, ${innerWidth}x${innerHeight} x${devicePixelRatio || 1}, ${n(scale * 100)}%`, gpuName(renderer), `${r.calls} draw calls, ${(r.tris / 1e6).toFixed(2)}M triangles`], join = (l) => say.map((x) => x[l]).join('\n\n') + '\n\n' + tip[l];
    const i = await G.ui.dialog({ name: t('m_title'), text: { tr: join('tr'), en: join('en'), sub: { tr: facts.join('. '), en: facts.join('. ') } }, choices: [t('m_copy'), T('Tamam', 'All right')] });
    if (i === 0) { let ok = false; try { await navigator.clipboard.writeText([...facts, ...say.map((x) => x[settings.lang] || x.tr)].join('\n')); ok = true; } catch { /* not allowed */ } G.ui.toast({ ...t(ok ? 'm_copied' : 'm_nocopy'), kind: 'info' }); }
  } catch (e) { console.error('measure', e); } finally { probe = null; G.acting = false; }
}
let backArmed = false; // one entry of our own in the history while the game is played
let behind = 0, ft = 0.016; // frames since a hand-skill game opened, smoothed frame time
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000 || 0.016); probe?.((now - last) / 1000 || 0.016); last = now; if (!world || G.mode === 'load' || G.mode === 'boot') return; if (G.mode === 'travel') { step(Math.min(raw, 0.05), false); return; } // the journey screen covers everything
  // behind a hand-skill game the scene is dim and still: draw it seldom, so that the timing of the game stays even on a slow card
  if (ui.mini && !ui.mini.story) { step(Math.min(raw, 0.05), behind++ % Math.min(24, Math.max(2, Math.round(ft / 0.006))) === 0); return; }
  behind = 0; ft += (raw - ft) * 0.05; step(Math.min(raw, 0.05)); adapt(raw);
}
function step(dt, draw = true) {
  renderer.info.reset(); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = shadowEvery < 2 || frames % shadowEvery === 0 || (world.young = (world.young ?? 6) - 1) > 0;
  const w = world, { ctx } = w, e = ctx.env, playing = G.mode === 'play', ui = G.ui, paused = playing && (ui.paused || G.pausedBy === 'end' || document.hidden);
  for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; t.t -= dt; if (t.t <= 0) { G.timers.splice(i, 1); t.r(); } }
  input.touch = ui.touch || null; const active = playing && !ui.blocking && G.pausedBy !== 'end'; if (active && !backArmed) { backArmed = true; try { history.pushState({ play: 1 }, ''); } catch { /* not allowed here */ } } if (input.enabled !== active) { input.setEnabled(active); if (!active) input.unlock(); } input.read(inp);
  if (playing && !paused) {
    const s = G.game.state, p = ctx.playerPos; hotkeys(); envT -= dt; if (envT <= 0) { envT = 0.25; act.heat = w.fires.nearestHeat(p.x, p.z); act.shelter = w.arch.shelterAt(p.x, p.z); treeShade = w.flora.shadeAt ? w.flora.shadeAt(p.x, p.z) : 0; act.shade = Math.max(w.arch.shadeAt(p.x, p.z), treeShade); ctx.playerState.nearFire = act.heat > 0.12; ctx.playerState.torch = s.hand === 'torch'; updateFires(); syncGear(); w.precip.setShelter?.(act.shelter); if ((ctick = !ctick)) communityTick(); }
    act.moving = w.player.mode === 'crouch' ? 'sneak' : w.player.speed < 0.2 ? 'idle' : w.player.mode; act.working = !!w.player.busy && !['sit', 'talk', 'sleep'].includes(w.player.busy); act.inWater = clamp(w.player.depth / 1.1); const slowT = ui.blocking || busyHands() ? 0.35 : 1; G.game.tick(dt * slowT, act); copyEnv(dt);
    combat(dt); interaction(dt); G.rites.update(dt); saveT += dt; if (saveT > 45) { saveT = 0; if (!G.rites.active) G.saveNow(); }
    if (w.player.depth > 0.05 && w.player.speed > 0.4 && Math.random() < dt * 2) G.audio.play('splash', { x: p.x, z: p.z, gain: 0.4 });
  } else if (G.mode === 'title') { envT -= dt; if (envT <= 0) { envT = 0.5; updateFires(); } }
  if (!paused) {
    syncEnv(ctx, dt); const s = G.game?.state; opt.canMove = playing && !ui.blocking && !busyHands() && !w.cam.cine; opt.canRun = !!s && s.vitals.breath > 4 && s.vitals.energy > 6 && !(w.tired); if (s) { if (s.vitals.breath < 5) w.tired = true; else if (s.vitals.breath > 30) w.tired = false; opt.speedMul = (s.vitals.energy < 15 ? 0.8 : 1) * (s.load > s.cap * 0.85 ? 0.85 : 1) * (e.snow > 0.6 ? 0.9 : 1); opt.idle = act.heat > 0.45 && e.temp < 12 ? 'warm' : 'idle'; }
    if (!opt.canMove) { inp.x = inp.y = 0; inp.aim = false; } w.player.update(dt, inp, w.cam.yaw, opt); const house = playing && w.arch.houses.some((h) => h.inside(ctx.playerPos.x, ctx.playerPos.z)); camO.aim = opt.aiming; camO.inside = house; camO.block = block; w.people.player.visible = !(w.cam.fp && !w.cam.cine) && w.cam.cur > 0.75;
    w.cam.calm = access.calm; w.cam.update(dt, w.player, inp, camO); if ((frames & 1) || w.cam.cine) hideNear(w); if (w.cam.cine === null && w.cam.cur <= 0.75) w.people.player.visible = false;
    if (w.torch) w.torch.update?.(dt, ctx);
    for (const k of MODS) { try { w[k].update?.(dt, ctx); } catch (e) { if (!broken.has(k)) { broken.add(k); console.error(k, e); } } } /* one failing module must not stop the game */ w.proj.update(dt);
    const v = s?.vitals; G.fx.hurt = Math.max(0, G.fx.hurt - dt * 0.9); fxv.hurt = Math.max(G.fx.hurt, v ? smoothstep(28, 4, v.health) * 0.7 : 0); fxv.cold = v ? smoothstep(26, 4, v.warmth) : 0; fxv.heat = v ? Math.max(smoothstep(74, 96, v.warmth), e.temp > 33 ? 0.25 * (1 - e.night) : 0) : 0; fxv.vision = lerp(fxv.vision, G.fx.vision, 1 - Math.exp(-dt * 1.5)); fxv.aim = lerp(fxv.aim, opt.aiming ? 0.6 : 0, 1 - Math.exp(-dt * 8)); fxv.sleep = v ? smoothstep(9, 0, v.energy) * (0.35 + 0.25 * Math.sin(e.time * 0.9)) : 0; w.post.set(fxv);
    if (v && v.health < 30 && (warnT -= dt) < 0) { warnT = 1.1; G.audio.play('heartbeat', ctx.playerPos); }
  }
  G.audio.update(paused ? 0 : dt); ui.update(dt); if (draw) w.post.render(dt); if (fpsEl && frames % 20 === 0) fpsLine(); input.endFrame(); frames++;
}
/** nobody stands in front of the lens: people between the camera and the player step out of the picture */
function hideNear(w) { const c = w.ctx.camera.position, p = w.ctx.playerPos, dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); for (const v of w.people.villagers) { const r = v.human?.root; if (!r) continue; const x = v.pos.x - c.x, z = v.pos.z - c.z, d = Math.hypot(x, z); let hide = false; if (!w.cam.cine && d < 2.2 && l > 0.8) { const a = (x * dx + z * dz) / l, s = Math.abs(x * dz - z * dx) / l; hide = a > -0.3 && a < l - 0.4 && s < 0.45 + a * 0.12; } if (hide !== !!v.hiddenNear) { v.hiddenNear = r.userData.nearHidden = hide; r.traverse((o) => { if (o.isMesh) o.layers.set(hide ? 31 : 0); }); } } }
let shadowEvery = 1, hinted = false, fpsEl = null;
function fpsLine() { if (!fpsEl) return; const i = renderer.info.render; fpsEl.textContent = `${Math.round(1 / Math.max(slow, 1e-3))} fps · ${world.quality} · ${Math.round(scale * 100)}% · ${i.calls} çizim · ${(i.triangles / 1e6).toFixed(2)}M üçgen`; }
function toggleFps() { if (fpsEl) { fpsEl.remove(); fpsEl = null; } else { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);font:12px/1.5 monospace;color:#f2e9d6;background:rgba(20,14,10,.6);padding:1px 8px;pointer-events:none;z-index:60'; document.body.append(fpsEl); } }
const MODS = ['atmos', 'sky', 'terrain', 'water', 'flora', 'arch', 'fires', 'dressing', 'people', 'fauna', 'precip'], broken = new Set();
const fxv = { hurt: 0, cold: 0, heat: 0, sleep: 0, vision: 0, aim: 0 };
function adapt(raw) { if (document.hidden) return; slow = lerp(slow, raw, 0.04); if (frames % 90 !== 0 || frames < 180) return; const s0 = scale; shadowEvery = slow > 1 / 48 ? 2 : world.quality === 'high' ? 1 : 2; if (slow > 1 / 38 && scale > 0.55) scale = Math.max(0.55, scale - 0.12); else if (slow > 1 / 24 && scale <= 0.55 && world.quality !== 'low' && !hinted && G.mode === 'play') { hinted = true; G.ui.toast({ ...T('Oyun ağır çalışıyor. Mola ekranından görüntüyü düşürüp yeniden başlarsan akıcılaşır.', 'The game is running slowly. Lower the graphics in the pause screen and start again for a smoother picture.'), kind: 'info' }); } else if (slow < 1 / 57 && scale < 1) scale = Math.min(1, scale + 0.06); if (s0 !== scale) setSize(); }

// ---------------------------------------------------------------- boot
async function main() {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { return fail('Bu oyun için WebGL 2 gerekiyor.<br>This game needs WebGL 2.'); }
  renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false; settings.quality ||= guessQuality(renderer); input = new Input(canvas); input.sens = settings.sens; input.invert = settings.invert; input.tap = !!settings.access?.tap; G.input = input;
  const persist = () => store.set('settings', settings);
  const ui = createUI({ root: $('ui'), lang: settings.lang, quality: settings.quality, volume: settings.volume, sens: settings.sens, invert: settings.invert, access: settings.access, credits: __CREDITS__, version: __VERSION__, getCtx: () => world?.ctx,
    onStart: async (o) => { G.audioOn = true; G.audio?.start(); if (o.quality) settings.quality = o.quality; if (o.lang) settings.lang = o.lang; persist(); const save = o.continueSave ? store.get('save') : null; await begin({ season: save?.season || o.season, save }); },
    onResume: () => {}, onSettings: (s) => { Object.assign(settings, s); persist(); if (s.volume != null) G.audio?.setVolume(s.volume); if (s.sens != null) input.sens = s.sens; if (s.invert != null) input.invert = s.invert; if (s.access) { input.tap = s.access.tap; input.off(); } if (s.lang && world) world.ctx.lang = s.lang; } });
  G.ui = ui; input.onUnlock = () => { if (G.mode === 'play' && !ui.blocking && !busyHands()) ui.open('pause'); };
  const R = (r) => { if (r && r.ok === false && r.reason) ui.toast({ ...r.reason, kind: 'warn' }); return r; };
  const react = (npc, k) => world?.people.react?.(npc, k);
  ui.actions = {
    chat: (npc) => G.actions.chat(npc), depart: async (to, companion) => { G.acting = true; try { return await G.travel(to, companion); } finally { G.acting = false; } },
    barter(npc, give, get) { const mood = G.game.barterMood(npc, give, get), r = G.game.barter(npc, give, get); if (r?.ok) { react(npc, Object.keys(get || {}).length ? 'give' : 'thank'); G.audio.play('cloth', G.player.pos); syncGear(); } else { if (mood?.mood === 'refuse' || mood?.mood === 'little') react(npc, 'refuse'); if (r?.reason && mood?.ok) R(r); } return r; },
    fulfil(id) { const q = G.game.requests().find((x) => x.id === id), r = G.game.fulfil(id); if (r?.ok) { react(q?.npc, 'thank'); G.audio.play('cloth', G.player.pos); G.saveNow(); } else R(r); return r; },
    assignJob(npc, job) { const r = G.game.assignJob(npc, job); if (r?.ok) { react(npc, 'nod'); world.people.setJob?.(npc, job, jobOpts(job)); if (G.follower?.npc === npc) G.follower = null; G.saveNow(); } else react(npc, 'refuse'); return r; },
    houseStart(plot, shape) { const r = R(G.game.houseStart(plot, shape)); if (r?.ok) { G.audio.play('stone', G.player.pos); G.syncHouse(); G.saveNow(); } return r; },
    houseDeliver(id, n) { const r = R(G.game.houseDeliver(id, n)); if (r?.ok) { G.audio.play(id === 'limestone' ? 'stone' : 'branch', G.player.pos); G.syncHouse(); } return r; },
    handover, houseWork: () => G.actions.houseWork(), houseFurnish(id) { const r = R(G.game.houseFurnish(id)); if (r?.ok) { G.audio.play('cloth', G.player.pos); G.syncHouse(); G.saveNow(); } return r; }, setSnare: () => G.actions.setSnare(), editDesign: () => G.actions.editDesign(),
    teach: (npc, lesson) => G.actions.teach(npc, lesson),
    async craft(id, q) { const spot = G.stationSpot, r = G.game.craft(id, q); if (r?.ok) { G.ctx.env._jump = true; G.ui.toast({ ...G.actions.gotText(r.got), kind: 'item' }); if (id === 'flatbread' || id === 'porridge') G.actions.learn('bread'); if (id === 'brew') G.actions.learn('brew'); if (id === 'beads') G.actions.learn('beads'); } else R(r); return r; },
    eat: (id) => { const r = R(G.game.eat(id)); if (r?.ok !== false) G.audio.play(id === 'waterskin' ? 'drink' : 'eat', G.player.pos); return r; }, equip: (id) => R(G.game.equip(G.game.state.hand === id ? null : id)), wear: (id) => { const r = R(G.game.wearToggle(id)); G.audio.play('cloth', G.player.pos); return r; }, drop: (id, n) => R(G.game.drop(id, n || 1)), store: (id, n) => R(G.game.store(id, n || 1)), take: (id, n) => R(G.game.take(id, n || 1)),
    measure: () => measureHere(), sleep: (h) => G.actions.sleep(h), setMotif: (m) => { G.game.setMotif(m); G.arch.playerPillar.setMotif(m); }, resume: () => ui.close(), save: () => { G.saveNow(); ui.toast({ ...T('Kaydedildi.', 'Saved.'), kind: 'info' }); }, title: async () => { G.saveNow(); await ui.fade(1, 0.6); toTitle(); await ui.fade(0, 1); },
    setVolume: (v) => { settings.volume = v; G.audio?.setVolume(v); persist(); }, setQuality: (q) => { settings.quality = q; persist(); }, setLang: (l) => { settings.lang = l; if (world) world.ctx.lang = l; persist(); }, sound: (name, o) => G.audio?.play(name, o || G.player?.pos || {}),
  };
  addEventListener('resize', () => world && setSize()); const keep = () => { if (G.mode === 'play' && !G.rites?.active) G.saveNow(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); addEventListener('pagehide', keep);
  /* a swipe from the edge of the screen or the back button: first it closes what is open or stops the game, only then does it leave the page */
  addEventListener('popstate', () => { backArmed = false; if (G.mode !== 'play') return; keep(); if (ui.panels.name) ui.close(); else if (!ui.blocking) ui.open('pause'); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('Grafik bağlantısı koptu. Sayfayı yenile.<br>Graphics context lost. Please reload.'); });
  boot.style.opacity = 0; setTimeout(() => (boot.style.display = 'none'), 700); ui.loading(0, T('Taşlar uyanıyor…', 'The stones awaken…')); const sv = store.get('save'); await buildWorld(sv?.season || 'spring', settings.quality, (p) => ui.loading(p, T('Taşlar uyanıyor…', 'The stones awaken…')), 'home', lineIn(sv)); ui.loading(1); G.mode = 'title'; titleCam(); ui.showTitle({ canContinue: !!sv }); last = performance.now(); requestAnimationFrame(frame);
}
window.GT = { LAYOUT, G, step, sim(sec, dt = 0.05) { for (let t = 0; t < sec; t += dt) step(dt, false); }, begin, settings, get world() { return world; }, store };
main().catch((e) => { console.error(e); fail('Oyun açılamadı: ' + String(e.message || e)); });
