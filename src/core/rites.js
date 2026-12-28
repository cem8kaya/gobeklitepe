// Ceremonies: camera, villagers, mini-games and rewards.
import { pace } from '../ui/access.js';
import * as THREE from 'three';
import * as Content from '../data/content.js';
import { DRIVE } from '../data/craftwork.js';
import { KITE } from '../world/layout.js';
import { ENCLOSURE, HEARTH, KARAHAN, QUARRY, SAYBURC, ringSocket } from '../world/layout.js';
const T = (tr, en) => ({ tr, en }), { RITUAL_TEXT, STORIES, DRIVE_TEXT } = Content;
export function createRites(G) {
  const R = { active: null, step: 0, order: [], miss: 0, phase: null };
  const say = (o, k) => G.actions.say(o, k), wait = (ms) => G.actions.wait(ms), at = () => ({ x: G.player.pos.x, z: G.player.pos.z });
  const ring = () => G.arch.pillars.filter((p) => !p.central);
  async function intro(id) { const t = RITUAL_TEXT[id]; const i = await G.ui.dialog({ name: t.title, text: { tr: t.intro.tr, en: t.intro.en, sub: t.how }, choices: [T('Başla', 'Begin'), T('Şimdi değil', 'Not now')] }); return i === 0; }
  async function finish(id, score, extra) { const r = G.game.ritualFinish(id, score, extra); const t = RITUAL_TEXT[id]; const d = t.done[Math.floor(Math.random() * t.done.length)]; say(d, 'rite'); if (r?.ok === false) say(r.reason, 'warn'); const c = r?.rewards?.card; if (c) { await wait(900); G.actions.learn(c); G.ui.card(c); } G.saveNow(); return r; }
  function end() { R.active = null; G.cam.cine = null; G.people.setGathering(null); G.player.setBusy(null); for (const p of G.arch.pillars) p.setGlow(0); G.ui.sequence(null); G.fx.vision = 0; G.cam.yaw = G.player.yaw + Math.PI; }
  async function guard(id, fn) { const s = G.game.ritualStatus(id); if (!s.ok) return say(s.reason, 'warn'); if (!(await intro(id))) return; R.active = id; try { await fn(); } catch (e) { console.error(e); } end(); }
  R.start = (id) => ({ story, feast, pour, ancestors, raising })[id]?.();
  const story = () => guard('story', async () => {
    const known = G.game.state.known, LM = Content.STORY_LEOPARD_MAN, tale = LM && (G.game.state.network?.learned || []).includes('tale') && G.site === 'home' && !G.toldLeopard && ((G.toldLeopard = true), LM), s = tale || STORIES.find((s) => !known.includes(s.card)) || STORIES[G.game.state.day % STORIES.length];
    G.people.setGathering('story', HEARTH); G.player.teleport(HEARTH.x + 2.9, HEARTH.z + 1.2, Math.atan2(-2.9, -1.2)); G.player.setBusy('sit'); G.cam.cine = { x: HEARTH.x, z: HEARTH.z, r: 7.5, h: 2.6, look: 0.9, speed: 0.05 }; await wait(1600);
    const score = await G.ui.minigame('story', { story: s }); await finish('story', score, { story: s.id, card: s.card });
  });
  const feast = () => guard('feast', async () => {
    G.people.setGathering('dance', HEARTH); G.player.teleport(HEARTH.x + 3.6, HEARTH.z, -Math.PI / 2); G.player.setBusy('dance'); G.cam.cine = { x: HEARTH.x, z: HEARTH.z, r: 9.5, h: 3.4, look: 0.8, speed: 0.13 }; R.dance = true; await wait(1800);
    const score = await G.ui.minigame('rhythm', { onBeat: () => G.audio.play('stomp', { x: HEARTH.x, z: HEARTH.z }) }); R.dance = false; await finish('feast', score);
  });
  const pour = () => guard('pour', async () => {
    G.player.setBusy('pour'); G.cam.cine = { x: KARAHAN.x, z: KARAHAN.z, r: 5.4, h: 2.4, look: 0.4, speed: 0.06 }; G.fx.vision = 0.35; await wait(1200); G.audio.play('pour', at());
    const score = await G.ui.minigame('pour', { onFlow: () => G.audio.play('pour', { ...at(), gain: 0.6 }), onBreath: () => G.audio.play('breath', at()) }); G.fx.vision = 0.8; await wait(1400); await finish('pour', score);
  });
  const ancestors = () => guard('ancestors', async () => {
    const all = ring(), n = Math.min(6, 4 + Math.min(2, G.game.state.rituals?.ancestors?.count || 0)); const idx = all.map((p) => p.i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } R.order = idx.slice(0, n); R.step = 0; R.miss = 0;
    G.people.setGathering('raise', { x: ENCLOSURE.x, z: ENCLOSURE.z, r: 4.6 }); G.cam.cine = { x: ENCLOSURE.x, z: ENCLOSURE.z, r: 6.2, h: 4.4, look: 1.4, speed: 0.1 }; await wait(1500); await show();
    G.cam.cine = null; G.cam.init = true; R.phase = 'walk'; hud(); await new Promise((r) => { R.resolve = r; R.limit = 100 / pace(); }); R.phase = null; await finish('ancestors', Math.max(0, 1 - R.miss * 0.18) * (R.step / R.order.length), {});
  });
  async function show() { R.phase = 'show'; for (let k = 0; k < R.order.length; k++) { const p = pillar(R.order[k]); R.step = k; hud(); G.audio.play('stone', { x: p.x, z: p.z, gain: 0.7 }); for (let a = 0; a <= 1; a += 0.1) { p.setGlow(a); await wait(45); } await wait(420); for (let a = 1; a >= 0; a -= 0.1) { p.setGlow(a); await wait(35); } p.setGlow(0); } R.step = 0; }
  const pillar = (i) => G.arch.pillars.find((p) => p.i === i && !p.central);
  const hud = () => G.ui.sequence({ order: R.order.map((i) => pillar(i)?.motif), step: R.step, state: R.phase });
  R.touch = async (i) => { if (R.phase !== 'walk') return; const p = pillar(i); if (!p) return; if (R.order[R.step] === i) { p.setGlow(1); G.audio.play('stone', { x: p.x, z: p.z }); R.step++; hud(); if (R.step >= R.order.length) { await wait(900); R.resolve?.(); } } else { R.miss++; G.audio.play('breathHard', at()); say(T('Atalar sessiz kaldı. Sırayı yeniden izle.', 'The ancestors stay silent. Watch the order again.'), 'warn'); for (const q of ring()) q.setGlow(0); await show(); R.phase = 'walk'; hud(); } };
  R.update = (dt) => { if (R.active === 'procession') { if (R.phase === 'walk') walkTick(dt); return; } if (R.active === 'drive') { if (R.phase === 'walk') driveTick(dt); return; } if (R.phase === 'walk') { R.limit -= dt; const d = Math.hypot(G.player.pos.x - ENCLOSURE.x, G.player.pos.z - ENCLOSURE.z); if (R.limit <= 0 || d > 22) { say(T('Tören dağıldı.', 'The rite has broken up.'), 'warn'); R.phase = null; R.resolve?.(); } } };
  // ---- v0.4: the shared act of another settlement
  const RT = (id) => Content.RITE_TEXT?.[id] || {}, pickOne = (a) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a);
  R.site = async (id) => {
    const s = G.game.siteRite(id); if (!s.ok) return say(s.reason, 'warn'); const t = RT(id), i = await G.ui.dialog({ name: t.title || s.label, text: { tr: t.intro?.tr || '', en: t.intro?.en || '', sub: t.how }, choices: [T('Başla', 'Begin'), T('Şimdi değil', 'Not now')] }); if (i !== 0) return;
    R.active = id; let score = 0; try { score = await ({ procession, relief, burial })[id](t); } catch (e) { console.error(e); } glow(null); end(); if (score == null) return; const r = G.game.siteRiteDone(id, score); if (r?.ok === false) return say(r.reason, 'warn'); G.ctx.env._jump = true; const d = pickOne(t.done); if (d) say(d, 'rite'); if (r?.got && Object.keys(r.got).length) say(G.actions.gotText(r.got), 'item'); if (r?.learned && t.learned) { await wait(1200); say(t.learned, 'card'); } if (id === 'burial') G.arch.siteApi?.burial?.(1); G.saveNow();
  };
  /** a soft light on the ground where the next step of the procession is */
  let lamp = null; function glow(p) { if (!p) { if (lamp) lamp.visible = false; return; } if (!lamp || lamp.userData.scene !== G.ctx.scene) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,190,110,.95)'); q.addColorStop(.45, 'rgba(255,150,70,.4)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); lamp = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); lamp.renderOrder = 3; lamp.userData.scene = G.ctx.scene; G.ctx.scene.add(lamp); } lamp.visible = true; lamp.position.set(p.x, G.ctx.heightAt(p.x, p.z) + 0.09, p.z); }
  const stepText = (t, id) => { const s = Array.isArray(t.steps) ? t.steps.find((x) => x.id === id) : t.steps?.[id]; return s?.text || s?.line || s; };
  /** in by one stair, slowly past the shafts and the head, out by the other */
  async function procession(t) {
    const P = G.arch.siteApi?.procession; if (!P?.length) return null; await G.ui.fade(1, 0.6); const p0 = P[0], s0 = P[1] || p0, yaw = p0.yaw ?? Math.atan2(s0.x - p0.x, s0.z - p0.z); G.player.teleport(p0.x - Math.sin(yaw) * 2.6, p0.z - Math.cos(yaw) * 2.6, yaw); G.cam.yaw = yaw + Math.PI; G.cam.pitch = 0.18; G.cam.init = true; G.people.setGathering('procession', null, { points: P }); await wait(400); await G.ui.fade(0, 1.2);
    R.points = P; R.step = 0; R.haste = 0; R.limit = 150 / pace(); R.hold = 0; R.text = t; R.phase = 'walk'; glow(P[0]); say(t.start || T('Yavaş yürü, ışığı izle. Arkanda herkes geliyor.', 'Walk slowly and follow the light. Everyone is behind you.'), 'rite'); const ok = await new Promise((r) => { R.resolve = r; }); R.phase = null; if (!ok) return null; G.people.setGathering('raise', { x: P[P.length - 1].x, z: P[P.length - 1].z, r: 3.4 }); G.cam.cine = { x: P[P.length - 1].x, z: P[P.length - 1].z, r: 6.5, h: 2.6, look: 1.1, speed: 0.08 }; G.fx.vision = 0.4; await wait(3800); return Math.max(0.25, 1 - Math.min(0.6, R.haste * 0.11) - (R.limit < 40 ? 0.15 : 0));
  }
  function walkTick(dt) {
    const P = R.points, p = P[R.step], q = G.player.pos, d = Math.hypot(q.x - p.x, q.z - p.z); R.limit -= dt; if (G.player.mode === 'run' && G.player.speed > 3) R.haste += dt; if (R.limit <= 0 || Math.hypot(q.x - KARAHAN.x, q.z - KARAHAN.z) > KARAHAN.rampEnd + 16) { say(T('Tören dağıldı.', 'The rite has broken up.'), 'warn'); R.phase = null; return R.resolve?.(false); }
    if (d < 1.35) { R.hold += dt; const need = p.id === 'head' || p.id === 'basin' ? 1.6 : 0.15; if (R.hold >= need) { R.hold = 0; R.step++; const l = stepText(R.text, p.id); if (l) say(l, 'rite'); G.audio.play(p.id === 'basin' ? 'pour' : p.id === 'head' ? 'breath' : 'hands', at()); G.people.processionTo?.(R.step); if (R.step >= P.length) { R.phase = null; glow(null); return R.resolve?.(true); } glow(P[R.step]); } } else R.hold = 0;
  }
  /** the figures one after the other, then the story they may have told */
  async function relief(t) {
    const A = G.arch.siteApi || {}, V = A.reliefView, F = A.relief || []; await G.ui.fade(1, 0.5); G.people.setGathering('sit', V ? { x: V.x, z: V.z, r: 2.6 } : SAYBURC); if (V) { G.player.teleport(V.x, V.z, V.yaw); G.player.setBusy('sit'); }
    for (let i = 0; i < F.length; i++) { const f = F[i], fx = f.wx ?? f.x, fz = f.wz ?? f.z, a = V ? Math.atan2(V.z - fz, V.x - fx) : 0; G.cam.cine = { x: fx, z: fz, a, r: 1.75, h: 1.0, look: 0.12, speed: 0, fov: 50 }; G.cam.init = true; if (!i) await G.ui.fade(0, 0.9); const l = stepText(t, f.id); if (l) await G.ui.dialog({ name: t.title || T('Kabartma', 'The relief'), text: l, choices: [i < F.length - 1 ? T('Sonraki figür', 'Next figure') : T('Hikâyeyi dinle', 'Hear the story')] }); }
    if (V) { const m = F.length ? { x: F.reduce((s, f) => s + (f.wx ?? f.x), 0) / F.length, z: F.reduce((s, f) => s + (f.wz ?? f.z), 0) / F.length } : V; G.cam.cine = { x: m.x, z: m.z, a: Math.atan2(V.z - m.z, V.x - m.x), r: 4.2, h: 1.7, look: 0.5, speed: 0, fov: 50 }; } const S = Content.STORY_LEOPARD_MAN || STORIES[0]; return G.ui.minigame('story', { story: S });
  }
  /** earth and stones, basket by basket */
  async function burial(t) {
    await G.ui.fade(1, 0.5); const S = SAYBURC, api = G.arch.siteApi || {}; let k = 0; G.people.setGathering('bury', { x: S.x, z: S.z, r: S.rInner - 0.6 }, { heap: api.earthHeap, tips: api.tipPoints }); if (G.game.siteRite('burial')?.done) api.burial?.(k = 0.15); const a = S.gap + 0.5; G.player.teleport(S.x + Math.cos(a) * (S.rOuter + 1.2), S.z + Math.sin(a) * (S.rOuter + 1.2), Math.atan2(-Math.cos(a), -Math.sin(a))); G.player.setBusy('gather'); G.cam.cine = { x: S.x, z: S.z, r: S.rOuter + 5, h: 4.4, look: 0.3, speed: 0.06 }; await wait(300); await G.ui.fade(0, 1);
    if (t.steps) { const l = stepText(t, Array.isArray(t.steps) ? t.steps[0]?.id : Object.keys(t.steps)[0]); if (l) say(l, 'rite'); } return G.ui.minigame('rhythm', { mode: 'haul', title: t.title || T('Yapıyı göm', 'Bury the building'), onBeat: () => { k = Math.min(1, k + 0.05); api.burial?.(k); G.audio.play('stone', { x: S.x, z: S.z, gain: 0.5, pitch: 0.9 }); G.audio.play('rustle', at()); } });
  }
  // ---- communal drive hunt: the player walks and runs freely, the herd flees from everybody
  R.drive = async () => {
    const s = G.game.driveStatus(); if (!s.ok) return say(s.reason, 'warn'); const D = DRIVE_TEXT || {}; const i = await G.ui.dialog({ name: D.title || T('Sürek avı', 'Drive hunt'), text: { tr: D.intro?.tr || 'Sürüyü taş duvarların arasına süreceğiz.', en: D.intro?.en || 'We will drive the herd between the stone walls.', sub: D.how }, choices: [T('Başla', 'Begin'), T('Şimdi değil', 'Not now')] }); if (i !== 0) return;
    const go = G.game.driveStart(); if (!go.ok) return say(go.reason, 'warn'); R.active = 'drive'; R.phase = 'gather';
    try {
      await G.ui.fade(1, 0.6); const info = G.fauna.startDrive({ seconds: DRIVE.seconds / pace() }); if (!info) { say(T('Yakınlarda sürü yok. Yarın yeniden bakarız.', 'There is no herd nearby. We will look again tomorrow.'), 'warn'); await G.ui.fade(0, 0.8); return; }
      const p = info.start; if (p) { G.player.teleport(p.x, p.z, p.yaw); G.cam.yaw = p.yaw + Math.PI; G.cam.pitch = 0.16; G.cam.init = true; } G.people.setGathering('beat', KITE, { ids: go.helpers }); await wait(500); await G.ui.fade(0, 1); R.phase = 'walk'; R.limit = 1e9; const q = await new Promise((r) => { R.resolve = r; }); R.phase = 'end'; G.ui.drive?.({ ...q, phase: 'end' });
      const inside = q.inside, player = q.player ?? 0.5; if (inside) G.people.setGathering('archers', KITE); G.cam.cine = { x: KITE.cx, z: KITE.cz, r: KITE.r + 9, h: 6.5, look: 0.4, speed: 0.07 }; await wait(inside ? 4200 : 2000); await G.ui.fade(1, 0.8); const r = G.game.driveFinish({ inside, total: q.total, player }); G.fauna.endDrive({ taken: r?.taken ?? 0 }); G.ctx.env._jump = true; G.player.teleport(KITE.x + Math.cos(KITE.dir) * 5, KITE.z + Math.sin(KITE.dir) * 5, KITE.dir + Math.PI / 2); end(); await G.ui.fade(0, 1.2);
      const k = inside === 0 ? 'none' : inside / Math.max(1, q.total) < 0.5 ? 'few' : 'many', L = D.done?.[k]; say(L ? L[Math.floor(Math.random() * L.length)] : T('Av bitti.', 'The hunt is over.'), 'hunt'); if (r?.got && Object.keys(r.got).length) say(G.actions.gotText(r.got), 'item'); G.actions.learn('kite'); G.saveNow();
    } catch (e) { console.error(e); G.fauna.endDrive?.(); await G.ui.fade(0, 0.5); } finally { G.ui.drive?.(null); end(); }
  };
  function driveTick(dt) { const q = G.fauna.driveState(); if (!q) return R.resolve?.({ inside: 0, total: 0, over: true }); G.people.beat?.(q); G.fauna.setBeaters?.(G.people.beaters?.() || []); G.ui.drive?.({ inside: q.inside, total: q.total, left: q.left, phase: 'drive' }); if (q.over) { R.phase = 'end'; R.resolve?.({ ...q }); } }
  R.haul = async () => {
    const n = G.game.pillarNeeds(); if (n && n.ok === false) { const r = n.reason || n.needs?.map((x) => x.reason).find(Boolean); return say(r || T('Taşımak için topluluğun desteği, ip ve odun gerekli.', 'Hauling needs the support of the community, cord and wood.'), 'warn'); }
    R.active = 'haul'; G.people.setGathering('haul', { x: QUARRY.x - 9, z: QUARRY.z + 4 }); G.player.teleport(QUARRY.x - 7, QUARRY.z + 3, Math.atan2(-1, 0.4)); G.player.setBusy('haul'); G.cam.cine = { x: QUARRY.x - 8, z: QUARRY.z + 3, r: 11, h: 3.6, speed: 0.08 }; await wait(1500);
    const s = await G.ui.minigame('rhythm', { mode: 'haul', title: T('Taşı çek', 'Haul the stone'), onBeat: () => { G.audio.play('stomp', at()); G.audio.play('grind', { ...at(), gain: 1.2 }); } }); await G.ui.fade(1, 1); const r = G.game.pillarWork(s); if (r?.ok === false) say(r.reason, 'warn'); const p = G.game.state.pillar; G.arch.playerPillar.setStage(p.stage, p.progress); const o = ringSocket(ENCLOSURE.emptySocket); if (p.stage === 4) G.player.teleport(ENCLOSURE.x, ENCLOSURE.z + 15, Math.PI); end(); await G.ui.fade(0, 1.4); if (p.stage === 4) say(T('Taş, büyük yapının kıyısında. Dikme töreni için altı porsiyon yemek hazırla.', 'The stone rests beside the great building. Prepare six portions of food for the raising.'), 'work'); G.saveNow();
  };
  const raising = () => guard('raising', async () => {
    const o = ringSocket(ENCLOSURE.emptySocket); const guests = G.game.guests?.() || []; if (guests.length) { G.people.setVisitors?.(guests); say(T('Komşu tepelerden gelenler de ipin ucundan tutuyor.', 'People from the other hills take hold of the rope as well.'), 'bond'); } G.people.setGathering('haul', { x: ENCLOSURE.x, z: ENCLOSURE.z }); G.player.teleport(ENCLOSURE.x + 0.4, ENCLOSURE.z + 3.4, Math.atan2(o.x - ENCLOSURE.x, o.z - ENCLOSURE.z)); G.player.setBusy('haul'); G.cam.cine = { x: ENCLOSURE.x, z: ENCLOSURE.z, r: 7.6, h: 5.2, look: 1.6, speed: 0.07 }; await wait(1600);
    const score = await G.ui.minigame('rhythm', { mode: 'haul', title: T('Dikilitaşı dik', 'Raise the pillar'), onBeat: () => { G.audio.play('stomp', { x: ENCLOSURE.x, z: ENCLOSURE.z }); } }); G.audio.play('stone', { x: o.x, z: o.z, gain: 1.6, pitch: 0.5 }); G.cam.shake = 1; G.people.setGathering('dance', { x: ENCLOSURE.x, z: ENCLOSURE.z, r: 4.6 }); G.player.setBusy('raise'); const r = await finish('raising', score); G.arch.playerPillar.setStage(5, 1); for (const p of ring()) p.setGlow(0.8); await wait(4200);
  });
  return R;
}
