// What each interaction spot offers and does. Talks to the game rules; the 3D modules stay ignorant of them.
import { ITEMS } from '../data/items.js';
import * as Content from '../data/content.js';
import { LESSONS } from '../data/community.js';
import { HOUSE_STAGES, KNAP_FOR, skillTier } from '../data/craftwork.js';
import { groundMask } from '../world/height.js';
import { PLOTS } from '../world/layout.js';
import { HEARTH } from '../world/layout.js';
import { heightAt } from '../world/height.js';
import { namesChild } from '../data/year.js';
const T = (tr, en) => ({ tr, en }), { NPC_LINES, KNOWLEDGE, VILLAGERS, LESSON_TEXT, HOUSE_TEXT, SNARE_TEXT, ROLE_HOUSE, PLACE_TEXT, VISITOR_TEXT, AWAY_TEXT, LATER_ABOUT } = Content;
const MOTIF_CARD = { fox: 'fox', crane: 'cranes', leopard: 'leopard', vulture: 'vulture', aurochs: 'aurochs', boar: 'boar' };
const STATION = { grind: T('Tahıl öğüt', 'Grind grain'), knap: T('Taş yont, alet yap', 'Knap stone, make tools'), hides: T('Deri işle, et kurut', 'Work hides, dry meat'), weave: T('Sepet ve hasır ör', 'Weave baskets and mats'), trough: T('Taş tekne', 'Stone trough'), hearth: T('Ortak ocak', 'Communal hearth') };
export function createActions(G) { // G = live bag from main: {ctx, game, ui, flora, dressing, fauna, people, player, audio, fires, arch, rites, fx, saveNow}
  const hasBlade = () => !!(G.game.state.inv.blade || G.game.state.inv.obsidian_blade);
  const L = (o) => (typeof o === 'string' ? o : o?.[G.ui.lang || G.ctx.lang] ?? o?.tr ?? ''), say = (o, kind = 'info') => o && G.ui.toast({ ...(typeof o === 'string' ? { tr: o, en: o } : o), kind });
  const gotText = (got) => { const f = (l) => Object.entries(got || {}).filter(([, n]) => n > 0).map(([id, n]) => `${n} × ${ITEMS[id]?.[l] ?? id}`).join(', '); return { tr: '+ ' + f('tr'), en: '+ ' + f('en') }; };
  const done = (r, okKind = 'item') => { if (r?.ok) { if (r.got && Object.keys(r.got).length) say(gotText(r.got), okKind); } else say(r?.reason, 'warn'); return !!r?.ok; };
  const RAW = {
    forage: { label: (s) => { const it = ITEMS[s.data.item]; return T(`Topla: ${it.tr}`, `Gather: ${it.en}`); }, hold: (s) => ({ wood: 1.5, stick: 0.9, einkorn: hasBlade() ? 1.2 : 1.9, barley: hasBlade() ? 1.2 : 1.9 })[s.data.item] ?? 1.1, anim: 'gather', sound: (s) => ['wood', 'stick'].includes(s.data.item) ? 'branch' : 'pick', every: 0.55,
      act: (s) => { const r = G.game.gather(s.data.item, s.data.plant); if (done(r)) { G.flora.harvest(s.data.node); if (KNOWLEDGE[s.data.plant]) learn(s.data.plant); } } },
    mine: { label: (s) => T(`Al: ${ITEMS[s.data.item].tr}`, `Take: ${ITEMS[s.data.item].en}`), hold: 1.7, anim: 'strike', sound: (s) => s.data.item === 'flint' ? 'knap' : s.data.item === 'ochre' ? 'scrape' : 'stone', every: 0.6,
      act: (s) => { if (done(G.game.mine(s.data.item))) { G.dressing.mine(s.data.node); if (s.data.item === 'flint') learn('flint'); } } },
    water: { label: () => (G.ctx.env.season === 'winter' ? T('Buzlu suyu iç, tulumu doldur', 'Drink the icy water, fill the skin') : T('Su iç, tulumu doldur', 'Drink, fill the skin')), hold: 1.3, anim: 'drink', sound: () => 'drink', every: 0.7,
      act: () => { G.game.drink(); if (G.game.state.inv.waterskin) { G.game.fillSkin(); G.audio.play('pour', at()); } say(T('Su serin ve berrak.', 'The water is cool and clear.')); learn('rain_water'); } },
    carcass: { label: () => T('Hayvanı parçala', 'Butcher the animal'), sub: () => hasBlade() ? null : T('Çakmaktaşı bıçak gerekli', 'Needs a flint blade'), hold: 3, anim: 'scrape', sound: () => 'butcher', every: 0.8,
      act: (s) => { const r = G.game.butcher(s.data.species); if (done(r)) { G.fauna.removeCarcass(s.data.id); learn({ gazelle: 'gazelle', aurochs: 'aurochs', boar: 'boar', crane: 'cranes', leopard: 'leopard', vulture: 'vulture' }[s.data.species]); } } },
    projectile: { label: (s) => T(`Geri al: ${ITEMS[s.data.a.kind].tr}`, `Recover: ${ITEMS[s.data.a.kind].en}`), hold: 0.35, anim: 'gather', act: (s) => { G.game.recoverArrow(); G.audio.play('pick', at()); G.proj.remove(s.data.a); } },
    knowledge: { label: (s) => T(`İncele: ${KNOWLEDGE[s.data.card]?.title.tr ?? ''}`, `Examine: ${KNOWLEDGE[s.data.card]?.title.en ?? ''}`), hold: 0.4, act: (s) => { G.game.learn(s.data.card); G.ui.card(s.data.card); } },
    pillar: { when: () => true, label: (s) => G.rites.active === 'ancestors' ? T('Kabartmaya dokun', 'Touch the relief') : T('Dikilitaşı incele', 'Examine the pillar'), hold: 0.35, anim: 'talk',
      act: (s) => { G.audio.play('hands', at()); if (G.rites.active === 'ancestors') return G.rites.touch(s.data.i); const own = MOTIF_CARD[s.data.motif], kn = G.game.state.known, c = s.data.central ? 'central_pillars' : [own, 't_pillars', 'face_pillar', 'new_finds', 'evidence_note'].find((k) => k && !kn.includes(k)) || own || 't_pillars'; G.game.learn(c); G.ui.card(c); } },
    station: { label: (s) => STATION[s.data.station], hold: 0.25, act: (s) => (s.data.station === 'hearth' ? hearth() : s.data.station === 'trough' ? trough() : openCraft(s.data.station, s)) },
    storage: { label: () => (away() ? T('Köyün deposu', 'Stores of the village') : T('Depo çukurları', 'Storage pits')), hold: 0.25, act: () => { learn(G.game.state.known.includes('storage') && !away() ? 'granaries' : 'storage'); if (away()) say(T('Bu depo ev sahiplerinin. Paylaşmak isterlerse sofraya getirirler.', 'These stores belong to your hosts. What they want to share comes to the meal.')); else G.ui.open('storage'); } },
    home: { label: () => (away() ? T('Konuk evi', 'Guest house') : T('Evin', 'Your house')), hold: 0.25, act: () => home() },
    quarry: { label: () => T('Dikilitaş işi', 'Work on the pillar'), hold: 0.3, act: (s) => quarry(s) },
    ritual: { when: (s) => !away() && !['story', 'feast'].includes(s.data.id) && !G.rites.active && (s.data.id !== 'raising' || G.game.state.pillar.stage === 4), label: (s) => ({ ancestors: T('Ata töreni', 'Rite of the ancestors'), pour: T('Su dökme töreni', 'Rite of pouring'), raising: T('Dikilitaşı dik', 'Raise the pillar') })[s.data.id], sub: (s) => { const r = G.game.ritualStatus(s.data.id); return r.ok ? null : r.reason; }, hold: 0.8, act: (s) => G.rites.start(s.data.id) },
    plot: { when: () => !G.rites.active && !G.game.state.house, label: () => T('Buraya ev kur', 'Build a house here'), hold: 0.4, act: (s) => { learn('house_building'); G.ui.open('build', { plot: s.data.plot }); } },
    build: { when: () => !G.rites.active, label: () => { const h = G.game.state.house, S = HOUSE_STAGES[h?.stage]; return S ? T(`Evini yap: ${S.tr.toLocaleLowerCase('tr')}`, `Build your house: ${S.en.toLowerCase()}`) : T('Evini döşe', 'Furnish your house'); }, hold: 0.3, act: () => G.ui.open('build') },
    road: { when: () => !G.rites.active, label: () => (G.site && G.site !== 'home' ? T('Eve dönüş yolu', 'The road home') : T('Yola çık', 'Set out on a journey')), hold: 0.4, act: () => { learn('journeys'); G.ui.open('road'); } },
    siterite: { when: () => !G.rites.active, label: (s) => G.game.siteRite?.(s.data.id)?.label || T('Törene katıl', 'Join the rite'), sub: (s) => { const r = G.game.siteRite?.(s.data.id); return !r || r.ok ? null : r.reason; }, hold: 0.7, act: (s) => G.rites.site(s.data.id) },
    drive: { when: () => !G.rites.active, label: () => T('Sürek avı', 'Drive hunt'), sub: () => { const r = G.game.driveStatus(); return r.ok ? null : r.reason; }, hold: 0.6, act: () => G.rites.drive() },
    snare: { when: () => !G.rites.active, label: (s) => { const q = (G.game.state.snares || []).find((x) => x.id === s.data.id); return q?.state === 'caught' ? T('Tuzaktakini al', 'Take the catch') : q?.state === 'sprung' ? T('Boşa kapanan tuzağı al', 'Pick up the sprung snare') : T('Tuzağa bak', 'Check the snare'); }, hold: 1, anim: 'gather', sound: () => 'rustle', act: (s) => { const q0 = (G.game.state.snares || []).find((x) => x.id === s.data.id), q = q0 && { ...q0 }, prey = q?.prey, r = G.game.snareTake(s.data.id); const was = q?.state; if (r?.ok) { const c = was === 'caught' ? SNARE_TEXT?.caught?.[prey] : was === 'sprung' ? SNARE_TEXT?.sprung : null; if (r.got && Object.keys(r.got).length) say(gotText(r.got), 'item'); if (c) say(Array.isArray(c) ? c[0] : c, 'hunt'); else if (!Object.keys(r.got || {}).length) say(r.reason || SNARE_TEXT?.empty, 'hunt'); } else say(r?.reason, 'warn'); G.fauna.setSnares?.(G.game.state.snares); } },
    trial: { when: () => !G.rites.active && !away(), label: () => TRIAL[G.game.trial().action][0], sub: () => { const v = G.game.trial(); return v.ok ? null : v.reason; }, hold: (s) => (G.game.trial().ok ? 1.1 : 0.4), anim: 'gather', sound: () => (G.game.trial().action === 'open' ? 'scrape' : 'rustle'), every: 0.6, act: () => trial() },
    npc: { when: (s) => !G.rites.active, label: (s) => { const v = G.people.villagers.find((v) => v.id === s.data.id); return T(`Konuş: ${v?.name.tr ?? ''}`, `Talk: ${v?.name.en ?? ''}`); }, hold: 0.2, act: (s) => talk(s.data.id) },
  };
  const TRIAL = { open: [T('Burayı ekim için aç', 'Clear this ground for seed'), 'strike', 'scrape', 2.6], sow: [T('Tohumu serp', 'Scatter the seed'), 'gather', 'rustle', 2.2], tend: [T('Ot ayıkla, kuşları kov', 'Weed and chase off the birds'), 'gather', 'pick', 2], wait: [T('Deneme yeri', 'The trial plot'), 'gather', 'rustle', 0.4], harvest: [T('Başakları topla', 'Gather the ears'), 'gather', 'pick', 2.4] };
  /** the small plot past Sela's doorstep: one visit is one job */
  async function trial() {
    const v = G.game.trial(); learn('first_sowing'); if (!v.ok) return say(v.reason, 'warn'); const [, anim, sound, sec] = TRIAL[v.action]; G.player.setBusy(anim); for (let i = 0; i < 3; i++) { G.audio.play(sound, at()); await wait(sec * 1000 / 3); } G.player.setBusy(null);
    const r = G.game.trialWork(0.55 + 0.1 * tier('weave') + 0.05 * tier('hunt')); G.syncTrial?.(); if (!r?.ok) return say(r?.reason, 'warn'); if (r.got && Object.keys(r.got).length) say(gotText(r.got), 'item'); say(r.line, 'work'); if (r.action === 'harvest') learn('shattering'); G.saveNow();
  }
  const at = () => ({ x: G.player.pos.x, z: G.player.pos.z }), away = () => !!G.site && G.site !== 'home';
  function learn(card) { if (card && KNOWLEDGE[card] && !G.game.state.known.includes(card)) { G.game.learn(card); const t = KNOWLEDGE[card].title; say({ tr: `Yeni bilgi taşı: ${t.tr}`, en: `New knowledge stone: ${t.en}` }, 'card'); } }
  function openCraft(station, s) { G.stationSpot = s; learn({ grind: 'grinding', hides: 'clothing', knap: 'flint' }[station]); G.ui.open('craft', { station }); }
  async function hearth() {
    const st = G.game.state, lit = (G.game.fireState?.('hearth') || st.hearth).lit, opts = [], add = (t, f) => opts.push([t, f]);
    if (!lit) add(T('Közü canlandır', 'Rekindle the embers'), () => busy('kindle', 'gather', 2.6, () => { const r = G.game.kindle('hearth'); r?.ok === false ? say(r.reason, 'warn') : G.audio.play('fireWhoosh', { x: HEARTH.x, z: HEARTH.z }); }));
    add(T('Yemek pişir', 'Cook food'), () => { learn('hearth_life'); G.ui.open('craft', { station: 'hearth' }); });
    if (st.inv.wood) add(T(`Odun at (${st.inv.wood})`, `Add wood (${st.inv.wood})`), () => busy('branch', 'gather', 1, () => { const r = G.game.addFuel('hearth'); if (r?.ok === false) say(r.reason, 'warn'); }));
    const food = Object.keys(st.inv).filter((id) => st.inv[id] > 0 && ITEMS[id]?.cat === 'food'); if (food.length) add(T('Yemeğini paylaş', 'Share your food'), () => share(food));
    if (away()) { add(T('Konuk sofrasına otur', 'Sit down to the guests\' meal'), async () => { const r = G.game.hostMeal(); if (r?.ok === false) return say(r.reason, 'warn'); G.player.setBusy('sit'); await G.ui.fade(0.85, 0.8); G.ctx.env._jump = true; await wait(500); await G.ui.fade(0, 1); G.player.setBusy(null); say(PLACE_TEXT?.[G.site]?.meal || T('Karnın doydu. Kimse bir şey sormadı, herkes bir şey uzattı.', 'You have eaten your fill. Nobody asked for anything, everybody handed you something.'), 'bond'); if (r?.got && Object.keys(r.got).length) say(gotText(r.got), 'item'); }); const as = G.game.ritualStatus('story'), af = G.game.ritualStatus('feast'); if (as.ok) add(T('Hikâye dinle', 'Listen to a story'), () => G.rites.start('story')); if (af.ok) add(T('Şölen ve halka dansı', 'Feast and circle dance'), () => G.rites.start('feast')); add(T('Yemek pişir', 'Cook food'), () => G.ui.open('craft', { station: 'hearth' })); add(T('Ateş başında dinlen (1 saat)', 'Rest by the fire (1 hour)'), () => rest(1)); add(T('Ayrıl', 'Leave'), null); return choose(T('Köyün ocağı', 'Hearth of the village'), T('Ateşin çevresinde sana da yer açıyorlar.', 'They make room for you by the fire.'), opts); }
    const rs = G.game.ritualStatus('story'), rf = G.game.ritualStatus('feast'); if (rs.ok) add(T('Hikâye dinle', 'Listen to a story'), () => G.rites.start('story')); if (rf.ok) add(T('Şölen ve halka dansı', 'Feast and circle dance'), () => G.rites.start('feast'));
    add(T('Ateş başında dinlen (1 saat)', 'Rest by the fire (1 hour)'), () => rest(1)); add(T('Ayrıl', 'Leave'), null);
    const why = [!rs.ok && rs.reason, !rf.ok && rf.reason].filter(Boolean); const text = { tr: `${lit ? 'Ateş yanıyor, çevresinde yer var.' : 'Alev sönmüş; külün altında köz olabilir.'}${why.length ? '\n' + why.map((w) => w.tr).join('\n') : ''}`, en: `${lit ? 'The fire is burning and there is room beside it.' : 'The flames are out; embers may still live under the ash.'}${why.length ? '\n' + why.map((w) => w.en).join('\n') : ''}` };
    if (G.ctx.env.night > 0.7 && G.ctx.env.cloud < 0.5) learn('night_sky'); await choose(T('Ortak ocak', 'Communal hearth'), text, opts);
  }
  async function choose(name, text, opts) { const i = await G.ui.dialog({ name, text, choices: opts.map((o) => o[0]) }); if (i >= 0 && opts[i]?.[1]) await opts[i][1](); }
  async function share(food) { const opts = food.slice(0, 5).map((id) => [T(`${ITEMS[id].tr} (${G.game.state.inv[id]})`, `${ITEMS[id].en} (${G.game.state.inv[id]})`), () => { const r = G.game.share(id, 1); if (r?.ok === false) say(r.reason, 'warn'); else say(T('Yemeğini paylaştın. Aidiyetin güçlendi.', 'You shared your food. You belong here a little more.'), 'bond'); }]); opts.push([T('Vazgeç', 'Never mind'), null]); await choose(T('Yemeğini paylaş', 'Share your food'), T('Hangisini vereceksin?', 'What will you give?'), opts); }
  async function trough() { const st = G.game.state, opts = []; learn('trough'); if (st.sips > 0) opts.push([T('Tulumdaki suyu tekneye boşalt', 'Empty your waterskin into the trough'), () => busy('pour', 'pour', 1.6, () => { const r = G.game.share('water', st.sips); r?.ok === false ? say(r.reason, 'warn') : say(T('Topluluğun suyu tazelendi.', 'The community has fresh water.'), 'bond'); })]); opts.push([T('Tahılı mayalanmaya bırak', 'Set grain to ferment'), () => G.ui.open('craft', { station: 'trough' })], [T('Ayrıl', 'Leave'), null]); await choose(T('Taş tekne', 'Stone trough'), T('Kocaman bir kireç taşı tekne. İçinde su ve tahıl kokusu var.', 'A huge limestone trough that smells of water and grain.'), opts); }
  async function home() {
    const st = G.game.state, h = st.hour, opts = [], toDawn = ((5.5 - h + 24) % 24) || 24; const night = h >= 18.5 || h < 5;
    if (night) opts.push([T('Şafağa kadar uyu', 'Sleep until dawn'), () => sleep(toDawn)]); opts.push([T('Biraz uzan (2 saat)', 'Lie down for a while (2 hours)'), () => rest(2)]);
    if (!away() && !st.home.lit) opts.push([T('Ev ocağını yak', 'Light the house hearth'), () => busy('kindle', 'gather', 2.2, () => { const r = G.game.kindle('home'); if (r?.ok === false) say(r.reason, 'warn'); })]); if (!away() && st.inv.wood) opts.push([T(`Ocağa odun at (${st.inv.wood})`, `Add wood (${st.inv.wood})`), () => { const r = G.game.addFuel('home'); if (r?.ok === false) say(r.reason, 'warn'); G.audio.play('branch', at()); }]);
    opts.push([T('Ayrıl', 'Leave'), null]); learn('houses'); await choose(away() ? T('Konuk evi', 'Guest house') : T('Evin', 'Your house'), away() ? T('Sana bir köşe ayırmışlar. Post temiz, su tulumu dolu.', 'They have kept a corner for you. The hide is clean and the waterskin full.') : night ? T('Dışarıda gece. Postlar serili, ocak hazır.', 'Night outside. The hides are spread and the hearth is ready.') : T('Taş duvarların arası serin ve sessiz.', 'It is cool and quiet between the stone walls.'), opts);
  }
  async function sleep(hours) { G.player.setBusy('sleep'); await G.ui.fade(1, 1.1); const r = G.game.sleep(hours); G.ctx.env._jump = true; G.saveNow(true); if (r?.dream) say(r.dream, 'dream'); await wait(600); G.player.setBusy(null); await G.ui.fade(0, 1.6); }
  async function rest(hours) { G.player.setBusy('sit'); await G.ui.fade(0.85, 0.8); G.game.rest(hours); G.ctx.env._jump = true; await wait(350); await G.ui.fade(0, 0.9); G.player.setBusy(null); }
  async function quarry(s) {
    const p = G.game.state.pillar; learn('quarry_t'); if (p.stage >= 5) return say(T('Dikilitaş artık yerinde duruyor.', 'The pillar already stands in its place.')); if (p.stage === 4) return say(T('Taş kızakta bekliyor. Dikme töreni için büyük yapıya git.', 'The stone waits on its sledge. Go to the great building to raise it.'));
    const need = G.game.pillarNeeds(); if (need && need.ok === false) { const r = need.reason || need.needs?.[0]?.reason; if (r) return say(r, 'warn'); }
    if (p.stage === 2 && p.progress === 0 && !p.motif || p.stage === 3 && !p.motif) { const m = await G.ui.pickMotif(); if (!m) return; if (m === 'own') { const d = G.game.state.design || await editDesign(); if (!d) return; G.game.setDesign(d); G.arch.playerPillar.setDesign?.(d); G.arch.playerPillar.setMotif('own'); } else { G.game.setMotif(m); G.arch.playerPillar.setMotif(m); } if (p.stage === 2) return quarry(s); }
    if (p.stage === 3 && p.progress >= 1 || need?.haul) return G.rites.haul();
    G.player.setBusy('carve', s); const q = await G.ui.minigame('carve', { motif: G.game.state.pillar.motif, design: G.game.state.design, skill: tier('carve'), stage: p.stage, onStrike: () => G.audio.play('carve', at()) }); G.player.setBusy(null); const r = G.game.pillarWork(q); if (r?.ok === false) return say(r.reason, 'warn'); const n = G.game.state.pillar; G.arch.playerPillar.setStage(n.stage, n.progress); say(T(`Taş biçim alıyor: %${Math.round(n.progress * 100)}`, `The stone takes shape: ${Math.round(n.progress * 100)}%`), 'work'); G.saveNow();
  }
  const pick = (a) => a?.[Math.floor(Math.random() * a.length)], heard = {};
  /** something this person would say right now: greeting by closeness, their own story, the hour, the weather, advice */
  function chat(id, greet = false) {
    const v = G.people.villagers.find((v) => v.id === id), P = VILLAGERS[id] || {}, role = NPC_LINES[v.role] || {}, e = G.ctx.env, tier = G.game.relation?.(id).tier ?? 0, H = heard[id] ||= new Set(), gen = G.game.state.year?.gen || 1, about = gen < 2 ? P.about || [] : (LATER_ABOUT[id] || P.about || []).filter((a) => LATER_ABOUT[id] || !namesChild(a.text.tr)), fresh = (a) => { const b = (a || []).filter((l) => l && !H.has(l.tr)); const l = pick(b.length ? b : a || []); if (l) H.add(l.tr); return l; };
    if (greet && P.greet?.[tier] && !(away() && /^v/.test(id))) return fresh(P.greet[tier]) || T('...', '...');
    const foreign = !/^v/.test(id), guest = foreign && !away() && (G.game.state.network?.visitors || []).find((x) => x.npc === id); // people of another place: at their own hearth, or guests in ours
    if (foreign) { const V = guest && VISITOR_TEXT?.[guest.site]; if (V && !H.has(V.come.tr)) { H.add(V.come.tr); return V.come; } const o = (P.about || []).find((a) => a.tier <= tier && !H.has(a.text.tr)); if (o && Math.random() < 0.55) { H.add(o.text.tr); return o.text; } return fresh([...(V?.lines || []), ...(P.hour?.[G.game.state.phase] || []), ...(P.season?.[e.season] || []), ...(guest ? [] : P.site || [])]) || (P.greet?.[tier] && fresh(P.greet[tier])) || T('...', '...'); }
    if (away()) { const A = AWAY_TEXT?.[v.role]; return fresh([A?.[G.site], ...(NPC_LINES.weather?.[e.rain > 0.3 ? 'rain' : e.snowfall > 0.3 ? 'snow' : e.temp > 34 ? 'heat' : ''] || [])].filter(Boolean)) || T('...', '...'); }
    const hl = G.game.state.house?.stage >= 4 && ROLE_HOUSE?.[v.role]; if (hl && !H.has(hl.tr)) { H.add(hl.tr); return hl; }
    const own = about.find((a) => a.tier <= tier && !H.has(a.text.tr)); if (own && Math.random() < 0.6) { H.add(own.text.tr); return own.text; }
    const w = e.storm > 0.4 ? 'storm' : e.snowfall > 0.3 ? 'snow' : e.rain > 0.3 ? 'rain' : e.temp > 34 ? 'heat' : null, r = Math.random();
    return (w && r < 0.3 && fresh(NPC_LINES.weather?.[w])) || (r < 0.45 && fresh(NPC_LINES.season?.[e.season])) || (r < 0.65 && fresh([...(role.advice || []), ...(NPC_LINES.advice || [])])) || fresh(role[G.game.state.phase]) || fresh(role.morning) || T('...', '...');
  }
  /** first steps in another settlement, or back at home */
  async function arrived(to, info) { const P = PLACE_TEXT?.[to]; learn(to === 'home' ? 'journeys' : { karahantepe: 'ties', sayburc: 'shells', cakmaktepe: 'obsidian_road' }[to]); if (to !== 'cakmaktepe') learn({ karahantepe: 'bedrock_room', sayburc: 'sayburc' }[to]); /* until v0.5 both were told at home, beside copies of these rooms */ if (to === 'cakmaktepe' || to === 'sayburc' || to === 'karahantepe') G.people.welcome?.(); await wait(5200); const l = to === 'home' ? P?.back : info?.first ? P?.welcome : pick(P?.arrive); if (l) say(l, 'bond'); const n = G.game.siteRite && { karahantepe: 'procession', sayburc: 'relief', cakmaktepe: 'burial' }[to]; if (n === 'burial' && G.game.siteRite('burial')?.done) G.arch.siteApi?.burial?.(1); }
  async function talk(id) {
    const v = G.people.villagers.find((v) => v.id === id); if (!v) return; v.faceTo?.(G.player.pos.x, G.player.pos.z, 12); G.player.face(v.pos.x, v.pos.z); G.player.setBusy('talk'); const res = G.game.talk(id); G.people.react?.(id, 'greet');
    if (res?.bond > 0 && v.role === 'hunter') learn('network'); if (v.role === 'storyteller') learn('settled_hunters'); if (v.role === 'carver') learn('obsidian');
    G.talkingTo = id; const keep = () => { if (G.talkingTo !== id) return; v.faceTo?.(G.player.pos.x, G.player.pos.z, 12); G.timers.push({ t: 9, r: keep }); }; keep();
    const oldYaw = G.cam.yaw; if (!G.cam.fp) G.cam.cine = twoShot(v); G.cam.init = true;
    try { await G.ui.villager({ npc: id, line: chat(id, true) }); } finally { G.talkingTo = null; G.player.setBusy(null); if (!G.rites.active) { G.cam.cine = null; G.cam.yaw = oldYaw; G.cam.init = true; } }
  }
  const tier = (id) => skillTier(G.game.state.skills?.[id] ?? 0);
  /** the player's own drawing; kept as the design for the pillar and the house slab */
  async function editDesign() { const d = await G.ui.reliefEditor({ design: G.game.state.design }); if (d) { G.game.setDesign(d, { pillar: false }); if (G.game.state.pillar.motif === 'own') G.arch.playerPillar.setDesign?.(d); syncHouse(); G.saveNow(); } return d; }
  const syncHouse = () => G.syncHouse?.();
  /** one building session: hands on stone, poles or reeds, then the rules decide what stands */
  async function houseWork() {
    const n = G.game.houseNeeds(); if (n && n.ok === false) { say(n.reason, 'warn'); return n; } const h = G.game.state.house, S = HOUSE_STAGES[h.stage], P = PLOTS.find((p) => p.id === h.plot); if (P) { const d = Math.hypot(G.player.pos.x - P.x, G.player.pos.z - P.z); if (d > 7) { say(T('Önce evinin yerine git.', 'Go to your building site first.'), 'warn'); return { ok: false }; } G.player.face(P.x, P.z); }
    G.player.setBusy({ pit: 'strike', wall: 'stack', frame: 'lash', roof: 'thatch' }[S.id] || 'gather'); const q = S.id === 'pit' ? await G.ui.minigame('carve', { title: T('Çukuru kaz', 'Dig the pit'), motif: null, stage: 1, skill: tier('build'), onStrike: () => G.audio.play('carve', at()) }) : await G.ui.minigame('build', { stage: S.id, skill: tier('build') }); G.player.setBusy(null);
    const r = G.game.houseWork(q); syncHouse(); if (r?.ok) { G.audio.play(S.id === 'roof' ? 'rustle' : S.id === 'frame' ? 'branch' : 'stone', at()); const t = HOUSE_TEXT?.[S.id]?.line; if (r.finished) { const w = pick(HOUSE_TEXT?.done); if (w) say(w, 'bond'); } else if (r.stageDone && HOUSE_TEXT?.[HOUSE_STAGES[r.stage]?.id]) say(HOUSE_TEXT[HOUSE_STAGES[r.stage].id].line, 'work'); G.saveNow(); } else say(r?.reason, 'warn'); return r;
  }
  /** set a snare a step ahead; good cover is grass, bush and water nearby, away from trodden ground */
  function setSnare() {
    const x = G.player.pos.x + G.player.fx * 0.9, z = G.player.pos.z + G.player.fz * 0.9; if (G.ctx.waterAt(x, z) != null) { say(T('Tuzak suya kurulmaz.', 'A snare cannot stand in water.'), 'warn'); return { ok: false }; }
    const m = groundMask(x, z), cover = Math.max(0, Math.min(1, 0.72 * (1 - m.village) * (1 - 0.7 * m.rock) * (1 - 0.6 * m.shore) + 0.25 * m.fertile + 0.2 * (G.flora.shadeAt?.(x, z) || 0))), r = G.game.snareSet(x, z, cover); if (r?.ok) { G.player.setBusy('gather'); G.audio.play('rustle', at()); wait(900).then(() => G.player.setBusy(null)); learn('snares'); say(SNARE_TEXT?.set || T('Tuzak kuruldu. Sabah bak.', 'The snare is set. Look in the morning.'), 'hunt'); G.fauna.setSnares?.(G.game.state.snares); G.saveNow(); } else say(r?.reason, 'warn'); return r;
  }
  /** both people from the side, high enough in the picture to stay above the panel; the freer side wins */
  function twoShot(v) {
    const p = G.player.pos, x = (p.x + v.pos.x) / 2, z = (p.z + v.pos.z) / 2, a0 = Math.atan2(v.pos.z - p.z, v.pos.x - p.x), y = G.ctx.heightAt(x, z), child = v.role === 'child'; let best = null;
    for (const s of [1, -1]) for (const t of [0, 0.35, -0.35]) { const a = a0 + s * (Math.PI / 2 + t); let hit = 0; for (let k = 1; k <= 8; k++) { const r = 4 * k / 8, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (G.camBlock?.(qx, y + 1.5, qz) || G.ctx.heightAt(qx, qz) > y + 1.3) hit++; for (const w of G.people.villagers) if (w !== v && Math.hypot(w.pos.x - qx, w.pos.z - qz) < 0.6) hit += 0.5; } hit += Math.abs(t); if (!best || hit < best.hit) best = { hit, a }; }
    return { x, z, a: best.a, r: 4, h: 1.75, look: child ? 0.2 : 0.42, speed: 0.012, fov: 46 };
  }
  async function teach(id, lesson) {
    const v = G.people.villagers.find((v) => v.id === id), L0 = LESSONS[lesson], can = G.game.lessonsFor(id).find((l) => l.id === lesson); if (can && !can.ok) { say(can.reason, 'warn'); return { ok: false, reason: can.reason }; }
    const f = G.player; G.people.lesson?.(id, f.pos.x + f.fx * 1.1, f.pos.z + f.fz * 1.1); f.setBusy('sit'); const t = LESSON_TEXT?.[lesson]; const score = await G.ui.minigame(L0.mini, { title: T(L0.tr, L0.en), intro: t?.intro, child: id, level: can?.level || 0 }); f.setBusy('talk'); G.people.lesson?.(id, null);
    const r = G.game.teach(id, lesson, score); if (r?.ok) { G.people.react?.(id, r.up ? 'laugh' : 'nod'); learn('children'); G.people.follow?.(id, true); G.follower = { npc: id, day: G.game.state.day, until: G.game.state.hour + 1.5 }; G.saveNow(); return { ...r, line: r.up ? t?.up : pick(t?.done) }; } say(r?.reason, 'warn'); return r;
  }
  const wait = (ms) => new Promise((r) => { G.timers.push({ t: ms / 1000, r }); });
  async function busy(sound, anim, sec, fn) { G.player.setBusy(anim); G.audio.play(sound, at()); await wait(sec * 1000); G.player.setBusy(null); fn?.(); }
  return {
    filter: (s) => { if (G.rites.active === 'drive') return false; const k = RAW[s.kind]; return !!k && (!k.when || k.when(s)); },
    describe: (s) => { const k = RAW[s.kind]; return { label: k.label(s), sub: k.sub?.(s) || null, hold: typeof k.hold === 'function' ? k.hold(s) : k.hold, anim: k.anim, sound: k.sound?.(s), every: k.every || 0.7 }; },
    chat, teach, arrived, houseWork, setSnare, editDesign, run: async (s) => { G.acting = true; try { await RAW[s.kind].act(s); } catch (e) { console.error(e); G.player.setBusy(null); } finally { G.acting = false; } }, learn, say, wait, gotText, done, sleep,
  };
}
