# Modül kılavuzu / Module guide

Kaynak kodu okuyacaklar için: modüllerin görevleri, aralarındaki arayüzler ve oyun kurallarının kısa tarifi. Metin kodla aynı dilde, İngilizcedir. Bölümler sürüm sırasıyla ilerler, sonraki sürümler öncekilere ekleme yapar.

For people who read the source: what each module does, how the modules talk to each other, and the game rules in short. Later versions add to earlier ones. The code is the final word where this page and the code differ.

## Principles

- Natural, grounded look: dry limestone light of the Urfa plateau, ochres, bone whites, sage greens, deep blue nights. Geometry, shaders, textures and sounds are made in code; there are no image, model or audio files.
- No music, melody or drums. Only sounds of nature and of bodies, stone, wood and fire.
- About 9500 BCE: no clay pots, metal, wheel, writing, money, domestic animals, crops in rows, kings or priest class. Nobody in the game speaks of archaeology, only the knowledge cards do.
- Every visible text is a `{tr, en}` pair; Turkish is the default language.
- Materials output linear HDR. Tone mapping and sRGB conversion happen only in `src/fx/post.js`.
- Fog stays on. Custom shaders use `shaderMaterial()` from `src/core/shared.js` and write `vFogWorld`. A material with its own `onBeforeCompile` calls `attachShared(shader)` first and gets a `customProgramCacheKey` when variants share source. For shared uniforms or noise in a vertex shader prepend `SHARED_UNIFORMS_GLSL` / `NOISE_GLSL` from `src/shaders/common.glsl.js`.
- Budget at quality 'high': under 450 draw calls and 1.8 M triangles per frame. Instancing, merged geometry, culling and detail by distance; `ctx.quality` is 'low', 'medium' or 'high'.
- No allocations per frame in `update`, no timers for game logic. Animation time is `ctx.env.time` or summed `dt`. Placement is deterministic: `mulberry32(ctx.seed + k)`.
- Rules in `src/game` are pure JavaScript without three.js or DOM and are tested in node.
- Only code under an open licence goes in, never code whose licence forbids commercial use. Adapted code carries author, URL and licence in a comment, an entry in `docs/credits/<module>.json` and a line in `THIRD_PARTY_NOTICES.md`; `tests/licences.test.mjs` checks this. The star table is CC BY-SA 4.0, see README.

## Shared pieces

- `src/world/layout.js` - all positions. `src/world/height.js` - `heightAt(x,z)` (exact mesh height), `normalAt`, `slopeAt`, `waterAt`, `STREAM` samples, `groundMask`, `AXIS/GRID_N/HEIGHTS` (non-uniform terrain grid).
- `src/core/ctx.js` - `ctx` {scene, camera, renderer, quality, lang, seed, U, env, colliders, interact, events, emit/on, playerPos, heightAt, normalAt, waterAt}. `ctx.env` fields: season, day, hour(0-24), dt, time, rise, set, sunDir, moonDir, night 0-1, golden 0-1, cloud, rain, snowfall, mist, storm 0-1, snow (ground cover 0-1), wet, dry, temp C, wind Vector2 (m/s). Modules read env, never write it.
- `src/core/shared.js` - `U` shared uniforms (uTime, uSunDir, uSunColor, uAmbient, uSky*, uFog*, uWind, uSnow, uWet, uDry, uNight, uPlayerPos, uHeightTex, uMaskTex...), `shaderMaterial`, `attachShared`, `installFog`.
- `src/shaders/common.glsl.js` - `skyColor(dir)`, `gtHeight(xz)`, `gtUv`, noise functions.
- `src/core/interact.js` - `ctx.interact.add({id, kind, x, z, y, r, data})`, `remove(id)`, `move(id,x,z)`, spot fields `enabled`, `pri`.
- `ctx.colliders.push(...)`: `{type:'circle',x,z,r}` | `{type:'ring',x,z,r0,r1,gap,gapHalf}` (gap = angle atan2(dz,dx), gapHalf in metres) | `{type:'box',x,z,hx,hz,rot}`; set `.off=true` to disable.
- `src/data/items.js`, `recipes.js`, `seasons.js`: ids shared by all modules.
Axes: +X east, +Z south, +Y up, metres. Characters/animals are ~real size, face +Z at rotation.y = 0, origin at the feet.

## Module APIs

Every `create*` may be async and returns an object with `update(dt, ctx)` (called every frame unless noted).

1. **terrain** `src/world/terrain.js` -> `createTerrain(ctx)`: `{update}`. Chunked ground mesh from HEIGHTS, surface shader.
2. **water** `src/world/water.js` -> `createWater(ctx)`: `{update, setLevel(k)}`; k = 1 normal, 0.45 drought (summer). Registers `interact` kind `'water'` spots along the stream (every ~7 m both banks), the lake shore and the spring.
3. **sky** `src/sky/sky.js` -> `createSky(ctx)`: `{update, sun}`. Owns DirectionalLight (sun by day, moon by night, shadows around `ctx.playerPos`), HemisphereLight, dome, stars, Milky Way, moon, clouds. Writes `U.uSunColor, uAmbient, uSkyZenith, uSkyHorizon, uSkyGround`.
4. **atmosphere + post** `src/fx/atmosphere.js` -> `setupAtmosphere(ctx)` (called BEFORE any material exists; installs the fog GLSL with `installFog`): `{update}` writes `U.uFog*`; `createPrecipitation(ctx)`: `{update}` rain, snow, dust, ground mist cards, `src/fx/post.js` -> `createPost(ctx)`: `{render(dt), setSize(w,h), set({hurt,cold,heat,sleep,vision,aim})}` (0-1 values).
5. **flora** `src/flora/flora.js` -> `createFlora(ctx)`: `{update, harvest(nodeId) -> {plant, item}|null, regrow(), setAbundance(plants)}`. Grass, wild cereals, trees, shrubs, reeds, flowers. Registers `interact` kind `'forage'`, data `{plant, item, node}` with plant in einkorn|barley|lentil|almond|pistachio|hawthorn|herbs|fiber|wood|stick|acorn. Pushes tree trunk colliders.
6. **arch** `src/arch/arch.js` -> `createArch(ctx)`: `{update, pillars:[{i,x,z,y,motif,setGlow(0..1)}] (ring sockets in order, without the empty one, + the two central ones flagged central:true), playerPillar:{setStage(stage 0-5, progress 0-1), setMotif(id)}, firePlaces:[{id,x,y,z,size,kind:'hearth'|'house'|'enclosure'|'brazier'}], houses:[{id,x,z,y,r,inside(x,z)->bool}], shelterAt(x,z)->0..1, shadeAt(x,z)->0..1}`. Registers interact kinds: `'pillar'` data{i,motif}, `'ritual'` data{id}, `'home'` (player sleeps), `'house'`, `'quarry'`, `'knowledge'` data{card}. Pushes building/pillar colliders.
7. **people** `src/people/people.js` -> `createPeople(ctx)`: `{player, villagers, update, setGathering(mode, center|null)}` with mode 'dance'|'sit'|'raise'|'haul'|'story'|null. Humanoid API: `{root, setAnim(name,{speed}), play(name, seconds) -> plays once over the base anim, setHeld(object3D|null), setWear({cloak,sandals,sunhat,necklace,ochre}), aimPitch, sockets:{handR,handL,back,head}, visible}`. Anim names: idle walk run sneak gather drink grind knap scrape carve carry sit sleep eat aim shoot throw thrust dance raise talk hurt die warm pour haul strike. Villagers `{id,name:{tr,en},role,human,pos,busy}` follow the daily schedule and register `interact` kind `'npc'` data{id}.
8. **fauna** `src/fauna/fauna.js` -> `createFauna(ctx)`: `{update, animals, setAbundance(k), noise(x,z,radius), segmentHit(ax,ay,az,bx,by,bz) -> {animal, x,y,z, vital:boolean}|null, damage(animal, amount, fromX, fromZ) -> {dead}, removeCarcass(id)}`. Reads `ctx.playerState = {moving:'idle'|'walk'|'run'|'sneak', crouch, threat}`. Emits `'fauna:died' {id,species,x,z}`, `'fauna:attack' {species, damage, x, z}`, `'fauna:call' {species,x,z}`, `'fauna:flee'`. A dead animal becomes a carcass and registers `interact` kind `'carcass'` data{id,species}.
9. **props** `src/props/fire.js` -> `createFires(ctx)`: `{update, add({id,x,y,z,size,kind}) -> fire {setLit(b), setFuel(0..1), lit}, get(id), nearestHeat(x,z) -> 0..1}` (shares max 4 PointLights between the nearest lit fires, flames, embers, smoke); `src/props/items.js` -> `itemMesh(id)` (hand-held/pickup mesh for every id in ITEMS; grip at origin, long axis +Y, blade/tip up), `createTorchFlame(ctx)`: Object3D with `update`; `src/props/dressing.js` -> `createDressing(ctx)`: `{update}` movable things around STATIONS/HOUSES/HEARTH and rock outcrops at FLINT/BASALT/OCHRE; registers `interact` kinds `'station'` data{station}, `'storage'`, `'mine'` data{item, node} with `mine(nodeId)->{item}|null`, `regrow()`.
10. **audio** `src/audio/audio.js` -> `createAudio(ctx)`: `{start(), update(dt), play(name,{x,z,gain,pitch}), setVolume(0..1), setMuted(b)}`. WebAudio synthesis only.
11. **game** `src/game/index.js` -> `createGame({season, seed, save})` pure JS, no three, no DOM. See below.
12. **ui** `src/ui/ui.js` -> `createUI({root, lang, onStart, onResume, onSettings, getCtx})`. See below.
13. **content** `src/data/content.js` -> `KNOWLEDGE`, `STORIES`, `NPC_LINES`, `VILLAGERS`, `TASK_TEXT`, `RITUAL_TEXT`, `TIPS`, `PHASE_TEXT`, `SOURCES`.

## Game design

- Time: 1 game hour = 45 s real (configurable `HOUR_SECONDS`); start day 1 at 05:30. Sleeping skips time.
- Day phases (after the article): dawn 05-07 (rekindle the ember, fetch water, grind), morning 07-11 (hunt or gather), noon 11-15 (rest in shade, craft), afternoon 15-18 (shared work: quarry and pillar; butchering), evening 18-22 (fire, shared meal, story/ceremony), night 22-05 (sleep). Each phase offers 1-2 optional tasks that give bond.
- Vitals 0-100: health, hunger (100 = full), water, energy, breath (sprint), warmth (50 = comfortable, 0 freezing, 100 overheated), bond (belonging, "aidiyet").
- Levels = seasons (see seasons.js). Abundant spring < autumn < drought summer < harsh winter.
- Arc: the community carves and raises a new T-pillar. stage 0 none, 1 quarry (sökme), 2 shape (biçimlendirme), 3 relief (kabartma, player picks a motif: fox|snake|crane|boar|aurochs|vulture|scorpion|leopard), 4 haul (taşıma), 5 raised (dikme). Stages 1-3 are done by afternoon work sessions at the quarry (mini-game 'carve'), 4 and 5 need the community: bond thresholds and shared food. Raising ceremony + feast = "won", then free play continues.
- Rituals: `story` (communal hearth, 19-23, sit and listen; mini 'story'), `ancestors` (great enclosure, dusk 17-21; ochre 1 + a food offering; touch the glowing pillars in the order shown; mini 'sequence' played in the 3D world), `pour` (bedrock pillar room after Karahantepe, dawn or dusk; pour water along the channel, breath-holding; mini 'pour'), `feast` (hearth or enclosure, 18-23; 4 food portions + optional brew; circle dance; mini 'rhythm' shown visually, footfalls only), `raising` (once, stage 4 complete). Each can be done once a day (raising once). Reward: bond, health/energy, a knowledge card.
- Honest archaeology: knowledge cards carry an evidence tag: `strong` | `debated` | `reconstruction`.

## Game API (`src/game/index.js`)

`createGame({season='spring', seed=1, save=null, hourSeconds=45})` ->
```
game.state = { season, day, hour, phase, vitals:{health,hunger,water,energy,breath,warmth,bond},
  inv:{id:qty}, dur:{id:remaining}, sips:0, skinCap:5, load:kg, cap:kg, hand:null|'bow'|'spear'|'torch', wear:{cloak,sandals,sunhat,necklace,ochre},
  hearth:{fuel 0..1, lit}, home:{fuel,lit}, storage:{id:qty}, pillar:{stage,progress,motif}, rituals:{id:{lastDay,best,count}},
  tasks:[{id,phase,done,n,goal}], known:[cardId], stats:{...}, over:null|{cause}, won:false, weather:{...} }
game.tick(dtSec, act)   act = {moving:'idle'|'walk'|'run'|'sneak', working:bool, heat:0..1 (fire nearby), shelter:0..1, shade:0..1, inWater:0..1}
game.env()  -> {season, day, hour, cloud, rain, snowfall, mist, storm, snow, wet, dry, temp, windX, windZ, abundance:{plants, game}}
game.on(type, fn) / events: 'toast'{tr,en,kind} 'phase'{phase} 'day'{day} 'task'{id} 'card'{id} 'item'{id,qty} 'over'{cause} 'won'{} 'warn'{vital}
game.gather(item, plant) -> {ok, got:{id:qty}, reason:{tr,en}}   game.mine(item)   game.butcher(species) -> {ok, got}  (needs blade)
game.drink() game.fillSkin() game.eat(id) game.equip(id) game.wearToggle(id) game.drop(id, n) game.store(id,n) game.take(id,n)
game.recipesAt(station) -> [{recipe, ok, missing:[{id,need,have}|{tool}|{water}]}]   game.craft(recipeId, quality 0..1) -> {ok, got, reason}
game.addFuel(where 'hearth'|'home') game.kindle(where) game.sleep(hours) -> {hours, dream?}  game.rest(hours)
game.shoot() -> {ok, damage} (consumes arrow)  game.recoverArrow()  game.spearHit() -> {damage}  game.hurt(amount, cause)
game.pillarWork(quality) -> {ok, stage, progress, reason}   game.setMotif(id)   game.pillarNeeds() -> {ok, needs:[...]}
game.ritualStatus(id) -> {ok, reason:{tr,en}, needs}   game.ritualFinish(id, score 0..1, extra) -> {rewards}
game.share(id, n) (give food to the community)  game.talk(npcId) -> {bond}  game.learn(cardId)
game.serialize() -> plain JSON; createGame({save}) restores it.
```

## UI API (`src/ui/ui.js`)

```
ui.showTitle({canContinue})  -> user picks season -> onStart({season, lang, quality, continueSave})
ui.startHud(game)  ui.update(dt)  ui.toast({tr,en,kind})  ui.setPrompt(null | {key:'E', label:{tr,en}, sub:{tr,en}, progress:0..1|null})
ui.open('inventory'|'craft'|'journal'|'map'|'help'|'pause'|'storage', opts)  ui.close()  ui.blocking -> bool
ui.dialog({name, text, choices:[{tr,en}]}) -> Promise<index>
ui.minigame('knap'|'carve'|'grind'|'rhythm'|'pour'|'story', opts) -> Promise<score 0..1>
ui.card(cardId)   ui.phaseBanner(phase, day)   ui.fade(to 0..1, seconds) -> Promise   ui.crosshair(on, charge 0..1)   ui.sequence({order, step, state}) (ancestor rite HUD)
ui.showEnd({won, cause, stats}) -> Promise<'again'|'continue'|'title'>   ui.setLang(l)   ui.loading(progress 0..1, text)
ui.actions = { craft(id,q), eat(id), equip(id), wear(id), drop(id), store, take, sleep, setMotif, resume, title, setVolume, setQuality } // set by main.js
```

## v0.2 Topluluk / Community

`src/data/community.js` holds the ids and numbers: VALUE, TIERS, tierOf, ROLE_TRADE, REQUESTS, JOBS, LESSONS. People give, receive and remember; there is no price and no market, the other person is willing or not.

### Rules
```
state.community = { rel:{v1..v12: 0-100}, met:{id:day}, requests:[{id, npc, item, n, day, until, state:'open'|'done'|'expired'}], helpers:[{npc, job, from:{day,hour}, until:{day,hour}}], lessons:{v11:{tracks,plants,stone}, v12:{...}} (0-3), stock:{npc:{item:n}}, taught:{npc:day}, visits:{npc:n} }
game.relation(npc) -> {value, tier, next}            // tier index into TIERS, next = progress 0..1 to the next tier
game.barterView(npc) -> {stock:[{id,n}], likes:[ids], closed:null|{tr,en}}      // closed: asleep, storm, animals about...
game.barterMood(npc, give:{id:n}, get:{id:n}) -> {ok, mood:'empty'|'refuse'|'little'|'fair'|'generous'}
game.barter(npc, give, get) -> {ok, reason, rel}      // weight checked; generous exchanges raise the relation; gift = get empty
game.requestOf(npc) -> request|null   game.requests() -> open ones   game.fulfil(requestId) -> {ok, reason, reward:{items, rel, bond}}
game.jobsFor(npc) -> [{id, ok, reason, hours, good:boolean}]   game.assignJob(npc, jobId) -> {ok, reason, until}   game.helperSlots() -> {used, max}
game.lessonsFor(child) -> [{id, level, ok, reason}]   game.teach(child, lessonId, score) -> {ok, reason, level, up:boolean}     // one lesson per child per day
game.perks() -> {herdMarks:boolean, helpers:n, ...}
events: 'job' {npc, job, phase:'start'|'done', got}   'request' {id, npc, state}   'relation' {npc, tier, up}   'lesson' {npc, lesson, level}
```
talk(npc) keeps working and also raises the relation a little; new villagers' first talk is a meeting. v0.1 saves load (fill missing `community`).

### UI
```
ui.villager({npc, line}) -> Promise<void>     // one conversation panel, replaces the v0.1 talk dialog: greeting line, tier mark, choices Sohbet / Değiş tokuş / İsteği / İş rica et / Öğret (children) / Ayrıl; resolves on close
ui.open('community')                           // new tab: 12 people, tier, open requests, helpers at work, children's lessons
ui.minigame('tracks'|'plants', opts) -> score
ui.actions additions set by main: chat(npc)->{tr,en}, barter(npc, give, get)->result, fulfil(id)->result, assignJob(npc, job)->result, teach(npc, lesson)->Promise<result> (main runs the mini-game and the rule)
```

### People
```
people.setJob(npcId, jobId|null)   // walk there, work, carry the result back (wood bundle, waterskin, basket, sheaf, hide), null = back to the schedule
people.follow(npcId, on)           // a child tags along behind the player for a while; never blocks doorways or the player
people.react(npcId, 'greet'|'give'|'take'|'thank'|'refuse'|'laugh'|'nod')
villagers greet (short wave/nod, head turn) when the player passes within 3.5 m and relation tier >= 1: main sets villager.tier
```

### Texts
`VILLAGERS[id]` gains `greet:[[2 lines] x5 tiers]`, `about:[{tier, text}, {tier, text}]` (two personal pieces unlocked at tier 2 and 3), `barter:{open, little, fair, generous, refuse}` (one line each), `job:{accept, refuse, done}`, `ask:{<item>: text}` for every item of that role in REQUESTS, `thanks:[2]`. New: `LESSON_TEXT[lesson] = {intro, done:[2], up}`, `COMMUNITY_TIPS` (6), `TASK_TEXT` for new task ids, KNOWLEDGE cards `exchange`, `children`, `sharing_work`.

## v0.3 Usta eller / Skilled hands

Shared data: `src/data/craftwork.js` (SKILLS, QUALITY, KNAP_FOR, HOUSE_STAGES, HOUSE_FURNITURE, SNARE, DRIVE), `src/arch/design.js` (drawDesign, cleanDesign), `PLOTS`, `KITE`, `kiteInfo` in `src/world/layout.js`.

### Rules
```
state.skills {knap,carve,hide,weave,build,hunt: 0-100}      state.quality {itemId: 0|1|2}  // quality of the piece in use / best stack; per-piece detail in priv
game.skill(id) -> {value, tier, next}      event 'skill' {id, tier}
craft(recipeId, quality 0..1) keeps its shape and adds `grade: 0|1|2` for QUALITY_ITEMS: grade from score and skill (a beginner reaches 'fine' only with a near-perfect score); shoot()/spearHit() damage and gather yields use it
state.design: null | design (cleanDesign format)     game.setDesign(design) -> {ok}    // chosen instead of a motif at pillar stage 3; pillar.motif = 'own'
state.house = null | {plot, shape, yaw, stage: 0..4 (index into HOUSE_STAGES, 4 = roofed), work: 0..1 of the stage, stored:{item:n}, furniture:[ids], comfort, since:day}
game.houseStart(plotId, shape) -> {ok, reason}   game.houseNeeds() -> {stage, need:{id:{need,have}}, work, ok, reason}   game.houseDeliver(id, n) -> {ok, given}   game.houseWork(quality) -> {ok, stage, work, reason, finished}   game.houseFurnish(id) -> {ok, reason}
   roofed = the player lives there: sleep comfort (better rest, warmth 'home' fire works there), extra store when 'store' is built; the old house stays usable.
state.snares [{id, x, z, day, cover 0..1, state:'set'|'caught'|'sprung', prey}]    game.snareSet(x, z, cover) -> {ok, id, reason}   game.snareTake(id) -> {ok, got, reason}   // resolved at dawn; 'hare' and 'partridge' yield small loot
game.driveStatus() -> {ok, reason}   game.driveStart() -> {ok, helpers:[npc ids]}   game.driveFinish({inside, total, player: 0..1}) -> {ok, got, share, reason}   // got goes to the store; relations of everybody involved rise
helper job 'build' adds a good session to the house when material is there
events: 'house' {stage, finished}, 'snare' {id, state}, 'drive' {inside}
```

### UI
`minigame('knap', {recipe, steps:[...from KNAP_FOR], skill 0..3})` becomes a multi-step piece of handwork -> score. `ui.reliefEditor({design}) -> Promise<design|null>`. `ui.open('build')` house panel (plot choice, shape, stage material have/need, deliver, work, furnish). Skills page inside the journal; grade marks on tools everywhere. `ui.drive(null | {inside, total, left, phase:'gather'|'drive'|'end'})` HUD. `ui.actions` additions set by main: houseStart, houseDeliver, houseWork (-> Promise, main runs animation + mini-game), houseFurnish, setSnare, editDesign.
`minigame('build', {stage, skill})`: fit stones into a dry-stone course (wall), lash poles (frame), lay reed bundles (roof); short and tactile.

### Buildings and props
`arch.playerHouse.sync(state.house, design)`: shows the building at its plot through every stage and shape, roof fade inside, furniture, colliders (created/removed cleanly), `firePlace` id 'own', interact spots: `'plot'` data{plot} at free plots (small marker stones, only until a house stands), `'build'` at the site, `'home'` data{own:true} when roofed. `arch.houses` gains the finished house (inside(), shelterAt). `arch.playerPillar.setDesign(design|null)`; motif id 'own' uses it. Kite walls (KITE) with interact spot `'drive'` at the gate, knowledge spot card 'kite'. `itemMesh('snare')`, `itemIcon('snare')`.

### Hunt
`fauna.startDrive({seconds}) -> {total}|null`, `fauna.driveState() -> {inside, total, over}`, `fauna.endDrive()`; events 'drive:done' {inside, total}. A gazelle herd is brought near the mouth, runs from the player and beaters, is guided by the walls, may break out sideways or past people; animals that pass the gate mill about inside the enclosure.
`fauna.setSnares(list)`: draws the set snare, a caught hare/partridge, a sprung one. `people.setGathering('beat', ...)`: beaters walk in a loose line with waving arms behind the herd (follow `fauna` herd position given each frame through `people.beat({x,z,dirX,dirZ})`), then 'archers' at the enclosure. Job place 'plot' (carry stones/poles, stack, thatch by stage).

### Texts
Cards: kite, knapping_steps, house_building, snares, skilled_hands. TASK_TEXT for new ids, SKILL_TEXT[skill]{intro, up:[3 tiers]}, HOUSE_TEXT[stageId]{title,line} + furniture lines, DRIVE_TEXT {title,intro,how,done:{none,few,many},evidence,note}, SNARE lines, NPC reactions to the new house (one line per role), tips.

## v0.4 Taş Tepeler ağı / The network of stone hills

Shared data: `src/world/sites.js` (layouts of the three places, `REGION`), `src/world/layout.js` (`SITE`, `ROAD`, `HILLS`, `setLayout`, `onLayout`), `src/data/network.js` (`TIE_TIERS`, `RESIDENTS`, `SITE_GOODS`, `SITE_RITES`, `JOURNEY`, `EVENTS`).

**One place at a time.** Travelling disposes the world, calls `setLayout(id)` (the exported layout objects are refilled in place) and builds everything again (3 s). `ctx.site` / `SITE.id` = 'home' | 'karahantepe' | 'sayburc' | 'cakmaktepe'. Layout values must be read when needed or recomputed inside `onLayout(() => ...)`. At a site the slots ENCLOSURE, KARAHAN, SAYBURC hold that place's three special buildings (comments in sites.js). House `home` is the guest house there. Stations work everywhere; storage pits, plots, quarry pillar, kite, snares, home villagers, helpers exist only at home.

### Rules
```
state.site {id:'home'|site, companion: npcId|null, since: day, meal: day|0, rites: {}}      state.network {ties:{site: 0-100}, visited:{site: n}, learned:['face','tale','patience'], visitors:[{npc, site, day, until, gift, said:bool}], news:[]}
state.journey null | {from, to, leg, legs, hours, companion, event: id|null, log:[]}         // null when not on the road
game.places() -> [{id, tie:{value,tier}, visited, hours}]            game.tie(site) -> {value, tier, next}      event 'tie' {site, tier}
game.journeyStatus(to, {companion}) -> {ok, reason, hours, arrival:{day,hour}, food:{need,have}, water:{need,have}, load:{ok}, companions:[npc ids that would come]}   // to='home' when away
game.journeyStart(to, {companion}) -> {ok, reason, journey}          game.journeyStep() -> {leg, legs, day, hour, vitals, got, event: null | {id, choices:[{id, ok, reason, sound}]}, arrived}   // walks one stretch: time, hunger, thirst, fatigue, weather pass through the normal clock
game.journeyChoose(choiceId, score) -> {ok, reason, got, lost, hours, hurt, outcome: 'good'|'bad'|'plain', tie, rel}         game.journeyArrive() -> {first, tie, welcome}   // sets state.site.id
```
On the road nobody dies: health and vitals stop at JOURNEY.minHealth. A journey sets out by day only; companions are home adults with tier >= companionTier who are not on a job (they are away from home meanwhile, `relation` grows). At home the community keeps living while the player is away: requests expire kindly, jobs finish, snares resolve, hearth and store are looked after (some store food is eaten). Weather goes on.
People: RESIDENTS get relation, chat, barter, gifts through the existing functions (`game.talk/barter/relation(id)` work with their ids; `community.rel` gains them; stock = role stock + SITE_GOODS; likes add up). Home-only sums (bond average, `everyoneCloser`, requests, helpers, lessons) keep counting home villagers only. Dealing with residents raises their site's tie. `game.fireState('hearth'|'home') -> {lit, fuel}` for the place where the player is (at a site the hosts keep the fires); sleep/rest/warmth/cooking use it. `game.hostMeal() -> {ok, got, reason}`: once an evening at a site from tier 'Konuk' (or on the first visit). Long stays: hosts stay friendly for 3 days, then ties grow no more.
`game.siteRite(id) -> {ok, reason, label:{tr,en}, done}`; `game.siteRiteDone(id, score) -> {ok, tie, bond, learned, got}`. learned effects: 'face' = more carve progress + stamp in the relief editor (`state.network.learned`), 'tale' = new story choice and more from the story rite at home, 'patience' = snares and drive hunt better.
Visitors: from tie tier 2 now and then somebody from there walks to the home village for a day (every visitGapDays or more), brings a gift; can be talked and bartered with like a resident; event 'visitor' {npc, phase:'come'|'go'}. On the raising of the pillar every tier 2+ place helps (score and bond bonus, `game.guests() -> [npc ids]`). `obsidian_blade` counts as a blade wherever a blade is needed (a little more meat/hide, breaks sooner); `shell_necklace` wears like the necklace. New tasks (ids `journey_first`, `journey_all`, `shell_necklace`, `obsidian_blade`, `guests`), stats, SAVE_VERSION 4. Balance: a prepared adult arrives tired but well; an unprepared one arrives in a poor state.

### UI
- `ui.open('road')`: departure panel. The three places as painted signs with way and hours, tie, what they long for; companion choice (portraits); food/water/load check; button calls `ui.actions.depart(to, companion)`. Away from home the same panel offers only the way home.
- `ui.journey(startResult) -> J` full-screen journey on a painted hide map of the region (REGION: km east/south; hills, plain, streams, the great river far west as signs): `open()`, `leg(step)` walks the line on (about 2.5 s, day/night tint, vitals small), `event(ev) -> Promise<{id, score}>` (text from JOURNEY_TEXT, choices with reasons when not possible; event 'bearing' runs the new mini-game), `result(q)`, `approach()`, `progress(0..1)` (world building, keep it calm: single blocking steps up to 1 s), `close()`. Works while the 3D world is gone. Reduced motion respected.
- mini-game `bearing`: find the way by the land. The companion/elder has described the horizon (hill shapes, sun side, a lone tree); turn the view along a painted horizon and pick the right gap; 3 short rounds, score 0..1; pointer, keys, touch.
- `ui.arrival(site, info)`: name of the place, one line. `ui.pickMotif`/relief editor: stamp 'face' once learned. Tie signs in the community panel (new tab part "Yerler / Places"), map + compass labels for the three buildings per site (names below), villager panel for residents (portraits from RESIDENTS/looks, their site, no requests/jobs/lessons), visitors' gift line. Drive/story HUD unchanged. Names: karahantepe ENCLOSURE "Büyük yapı", KARAHAN "Dikmeli oda", SAYBURC "Yüzlü dikilitaş"; sayburc ENCLOSURE "Yedi taş", KARAHAN "Basamaklı sekili yapı", SAYBURC "Kabartmalı oda"; cakmaktepe ENCLOSURE "Yuvarlak yapı", KARAHAN "Kafataslı yapı", SAYBURC "Gömülen yapı".

### Architecture (`src/arch/sites`)
`export async function build({ctx, mats, add, q, bake, root, breathe, marker}) -> {fires, markers:true, pillars?, shelterAt?, shadeAt?, update?, api}`, one file per place. The terrain already has the sunken floors and ramps (`sunk` in height.js, `gap2` = second ramp at the pillar room); walls, benches, floors, pillars, figures, colliders (`ctx.colliders`), fire places and interaction spots belong to the site file. Helpers: batch.js, pillar.js, sdf.js, figures.js, relief.js, motifs.js, rooms.js, enclosure.js. Budget per site: < 260k triangles, < 14 draw calls, build < 1.5 s at high. No nudity in detail: the pillars of the pillar room are plain rounded shafts, human figures are calm and stylised.
Interaction spots: `{kind:'siterite', data:{id}}` (procession at the first stair, relief in front of the bench, burial at the building that is being filled), `{kind:'knowledge', data:{card}}` via `marker(id, x, z, facing, cardId)`, pillars `{kind:'pillar', data:{i, motif}}` when they carry reliefs.
- **karahantepe.js** great hall: ~18 m round, benches in tiers partly cut from bedrock, tall T-pillars, two great central ones, niches with heads, a seated 2.3 m man statue on the bench, a vulture statue. Pillar room: oval, ten shafts carved from the bedrock (about 1.7-2 m) plus one free, a human head with a long neck growing out of the west wall watching the entrance, stair in, porthole/stair out, channel and basin. House with the pillar that has a human face (T-head front: deep eyes, blunt nose) among grinding stones. Unfinished pillars in the QUARRY rock. api: `{procession: [{x, z, yaw, id:'stair'|'pillars'|'head'|'basin'|'out'}]}`. Cards: `karahan_hall`, `karahan_pillars`, `karahan_head`, `karahan_statue`, `face_pillar`.
- **sayburc.js, cakmaktepe.js** Sayburç: relief room 11-12 m wide, bench 0.6-0.8 m high along the wall whose front carries the five figures over 3.7 m (from left: bull with a crouching man who holds a snake or rattle; two leopards on either side of a standing man); seven standing T-stones in a ring around one in the middle; building with two-stepped bench and an overturned, broken pillar. api `{relief: [{id:'bull', x, z}, {id:'snake_man'}, {id:'leopards'}, {id:'man'}], reliefView:{x, z, yaw}}`. Çakmaktepe: everything older and simpler, no T-shapes, no reliefs: round 16 m building cut into the slope, plain slab-like standing stones, a raised square platform 1.5 x 1.5 m, conical holes in the bedrock floor, post holes; second building with skulls of wild cattle, sheep, onager (and a row of gazelle skulls) set along the foot of the wall; third building half filled with earth and stones, heaps and baskets beside it, `api.burial(k 0..1)` raises the fill. Cards: `saybuc_relief`, `sayburc_ring`, `sayburc_bench`, `cakmak_building`, `cakmak_skulls`, `cakmak_burial`, `cakmak_older`.

### People
`createPeople` picks its cast by `SITE.id`: home villagers at home, `residentsOf(site)` elsewhere (own LOOKS per person, ids k1.. s1.. c1..; daily round from the existing `plan` by role, everything home-specific made site-aware: HUNT, fields, water, shade, quarry). `people.setCompany(npcId|null)`: the companion (a home villager, own look) at a site: walks with the player, sits when the player rests, sleeps in the guest house. `people.setVisitors([resident ids])` at home: those guests sit at the hearth, look at the great building, leave by the ROAD cairn; get an `npc-<id>` spot like villagers. `villagers` contains whoever is present (`getById`-like code elsewhere uses `.find`). First arrival: `people.welcome()` two or three residents come to meet the player. Gatherings at sites: 'procession' (`setGathering('procession', null, {points:[{x,z}]})`: a slow line that follows the points behind the player, torches or raised hands, `people.processionTo(i)`), 'bury' (carry baskets of earth to a center and tip them), existing 'story', 'dance', 'sit' keep working with crews of six.

### Texts
`network_texts.js` exports: `PLACE_TEXT[site] {line, arrive:[..], welcome, long, back}`; `JOURNEY_TEXT[eventId] {title, text, choices:{[choiceId]:{label, good, bad}}}` for every event/choice in EVENTS (+ `leg` lines per season/time, `horizon` clue lines for the bearing game: see UI, ids `ridge, twin, flat, notch, lonetree, sun_left, sun_right, sun_back`); `RESIDENT_TEXT[id] {greet:[4 tiers], about:[{tier,text}..3], season/hour lines, site talk, away: what the companion role says}` in the shape of VILLAGERS so that `chat()` works (merge them into `VILLAGERS` export); `VISITOR_TEXT[site] {come, gift, go, lines}`; `RITE_TEXT.procession/relief/burial` (steps with ids from the arch api, intro, done), a story `leopard_man` for the story mini-game in the format of the existing stories; TASK_TEXT for the new ids; KNOWLEDGE cards named above + `journeys, old_camp, obsidian_road, shells, ties, feast_guests`, each with source and an honest evidence note (what is known, what the game invents: real distances, that Sayburç and parts of Karahantepe are younger than the game's date, Çakmaktepe older, that nobody knows what the rites were).

## v0.5 Yılın çarkı / The wheel of the year

Shared data: `src/data/year.js` (`YEAR`, `SEASON_DAYS`, `HARD`, `KEEP`, `WEEKS`, `PREP`, `TRIAL`, `HEIR`, `CHILD_NAMES`), `TRIAL_PLOT` in `src/world/layout.js`. Texts: `src/data/year_texts.js`.

**Two steps.** A season is over after `SEASON_DAYS` days, but the rules never turn it by themselves: `seasonStatus().ok` says that it could turn now (at home, from 05:00 on), `turnSeason()` does it. In between the old season simply goes on. `main.js` (`G.nextSeason`) asks twice a second, shows `ui.season(r)`, then builds the world for the new season and starts the session again from the serialized state, as after a journey. Always read the season from `game.state.season`, never from a closure.

### Rules (`src/game/year.js`)
```
state.year {start, turns, from: first day of this season, gen, name, who: 'v11'|'v12'|null, handover, log:[], line:[{gen, name, years, day, pillar, house, best, heir, wed}]}
state.trial null | {stage:'empty'|'sown'|'sprout'|'green'|'ripe', sown: season, seeds, care 0..1, tended: day, kept: %, crops}
game.seasonStatus() -> {season, next, day, length, left, due, ok, reason, year, turns, gen, wheel, full, handover}
game.turnSeason() -> {ok, reason, from, to, days, full, deeds, prep, weeks:{eaten, spoiled, burned, need, short:{food, wood, warm}, helped, vitals}, trial:{stage, from, lost}|null, carry, heirs}
game.prep() -> {food, wood, wear, roof: {have, k}, k, tier 0..3, name}      game.deeds() -> counts of this season
game.heirs() -> [{id, name, lessons, skills}]      game.passOn(child) -> {ok, reason, gen, heir, other:{.., site}, years}      // on the first day of a new year only
game.trial() -> {stage, action:'open'|'sow'|'tend'|'wait'|'harvest', ok, reason, seeds, care, kept, crops, have}      game.trialWork(score) -> {ok, action, stage, got, line}
events: 'season' {from, to}, 'generation' {gen, who}, 'trial' {stage, action}
```
The first season of a life is untouched by `HARD`; it is what the old balance tests measure. At dawn fresh food spoils first (`dawnStore`), then neighbours and children bring their gifts. The weeks eat what spoils soonest, never kill, and neighbours close half of a gap from bond 35. A save older than v0.5 starts its season again from day one (`adoptYear`). SAVE_VERSION 5.

### UI
`ui.season(r) -> {pass: null|child}`, `ui.heirs(list)`, `ui.generation(p)` (`src/ui/year.js`); journal tab `year`; mini-game `sort` (picking seed). `lang.gen` is the generation whose children the texts name: `L()` puts the present names in place of Lilu and Beno (endings stay -u and -o, so Turkish case endings fit), `Lraw()` leaves them alone.

### Buildings
`src/arch/rooms.js`: `buildRockFloor` in the KARAHAN slot of home (rite `pour` at its basin), `buildTroughRoom` in the SAYBURC slot (`depth: 0`, level ground). `src/arch/trial.js`: `arch.trial.sync(state.trial)`, interact kind `'trial'`. `ctx.line.heir` picks the player's look (`HEIR_LOOKS`).

## v0.5.1 İlk adımlar / First steps

`src/ui/guide_data.js` is pure: `STEPS` ({id, sign, keys, touch?, to?, k(m, state, base, at) -> 0..1, skip?(state), last?}), `createGuide()` ({start, next, watch(obs, state) -> 'done'|'skip'|null, tried, save, load}) and `WORKS`, the list on the help page. A step never listens to a key; it looks at what has changed since it began (distance walked, panels opened, `state.stats`), so any way of doing the thing counts. `src/ui/guide.js` draws the card and finds the places: `ui.guide` {start(from), stop, toggle, skip, tried, save, load, relang, update(dt), on, step, progress, target}. Texts: `src/ui/strings_guide.js`, `gd_<id>` the name, `_x` the text for keyboards, `_t` for touch screens. `main.js` offers it in the first dialog of a new life, writes `save.guide = {at: id}` beside the game (absent = no guide) and hands it on through journeys and seasons; the card shows only at home. `settings.guided` turns the order of the two answers round from the second life on. To add a step: one entry in `STEPS`, three texts, and a line in `tests/ui_guide.test.mjs`.

## v0.5.2 Dokunuş / Touch

`src/ui/guard.js` keeps the browser's own gestures out of the game. **Rule for new interface parts:** whatever a finger may rest on must not be a picture to the browser, because iOS offers to save `<img>` and CSS backgrounds alike. Put the stone of a button into `::before`/`::after` with `pointer-events:none` (`.tb`, `.cell`, `.slot`; `.btn`, `.rtb`, `.fg`, `.rq1` take it from `--bg`); `img`, `canvas` and `.sign` already let the finger through, so listen on their parent. `still(el)` takes the resting finger from the browser (`still(el, true)` also from the buttons inside, which then need `press(button, fn)` instead of `onclick`), `onTorn(fn)` runs when the player is interrupted, `scrolls(el)` tells whether the browser may scroll there. `main.js` keeps one history entry of its own while the game is played, so that going back closes, then pauses, then leaves.

## v0.9 Cila / Polish

**Generations** (`src/data/kin.js`, pure): `FOLK` names those who follow one another in each trade, `kin(id, gen) -> {turn, age, name}`, `passed(gen)`, and the places in the ring: `SOCKETS`, `freeSocket(raised)`, `withStone(raised, stone)`. `state.raised = [{gen, name, motif, design, socket}]`; `passOn()` also returns `stone: 'new'|'left'|'none'` and `gone: [{id, from, to}]`. `main.js` hands `ctx.line = {heir, gen, raised, socket, key}` to the builders and sets `ENCLOSURE.emptySocket`; the world is built anew when `key` changes. `lookOf(id, gen)` gives the look of a villager (grey, white, or somebody else), `portrait(id, {gen})` the same on limestone. `L()` puts present names into every text; `{raw: true}` on a text leaves its names alone.

**Accessibility** (`src/ui/access.js`, importable without a DOM): `access = {text, contrast, calm, ease, tap, keys}`, changed only through `ui.setAccess({...})`, which stores it under `settings.access`. `installKeys()` runs before all other listeners and rewrites `event.code`, so every module goes on asking for the first key (`KeyE`); show keys with `keyLabel('KeyE', lang)`. Every `font-size` in the style sheet grows by `--fs` (`scaleType`), the parts of the HUD by `--zs`; write sizes in px as before. `pace()` slows the hand-skill games and lengthens the limits of the rites. `Input.tap` turns holding into pressing once.

**Measuring** (`src/core/measure.js`): `measure(G, listen, renderer)` looks at three views, `summarize(times)`, `advise(result, quality, scale)`. **Introduction page**: `site/`, copied to `dist/tanitim/` by the build; its pictures come from `tools/plays/photos.mjs` (`SET=home|winter|karahan`) and `tools/ui_shot.mjs`.

## Tools

- `node tools/build.mjs [--dev]` bundles everything into `dist/index.html`.
- `node tools/play.mjs tools/plays/<script>.mjs [--w 960 --h 540] [--q low|medium|high] [--touch 1]` plays the built game in headless Chromium; pictures go to `shots/play`. Build first.
- `node tools/shot.mjs tools/demos/<module>.demo.js --views '[{"name":"a","cam":[x,yAboveGround,z,tx,tyAboveGround,tz],"hour":17,"season":"winter","env":{"rain":1}}]' [--with src/sky/sky.js:createSky]` shows one module alone and prints draw calls, triangles and console errors.
- `node tools/ui_shot.mjs [name,name]` draws the interface without the 3D world. `node tools/audio_render.mjs` renders and measures the sounds. `node tools/sim_balance.mjs` plays seven days with bots, `--year 1` four seasons in a row. `PART=1|2|3 node tools/play.mjs tools/plays/year.mjs --q low` plays the turn of a season, the change of generation, and a season that runs out on a journey. `SEASON=winter node tools/play.mjs tools/plays/guide.mjs --q low --w 640 --h 360` plays the first steps with real keys. `node tools/play.mjs tools/plays/touch.mjs --q low --w 820 --h 1180 --touch 1` looks under every point of the screen for pictures and plays with real touches; try 390 x 760 and 844 x 390 too. `tools/plays/kin.mjs` shows three generations, `tools/plays/access.mjs` changes keys and settings by hand.
- `node tools/fuzz_rules.mjs [from] [lives] [calls]` lives random lives against the rules: nothing may throw, every number stays a number, every text is there in both languages, and a save loads as it was. `SEED=1 SEASON=spring SEC=60 node tools/play.mjs tools/plays/monkey.mjs --q low` does the same to the built game with random keys and clicks.
- The browser tools need Playwright, see `tools/browser.mjs`. `python3 tools/sheet.py out.jpg cols images...` puts pictures side by side (needs Pillow).
