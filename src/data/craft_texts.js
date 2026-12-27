// v0.3 "Usta eller" texts: skills, the player's house, snares, the drive hunt, the player's own drawing. Pure data, re-exported by content.js.
//
// SKILL_TEXT[skill]   {intro, up:[3]}   up[tier - 1] is said when that tier is reached; the speaker is named in the line, `by` holds the villager id
// HOUSE_TEXT          {pit, wall, frame, roof: {title, line}, furniture:{<id>: Text}, plots:{<id>: Text}, done:[3]}   stage lines fit both before and after the work
// ROLE_HOUSE[role]    Text, first words about the finished house; every line fits each villager of that role
// DRIVE_TEXT          {title, intro, how, done:{none:[2], few:[2], many:[2]}, evidence, note}
// SNARE_TEXT          {set, caught:{hare, partridge}, sprung, empty}     DESIGN_TEXT {title, intro, saved, note}
const T = (tr, en) => ({ tr, en });
const says = (by, tr, en) => { const n = { v1: 'Aru', v2: 'Neshi', v3: 'Sela', v4: 'Tamu', v5: 'Teshu', v6: 'Daro', v7: 'Mirru', v8: 'Huna', v9: 'Oma', v10: 'Koru', v12: 'Beno' }[by]; return { tr: `${n}: "${tr}"`, en: `${n}: "${en}"`, by }; };

export const SKILL_TEXT = {
  knap: {
    intro: T('Çakmaktaşı acele edeni sevmez. Her kırılan parça, bir sonraki vuruşun nereye ineceğini biraz daha öğretir.',
      'Flint has no love for haste. Every piece that breaks teaches you where the next blow should land.'),
    up: [
      says('v6', 'Sesini dinledim, evlat. Artık taşı dövmüyorsun, onunla konuşuyorsun.', 'I have been listening, child. You no longer beat the stone. You talk with it.'),
      says('v1', 'Ucuna baktım. Bununla ava çıkarım. Daha ne diyeyim?', 'I looked at your point. I would hunt with it. What more can I say?'),
      says('v5', 'Işık geçiyor şu kenardan! Nasıl yaptın? Dur, söyleme, uyuyamam.', 'Light comes through that edge! How did you do it? No, do not tell me. I would never sleep.'),
    ],
  },
  carve: {
    intro: T('Kireç taşı yumuşaktır ama unutmaz. Fazla giden bir vuruşu ne el düzeltir ne de söz.',
      'Limestone is soft, but it never forgets. Neither hands nor words can mend a blow that went too far.'),
    up: [
      says('v5', 'Bu bir ayak! Tahmin etmem gerekmedi. İlerliyorsun.', 'That is a foot! I did not have to guess. You are getting better.'),
      says('v6', 'Parmağımla gezdim üstünde. Sırt sırt gibi, kuyruk kuyruk gibi. Teshu\'ya söyleme.', 'I went over it with my finger. The back is a back, the tail is a tail. Do not tell Teshu.'),
      says('v9', 'Çocuklar senin taşına bakıp sustu. Ben onları susturmak için yarım ömür harcadım.', 'The children looked at your stone and went quiet. It took me half a lifetime to manage that.'),
    ],
  },
  hide: {
    intro: T('Deri işi sabır ister, bir de alışkın burun. Kazı, yağla, yumuşat, sonra baştan başla.',
      'Hide work asks for patience and a forgiving nose. Scrape, rub with fat, soften, then begin again.'),
    up: [
      says('v7', 'Delik açmadan bitirmişsin. İlk pelerinimde üç delik vardı, Koru hâlâ giyer.', 'You finished without a hole. My first cloak had three, and Koru still wears it.'),
      says('v7', 'Ver bakayım. Yumuşak, kenarı düz. Kusur arıyorum, bulamıyorum, keyfim kaçtı.', 'Give it here. Soft, and straight along the edge. I am looking for a fault and finding none. How annoying.'),
      says('v7', 'Aru\'nun yeni pelerinini sen dik. Ben yanında oturup konuşurum, o işte daha iyiyim.', 'You sew Aru\'s new cloak. I shall sit beside you and talk. I am better at that anyway.'),
    ],
  },
  weave: {
    intro: T('Lif tek başına kopar, bükülünce yük çeker. Örgüde bütün iş, eli hep aynı tutmaktır.',
      'One fibre snaps. Twisted together, they pull a load. The whole art of it is an even hand.'),
    up: [
      says('v4', 'Çektim, kopmadı. Bir daha çektim. Hım. Yine kopmadı.', 'I pulled it. It held. I pulled again. Hm. It still held.'),
      says('v3', 'Sepetin taze ot kokuyor, dibinden tane kaçırmıyor. Bana onaracak yer bırakmamışsın.', 'Your basket smells of fresh grass and loses not one grain. You have left me nothing to mend.'),
      says('v4', 'Beno senin ipini benimkinden ayıramadı. Gece düşündüm. Ben de ayıramadım.', 'Beno could not tell your cord from mine. I thought about it all night. Neither could I.'),
    ],
  },
  build: {
    intro: T('Duvarda her taş altındakine güvenir. Uygun taşı ararken geçen zaman, boşa gitmiş sayılmaz.',
      'In a wall, each stone trusts the one below. Time spent looking for the right stone is never wasted.'),
    up: [
      says('v10', 'Duvarına yaslandım. Bilerek değil. Uyumuyordum da. Duvar yerinde duruyor.', 'I leaned on your wall. Not on purpose, and I was not asleep. The wall is still there.'),
      says('v4', 'Taşlarının arasına parmağım girmiyor. Her yerde denedim. Uzun sürdü.', 'My finger will not go between your stones. I tried everywhere. It took a while.'),
      says('v8', 'Gel bizim dama da bir bak, canım. Yağmur her seferinde benim lapayı buluyor.', 'Come and look at our roof as well, my dear. The rain finds my porridge every time.'),
    ],
  },
  hunt: {
    intro: T('Avcı, koşmaktan önce durmayı öğrenir. Rüzgârı, otları ve kendi nefesini aynı anda dinle.',
      'A hunter learns to stand still before learning to run. Listen to the wind, the grass and your breath.'),
    up: [
      says('v12', 'Bir dala bile basmadın! Ben saydım. Dün dört taneydi.', 'You did not step on a single twig! I counted. Yesterday it was four.'),
      says('v2', 'Sürüye benden önce vardın. Bir kere oldu, kimseye anlatmıyoruz, anlaştık mı?', 'You reached the herd before me. It happened once, and we are telling nobody. Agreed?'),
      says('v1', 'Bu akşam kaçanı anlatmayacağım. Kaçan olmadı.', 'I will not tell of the one that got away tonight. None did.'),
    ],
  },
};

export const HOUSE_TEXT = {
  pit: { title: T('Çukur ve temel', 'Pit and footing'), line: T('Diz boyu bir çukur, dibinde en ağır taşlar. Ev önce toprağa yaslanır, sonra göğe bakar.', 'A pit as deep as your knee, with the heaviest stones at the bottom. A house leans on the earth before it looks at the sky.') },
  wall: { title: T('Taş duvar', 'Stone wall'), line: T('Taş taşın üstüne, boşluğa küçük bir tanesi. Rüzgâr parmağını sokacak yer bulamamalı.', 'Stone upon stone, and a small one in every gap. The wind should find nowhere to put its finger.') },
  frame: { title: T('Direkler', 'Posts and rafters'), line: T('Direkler dikilir, uçları birbirine bağlanır. Üstleri örtülene kadar yalnız yıldızları taşırlar.', 'The posts go up and their tops are lashed together. Until the roof is laid, they carry only the stars.') },
  roof: { title: T('Çatı', 'Roof'), line: T('Demetler alttan başlar, her sıra bir öncekinin üstüne biner. Yağmur yolunu ancak böyle şaşırır.', 'The bundles start at the bottom, each row lying over the last. That is how the rain loses its way.') },
  furniture: {
    hearth: T('Kendi ocağın. Közünü Koru\'dan alırsan yanında bir de öğüt gelir.', 'A hearth of your own. Fetch the ember from Koru and some advice comes with it.'),
    mat: T('Hasır serildi. Toprak aynı toprak, ama ayakların artık bunu bilmiyor.', 'The mat is down. It is the same earth below, but your feet no longer know it.'),
    bed: T('Altta ot, üstte post. Sırtın taşı özlemeyecek.', 'Dry grass below, hide above. Your back will not miss the stone.'),
    bench: T('Duvar dibinde taş bir seki. Misafir nereye oturacağını artık sormaz.', 'A stone bench along the wall. Guests will no longer ask where to sit.'),
    store: T('Sepet yerden yüksekte, ağzı kapalı. Fareler aralarında konuşuyor, henüz bir karara varamadılar.', 'The basket sits off the ground with its lid on. The mice are talking it over and have not reached a decision.'),
    horns: T('Boynuzlar duvarda, uçları kapıya dönük. Gelen önce onlara selam veriyor, sonra sana.', 'The horns are on the wall, points towards the door. Visitors greet them first and you second.'),
    slab: T('Kendi kabartman, kendi duvarında. Daro geçerken elini sürdü, bir şey demedi, gülümsedi.', 'Your own relief on your own wall. Daro ran his hand over it in passing, said nothing and smiled.'),
  },
  plots: {
    north: T('Sürüleri kapıdan görürsün, rüzgâr da seni görür. Duvarı kalın tut.', 'You can see the herds from the door, and the wind can see you. Build thick.'),
    east: T('Sabah güneşi önce buraya vurur. Geç uyananlar için zor bir yer.', 'The morning sun lands here first. A hard place for late sleepers.'),
    west: T('Gün en son burada batar. Çakmaktaşı yoluna yakın, sohbetten biraz uzak.', 'The day ends here last. Close to the flint path, a little far from the talk.'),
    quarry: T('Taş iki adım ötede, kazma sesi de öyle. Burada duvar çabuk gelir, uyku geç.', 'The stone is two steps away, and so is the sound of picks. Walls come quickly here, sleep slowly.'),
  },
  done: [
    T('Huna eşikten yemekle girdi, öteki herkes peşinden. Ev bir anda doldu.', 'Huna came in with food and everybody else came in behind her. The house was full at once.'),
    T('Oma duvara elini koyup bir ad fısıldadı. Kimin adı olduğunu söylemedi.', 'Oma laid her hand on the wall and whispered a name. She did not say whose.'),
    T('Koru damı inceledi, duvarı yokladı, kusur aradı. Bulamayınca oturup kaldı.', 'Koru studied the roof, tested the wall and looked for faults. Finding none, he sat down and stayed.'),
  ],
};

export const ROLE_HOUSE = {
  hunter: T('Kapını yokuştan gördüm. Artık dönerken bakacağım bir yer daha var.', 'I saw your door from the slope. That is one more place to look for on the way home.'),
  forager: T('Damın taze ot kokuyor. Kuşlar yerleşmeden sen yerleş.', 'Your roof smells of fresh grass. Settle in before the birds do.'),
  carver: T('Duvarının taşlarını tek tek yokladım. Biri kıpırdadı, gerisi sağlam. Hangisi, sen bul.', 'I tried the stones of your wall one by one. One of them moved, the rest are sound. You find out which.'),
  hideworker: T('Güzel ev, ama kapısı çıplak. Üşür o. Bir post bul, perdesini dikeriz.', 'A fine house, but the doorway is bare and will catch cold. Find a hide and we shall sew it a curtain.'),
  grinder: T('Evi bitirmişsin, yemeyi unutmuşsun. Duvarın senden kalın, canım. Gel, otur.', 'You finished the house and forgot to eat. Your walls are thicker than you are, my dear. Come and sit.'),
  storyteller: T('Yeni evin henüz hikâyesi yok. Birkaç akşam geçsin, sonra beni çağır.', 'A new house has no tales yet. Give it a few evenings, then send for me.'),
  firekeeper: T('Evini gördüm. Duman deliği yerinde. Başka övgü bekleme.', 'I saw your house. The smoke hole is where it should be. Do not expect more praise than that.'),
  child: T('İçeride bağırdım, ev cevap verdi! Yarın yine geleceğim, söyleyecek şeyim kaldı.', 'I shouted inside and the house answered! I am coming back tomorrow, because I had more to say.'),
};

export const DRIVE_TEXT = {
  title: T('Sürek avı', 'The drive hunt'),
  intro: T('Sürü, taş duvarların ağzına yakın otluyor. Duvarlar alçak; ceylan istese atlar, ama çoğu kez yanından koşmayı seçer. Gevşek bir sıra olup kollarımızı açacağız. Önce sessizce yürüyeceğiz, sonra hep birlikte bağıracağız. Avcılar kapının ardında çömelmiş bekliyor.',
    'The herd is grazing near the mouth of the stone walls. The walls are low. A gazelle could jump them, but it usually chooses to run alongside. We spread into a loose line, arms wide, silent at first, then all shouting together. The hunters crouch behind the gate.'),
  how: T('Sürünün arkasında kal ve onu iki duvarın arasından kapıya doğru sür; çok sokulursan yana kaçar.', 'Stay behind the herd and press it between the two walls towards the gate; crowd it and it breaks out sideways.'),
  done: {
    none: [
      T('Sürü yandan aktı gitti. Kapının ardında yalnız avcılar kaldı, birbirlerine baktılar.', 'The herd poured away to the side. Only the hunters were left behind the gate, looking at one another.'),
      T('Bugün ceylanlar bizden iyi anlaşmış. Birkaç gün sonra yine deneriz.', 'The gazelles had a better plan than we did. We try again in a few days.'),
    ],
    few: [
      T('Birkaçı kapıdan girdi, ötekiler toz bıraktı. Ocağa et var, hikâyeye de kaçanlar.', 'A few went through the gate and the rest left dust. There is meat for the hearth, and some that got away for the telling.'),
      T('Az, ama herkese yeter. Huna şimdiden payları sayıyor.', 'Not many, but enough for everybody. Huna is already counting the shares.'),
    ],
    many: [
      T('Kapı kapandı, içerisi toz ve toynak sesi. Bu akşam kimse aç yatmayacak.', 'The gate is closed on dust and the sound of hooves. Nobody goes to sleep hungry tonight.'),
      T('Tek yay bunu bir ayda getiremezdi. Bir süre kimse konuşmadı, sonra herkes birden konuştu.', 'No single bow brings this home in a whole moon. For a while nobody spoke, and then everyone did.'),
    ],
  },
  evidence: 'debated',
  note: T('Harran Ovası çevresindeki taş tuzaklar gerçek; bu kadar eski oldukları ise kanıtlanmış değil. Göbeklitepe\'nin daha genç ceylan kemikleri toplu avları düşündürüyor. Kolları açık sürücüler, kapının ardındaki avcılar ve payların bölünüşü bizim kurgumuz.',
    'The stone traps around the Harran Plain are real, but nobody has shown that they are this old. Gazelle bones from later layers at Göbeklitepe do suggest mass hunts. The beaters with open arms, the hunters behind the gate and the sharing out are our own invention.'),
};

export const SNARE_TEXT = {
  set: T('İlmik otların arasında, bükülmüş dala bağlı. Beklemek artık onun işi; şafakta gelip bakarsın.', 'The noose lies in the grass, tied to a bent branch. The waiting is its job now. Come and look at dawn.'),
  caught: {
    hare: T('Bir tavşan. O kulaklar her şeyi duymuş, ilmiği duymamış.', 'A hare. Those ears heard everything except the noose.'),
    partridge: T('Bir keklik. Yem ararken yem olmuş. Tüylerini çocuklar ister.', 'A partridge. It came looking for food and became some. The children will want the feathers.'),
  },
  sprung: T('İlmik kapanmış ama boş. Gelen her kimse, senden hızlı davranmış.', 'The noose is drawn tight on nothing. Whoever came by was quicker than you.'),
  empty: T('Dokunan olmamış. Tuzak sabırlı, otlar sabırlı. Geriye sen kalıyorsun.', 'Nothing has touched it. The snare is patient, the grass is patient. That leaves you.'),
};

export const DESIGN_TEXT = {
  title: T('Kendi çizgin', 'A line of your own'),
  intro: T('Önce kömürle çiz, sonra oyacaksın. Tilki de olur, el izi de, yalnız senin bildiğin bir şey de.', 'Draw it in charcoal first. The carving comes later. A fox, a hand, or something only you know.'),
  saved: T('Çizgin hazır. Teshu uzun uzun baktı, sonra kendi tilkisine geri döndü.', 'Your drawing is ready. Teshu studied it for a long time, then went back to his own fox.'),
  note: T('Bu çizim elbette senin; hiçbir buluntunun kopyası değil. Gerçek dikilitaşlarda tilkiler, turnalar, yılanlar var. Taşa önce kömürle çizildiğini ise biz varsaydık.',
    'This drawing is yours, of course, and copies no ancient find. The real pillars carry foxes, cranes and snakes. That anyone sketched in charcoal first is our assumption.'),
};
