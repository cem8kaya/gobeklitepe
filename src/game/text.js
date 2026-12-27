// Bilingual strings of the systems module: reasons for refusals, toasts, dreams.
import { ITEMS } from '../data/items.js';
import { HOUSE_FURNITURE } from '../data/craftwork.js';
const T = (tr, en) => ({ tr, en });
const name = (id) => ITEMS[id] ?? T('Bu eşya', 'That item');
const lc = (s) => s.toLocaleLowerCase('tr');
const lce = (s) => s.toLowerCase();

export const R = {
  over: T('Bu yolculuk sona erdi.', 'This journey has ended.'),
  tooHeavy: (id) => T(`Yükün çok ağır; ${lc(name(id).tr)} için yer yok.`, `You are carrying too much; there is no room for ${lce(name(id).en)}.`),
  noSuch: (id) => T(`Üzerinde ${lc(name(id).tr)} yok.`, `You have no ${lce(name(id).en)}.`),
  notStored: (id) => T(`Depoda ${lc(name(id).tr)} yok.`, `There is no ${lce(name(id).en)} in the store.`),
  nothingHere: T('Burada toplanacak bir şey yok.', 'There is nothing to gather here.'),
  needBladeButcher: T('Hayvanı parçalamak için çakmaktaşı bıçak gerekiyor.', 'You need a flint blade to butcher the animal.'),
  notFood: (id) => T(`${name(id).tr} yenecek bir şey değil.`, `${name(id).en} cannot be eaten.`),
  cookFirst: T('Çiğ et hasta eder; önce közde pişir.', 'Raw meat will make you ill; roast it over the embers first.'),
  processFirst: (id) => T(`${name(id).tr} böyle yenmez; önce kavur ya da öğüt.`, `${name(id).en} cannot be eaten as it is; roast or grind it first.`),
  full: T('Karnın tok, şimdi yiyemezsin.', 'You are full and cannot eat now.'),
  notThirsty: T('Susuz değilsin.', 'You are not thirsty.'),
  noSkin: T('Su tulumun yok.', 'You have no waterskin.'),
  skinEmpty: T('Su tulumu boş.', 'The waterskin is empty.'),
  skinFull: T('Su tulumu zaten dolu.', 'The waterskin is already full.'),
  troughEmpty: T('Ortak teknede su kalmamış.', 'There is no water left in the communal trough.'),
  troughFull: T('Ortak tekne ağzına kadar dolu.', 'The communal trough is full to the brim.'),
  notEquip: (id) => T(`${name(id).tr} elde kullanılmaz.`, `${name(id).en} cannot be held ready.`),
  notWear: (id) => T(`${name(id).tr} giyilmez.`, `${name(id).en} cannot be worn.`),
  noRecipe: T('Böyle bir iş bilmiyorsun.', 'You do not know how to make that.'),
  missing: T('Gereken malzemeler eksik.', 'You are missing materials.'),
  missingTool: (id) => T(`Bu iş için ${lc(name(id).tr)} gerekiyor.`, `This work needs a ${lce(name(id).en)}.`),
  needWater: T('Bunun için tulumda ya da teknede su olmalı.', 'You need water in the skin or in the trough for this.'),
  needFire: T('Bunun için yanan bir ocak gerekiyor.', 'You need a burning hearth for this.'),
  tooTired: T('Bunun için fazla yorgunsun; önce dinlen.', 'You are too tired for this; rest first.'),
  flintBroke: T('Çakmak taşı yanlış yerden kırıldı, işe yarar parça çıkmadı.', 'The flint broke along the wrong line; nothing useful came off.'),
  noWood: T('Ateşe atacak odunun yok.', 'You have no wood for the fire.'),
  fireFull: T('Ocak zaten dolu, daha fazla odun almaz.', 'The hearth is full and takes no more wood.'),
  alreadyLit: T('Ateş zaten yanıyor.', 'The fire is already burning.'),
  needKindling: T('Köz sönmüş. Ateşi yeniden yakmak için bitki lifi ve düz dal gerekiyor.', 'The ember has died. You need plant fibre and a straight branch to make fire again.'),
  needWoodToKindle: T('Ocakta odun yok; önce odun koy.', 'There is no wood in the hearth; add some first.'),
  notSleepy: T('Uykun yok. Biraz daha yorulman ya da akşamı beklemen gerek.', 'You are not sleepy. Tire yourself a little more or wait for evening.'),
  noBow: T('Yayı eline almalısın.', 'You must take the bow in your hand.'),
  noArrow: T('Okun kalmadı.', 'You have no arrows left.'),
  noSpear: T('Mızrağı eline almalısın.', 'You must take the spear in your hand.'),
  arrowBroke: T('Ok kırılmış.', 'The arrow is broken.'),
  // pillar
  dark: T('Taş işçiliği için gün ışığı gerekiyor.', 'Stone work needs daylight.'),
  stormWork: T('Fırtınada ocakta çalışılmaz.', 'No one works the quarry in a storm.'),
  enoughWork: T('Bugün ellerin yeterince taş yonttu. Yarın devam edersin.', 'Your hands have cut enough stone today. Go on tomorrow.'),
  needHammer: T('Taşı işlemek için vurgu taşı gerekiyor.', 'You need a hammerstone to work the stone.'),
  needBladeRelief: T('Kabartmayı işlemek için çakmaktaşı bıçak gerekiyor.', 'You need a flint blade to carve the relief.'),
  needMotif: T('Kabartmaya başlamadan önce dikilitaşın hayvanını seç.', 'Choose the animal of the pillar before you begin the relief.'),
  motifLocked: T('Kabartma başladı; artık hayvan değiştirilemez.', 'The relief has begun; the animal can no longer be changed.'),
  motifUnknown: T('Böyle bir motif yok.', 'There is no such motif.'),
  haulNeedsBond: T('Dikilitaşı taşımak için topluluğun sana daha çok güvenmesi gerekiyor.', 'The community must trust you more before it hauls the pillar with you.'),
  haulNeedsGear: T('Taşımak için ip ve kızaklık odun eksik.', 'Cord and timber for the sledge are still missing.'),
  readyToRaise: T('Dikilitaş, yuvasının başında bekliyor. Şimdi dikme töreni gerekiyor.', 'The pillar lies beside its socket. Now it needs the raising ceremony.'),
  pillarDone: T('Dikilitaş yerinde duruyor. Bu iş tamamlandı.', 'The pillar stands in its place. This work is complete.'),
  // rituals
  unknownRite: T('Böyle bir tören yok.', 'There is no such rite.'),
  doneToday: T('Bunu bugün yaptın. Yarın yeniden yapabilirsin.', 'You have done this today. You may do it again tomorrow.'),
  storyTime: T('Hikâyeler 19.00 ile 23.00 arasında, ateş başında anlatılır.', 'Stories are told by the fire between 19:00 and 23:00.'),
  storyFire: T('Hikâye için ortak ocağın yanıyor olması gerekir.', 'The communal hearth must be burning for a story.'),
  ancestorsTime: T('Atalar alacakaranlıkta, 17.00 ile 21.00 arasında anılır.', 'The ancestors are remembered at dusk, between 17:00 and 21:00.'),
  pourTime: T('Su sunusu gün doğumunda (05.00-07.00) ya da gün batımında (17.00-20.00) yapılır.', 'Water is poured at dawn (05:00-07:00) or at dusk (17:00-20:00).'),
  feastTime: T('Şölen 18.00 ile 23.00 arasında kurulur.', 'The feast is held between 18:00 and 23:00.'),
  raisingTime: T('Dikilitaş gün ışığında ya da akşamın başında, 08.00 ile 21.00 arasında dikilir.', 'The pillar is raised in daylight or early evening, between 08:00 and 21:00.'),
  raisingStage: T('Dikilitaş henüz yuvasının başına taşınmadı.', 'The pillar has not been hauled to its socket yet.'),
  raisingBond: T('Dikme töreni için topluluk bağının 60 olması gerekiyor.', 'The raising needs a bond of 60 with the community.'),
  raisingGuests: T('Komşu yerleşimlerden gelecek konuklar yolda. Dikme töreni en erken dördüncü gün yapılabilir.', 'Guests from the neighbouring settlements are still on their way. The raising can be held from the fourth day on.'),
  raisingDone: T('Dikilitaş zaten dikildi.', 'The pillar has already been raised.'),
  needOchre: T('Tören için aşı boyası gerekiyor.', 'The rite needs red ochre.'),
  needOffering: T('Atalara sunmak için bir öğünlük yiyecek gerekiyor.', 'You need a portion of food to offer the ancestors.'),
  needSips: (n) => T(`Su sunusu için tulumda en az ${n} yudum su olmalı.`, `The pouring needs at least ${n} sips in the waterskin.`),
  needPortions: (n) => T(`${n} öğünlük yiyecek gerekiyor; üzerindekiler ve depodakiler sayılır.`, `${n} portions of food are needed; what you carry and what is stored both count.`),
  notShareable: T('Topluluk bunu yiyecek olarak kabul etmez.', 'The community cannot use this as food.'),
};

export const TOAST = {
  warn: {
    hunger: [T('Karnın acıkıyor.', 'You are getting hungry.'), T('Açlıktan güçsüz düşüyorsun.', 'Hunger is taking your strength.')],
    water: [T('Susadın.', 'You are thirsty.'), T('Susuzluk başını döndürüyor. Hemen su bul.', 'Thirst makes you dizzy. Find water now.')],
    energy: [T('Yoruldun; dinlenmek iyi gelir.', 'You are tired; a rest would help.'), T('Ayakta zor duruyorsun. Uyuman gerek.', 'You can hardly stand. You must sleep.')],
    cold: [T('Üşüyorsun. Ateş ya da barınak ara.', 'You are cold. Look for fire or shelter.'), T('Donuyorsun. Hemen ısınmalısın.', 'You are freezing. Get warm at once.')],
    heat: [T('Sıcak bastırıyor. Gölgeye çekil.', 'The heat is pressing down. Move into the shade.'), T('Sıcak çarpıyor. Gölge ve su bul.', 'The heat is overcoming you. Find shade and water.')],
    health: [T('Gücün azalıyor. Dinlen, ye, ısın.', 'Your strength is fading. Rest, eat, get warm.'), T('Hayatın tehlikede.', 'Your life is in danger.')],
  },
  broke: (id) => T(`${name(id).tr} kullanılmaz hâle geldi.`, `Your ${lce(name(id).en)} is worn out.`),
  torchOut: T('Meşalen yanıp bitti.', 'Your torch has burned out.'),
  hearthOut: T('Ortak ocağın alevi söndü, köz kaldı.', 'The flames of the communal hearth have died down to embers.'),
  homeOut: T('Evindeki ateş söndü, köz kaldı.', 'The fire in your home has died down to embers.'),
  emberDead: T('Ortak ocağın közü tamamen söndü.', 'The ember of the communal hearth has gone cold.'),
  kindled: T('Köz alevlendi.', 'The ember has caught.'),
  kindledHard: T('Çubuğu lifin üzerinde çevire çevire yeni bir ateş yaktın.', 'You twirled the branch over the fibre until a new fire caught.'),
  keeper: T('Ateşe bakan komşun ortak ocağı canlandırdı.', 'The neighbour who tends the fire has rekindled the communal hearth.'),
  collapse: T('Yorgunluktan yığılıp kaldın. Biri üzerine bir post örttü.', 'You collapsed from exhaustion. Someone laid a hide over you.'),
  wokeCold: T('Soğuk seni uyandırdı.', 'The cold woke you.'),
  wokeThirst: T('Susuzluk seni uyandırdı.', 'Thirst woke you.'),
  wokeHunger: T('Açlık seni uyandırdı.', 'Hunger woke you.'),
  gift: T('Komşuların depoya yiyecek bırakmış.', 'Your neighbours have left food in the store.'),
  traveller: T('Uzaktan gelen bir konuk depoya obsidyen bıraktı.', 'A visitor from far away left obsidian in the store.'),
  helped: T('Taşıyamadığın parçaları komşuların depoya götürdü.', 'Your neighbours carried the parts you could not take to the store.'),
  // pillar stages
  stage: {
    1: T('Dikilitaşın çevresi kazılıyor. Taş, ana kayadan sökülecek.', 'The trench around the pillar is opened. The stone will be freed from the bedrock.'),
    2: T('Taş ana kayadan ayrıldı. Şimdi T biçimi verilecek.', 'The stone is free of the bedrock. Now it takes its T shape.'),
    3: T('Dikilitaş biçimini aldı. Yüzüne bir hayvan işlenecek.', 'The pillar has its shape. An animal will be carved on its face.'),
    4: T('Kabartma tamamlandı. Taşımak için ip, odun ve topluluk gerekiyor.', 'The relief is finished. Hauling needs cord, timber and the community.'),
    haul: T('Dikilitaş hep birlikte yuvasının başına taşındı.', 'Together you hauled the pillar to its socket.'),
    5: T('Dikilitaş ayağa kalktı. Adınız taşla birlikte hatırlanacak.', 'The pillar stands. You will be remembered together with the stone.'),
  },
  vision: T('Zihnin duruldu; hayvanları daha uzaktan seziyorsun.', 'Your mind is clear; you sense animals from farther away.'),
  calm: T('İçin dingin. Yarın gücün daha yavaş tükenecek.', 'You feel calm. Tomorrow your strength will last longer.'),
};

/** v0.2: neighbours. n = {tr, en} name; Turkish sentences avoid suffixes on names */
export const COMM = {
  nobody: T('Burada kimse yok.', 'There is no one here.'),
  asleep: (n) => T(`${n.tr} uyuyor. Sabahı bekle.`, `${n.en} is asleep. Wait for the morning.`),
  storm: T('Fırtına dinene kadar herkes evinde kalıyor.', 'Everyone stays inside until the storm passes.'),
  away: (n) => T(`${n.tr} şu an senin için çalışıyor.`, `${n.en} is out working for you just now.`),
  // exchange
  nothing: T('Ortaya henüz bir şey koymadın.', 'You have not put anything down yet.'),
  notTheirs: (n, id) => T(`${n.tr} için bu kadarı fazla; elinde yeterince ${lc(name(id).tr)} yok.`, `${n.en} does not have that much ${lce(name(id).en)}.`),
  childSmall: T('Çocuklar yalnızca küçük şeyler değiş tokuş eder.', 'Children only swap small things.'),
  little: (n) => T(`${n.tr} az buluyor. Biraz daha eklersen gönlü olur.`, `${n.en} finds it too little. Add something and it may do.`),
  unwilling: (n) => T(`${n.tr} buna razı değil.`, `${n.en} is not willing.`),
  tooHeavy: T('Yükün çok ağır; bunları taşıyamazsın.', 'Your load is too heavy; you could not carry this away.'),
  // requests
  noRequest: T('Böyle bir ricası yok.', 'There is no such request.'),
  requestDone: T('Bu ricayı yerine getirdin bile.', 'You have already taken care of this.'),
  requestOver: T('Bu ricanın vakti geçti; başka bir yolunu bulmuşlar.', 'The time for this has passed; they found another way.'),
  bringFromStore: (id) => T(`${name(id).tr} depoda duruyor; önce oradan al.`, `The ${lce(name(id).en)} is in the store; fetch it first.`),
  notYet: (id) => T(`Üzerinde yeterince ${lc(name(id).tr)} yok.`, `You are not carrying enough ${lce(name(id).en)}.`),
  someoneAsks: T('Komşularından birinin senden bir ricası var.', 'One of your neighbours has something to ask of you.'),
  // shared work
  noJob: T('Böyle bir iş yok.', 'There is no such work.'),
  childWork: T('Çocuklardan ağır iş istenmez.', 'Heavy work is not for children.'),
  stormJob: T('Fırtınada kimse işe gönderilmez.', 'No one is sent out to work in a storm.'),
  tooEarly: T('Daha gün ağarmadı. Biraz bekle.', 'The day has barely broken. Wait a little.'),
  tooLate: T('İşe çıkmak için geç oldu. Yarın gündüz iste.', 'It is too late to start work. Ask tomorrow, by day.'),
  workedToday: (n) => T(`${n.tr} bugün sana yardım etti. Yarın yine isteyebilirsin.`, `${n.en} has already helped you today. You may ask again tomorrow.`),
  knowBetter: (n) => T(`${n.tr} seni bunun için yeterince tanımıyor. Önce yakınlaşın.`, `${n.en} does not know you well enough for this. Grow closer first.`),
  slotsFull: T('Şu an senin için çalışan var. Topluluğa daha çok bağlandıkça daha çok kişi yardıma gelir.', 'Someone is already working for you. As you grow closer to the community, more people will help.'),
  slotsMax: T('Yardıma gelebilecek herkes şu an işte.', 'Everyone who could help is out working.'),
  troughFine: T('Ortak teknede bolca su var.', 'There is plenty of water in the communal trough.'),
  noCereal: T('Depoda öğütülecek tahıl yok.', 'There is no grain in the store to grind.'),
  noHide: T('Depoda işlenecek ham deri yok.', 'There is no raw hide in the store to work.'),
  nothingToMend: T('Aletlerin iyi durumda; onarılacak bir şey yok.', 'Your tools are in good shape; nothing needs mending.'),
  quarryDone: T('Taş işi bitti. Şimdi dikilitaşı hep birlikte taşımak gerekiyor.', 'The carving is finished. Now the pillar must be hauled by everyone together.'),
  quarryMotif: T('Önce dikilitaşın hayvanını sen seçmelisin.', 'First you must choose the animal of the pillar.'),
  quarryEnough: T('Bugün ocakta yeterince çalışıldı.', 'Enough work has been done at the quarry today.'),
  jobDone: {
    water: (n) => T(`${n.tr} ortak tekneye su taşıdı.`, `${n.en} has carried water to the communal trough.`),
    quarry: (n) => T(`${n.tr} dikilitaşın başından döndü; taş biraz daha biçimlendi.`, `${n.en} is back from the pillar; the stone has taken a little more shape.`),
    mend: (n) => T(`${n.tr} yıpranan aletlerini onardı.`, `${n.en} has mended your worn tools.`),
    grind: (n) => T(`${n.tr} tahılı öğüttü, depoya bıraktı.`, `${n.en} has ground the grain and left it in the store.`),
    hides: (n) => T(`${n.tr} deriyi işledi, depoya bıraktı.`, `${n.en} has worked the hide and left it in the store.`),
    hunt: (n) => T(`${n.tr} avdan döndü; payını depoya bıraktı.`, `${n.en} is back from the hunt; your share is in the store.`),
    other: (n) => T(`${n.tr} işten döndü; topladıkları depoda.`, `${n.en} is back; what was gathered is in the store.`),
  },
  // lessons
  notChild: T('Dersler çocuklar içindir.', 'Lessons are for the children.'),
  noLesson: T('Böyle bir ders yok.', 'There is no such lesson.'),
  knowsAll: (n) => T(`${n.tr} bunu artık senin kadar iyi biliyor.`, `${n.en} now knows this as well as you do.`),
  taughtToday: (n) => T(`${n.tr} bugünlük yeterince öğrendi.`, `${n.en} has learned enough for today.`),
  childAsleep: T('Çocuklar uyuyor. Gündüz ya da akşam ateş başında öğretebilirsin.', 'The children are asleep. Teach them by day, or by the fire in the evening.'),
  lessonFire: T('Hava karardı. Ders için ortak ocağın yanması gerek.', 'It is dark. The communal hearth must be burning for a lesson.'),
  lessonUp: (n) => T(`${n.tr} yeni bir şey öğrendi.`, `${n.en} has learned something new.`),
  lessonFull: (n) => T(`${n.tr} öğrettiğin işte ustalaştı. Bunu topluluk unutmayacak.`, `${n.en} has mastered what you taught. The community will not forget it.`),
  childGift: {
    plants: (n) => T(`${n.tr} sabah topladıklarını depoya bırakmış.`, `${n.en} has left a morning's gathering in the store.`),
    blade: (n) => T(`${n.tr} senin için bir bıçak yontmuş; depoda duruyor.`, `${n.en} has knapped a blade for you; it is in the store.`),
    arrow: (n) => T(`${n.tr} senin için ok yapmış; depoda duruyor.`, `${n.en} has made arrows for you; they are in the store.`),
  },
  // relations; index = tier
  tierUp: [(n) => T(`${n.tr} seni fark etti.`, `${n.en} has noticed you.`), (n) => T(`${n.tr} artık seni tanıyor.`, `${n.en} knows you now.`), (n) => T(`${n.tr} seni komşusu sayıyor.`, `${n.en} counts you as a neighbour.`), (n) => T(`${n.tr} artık dostun.`, `${n.en} is your friend now.`), (n) => T(`${n.tr} seni can dostu biliyor.`, `${n.en} holds you as a close friend.`)],
  tierDown: (n) => T(`${n.tr} ile aranız biraz soğudu.`, `You and ${n.en} have grown a little apart.`),
  manyCloser: T('Birlikte geçen bu vakit seni birkaç komşuna daha da yaklaştırdı.', 'This time together has brought you closer to several neighbours.'),
};

// v0.3
const HAND = { // [dative, locative, English]
  knap: ['Taş yontmaya', 'Taş yontmada', 'knapping'], carve: ['Kabartma işine', 'Kabartma işinde', 'carving'], hide: ['Deri işine', 'Deri işinde', 'working hides'],
  weave: ['Örgü işine', 'Örgü işinde', 'weaving'], build: ['Yapı işine', 'Yapı işinde', 'building'], hunt: ['Ava', 'Avda', 'hunting'],
};
const furn = (id) => HOUSE_FURNITURE[id];
export const HANDS = {
  skillUp: (id, tier) => { const [to, at, en] = HAND[id]; return tier === 1 ? T(`${to} elin alıştı.`, `Your hands are getting used to ${en}.`) : tier === 2 ? T(`${at} artık beceriklisin.`, `You are skilled at ${en} now.`) : T(`${at} usta oldun; gençler ellerini izliyor.`, `You have mastered ${en}; the young ones watch your hands.`); },
  spare: T('Çekirdekten işe yarar bir parça daha çıktı.', 'The core gave one more useful piece.'),
  designEmpty: T('Taş boş kaldı; önce bir figür ya da çizgi ekle.', 'The stone is still empty; add a figure or a line first.'),
  designFirst: T('Önce kendi kabartmanı tasarla.', 'Design your own relief first.'),
  designLocked: T('Kabartma başladı; tasarım artık değiştirilemez.', 'The relief has begun; the design can no longer be changed.'),
  slabDesign: T('Önce kendi kabartmanı tasarla; levhaya onu işleyeceksin.', 'Design your own relief first; that is what you will carve on the slab.'),
  house: {
    none: T('Henüz bir ev yerin yok. Köyün kenarındaki işaretli yerlerden birini seç.', 'You have no house site yet. Choose one of the marked places at the edge of the village.'),
    already: T('Kendi evini kurmaya çoktan başladın.', 'You have already begun a house of your own.'),
    noPlot: T('Buraya ev kurulmaz; işaretli yerlerden birini seç.', 'No house can stand here; choose one of the marked places.'),
    noShape: T('Evini yuvarlak, oval ya da dörtgen kurabilirsin.', 'Your house can be round, oval or rectangular.'),
    done: T('Evin ayakta; yapı işi kalmadı.', 'Your house is standing; there is no building left to do.'),
    material: T('Bu aşamanın malzemesi eksik. Önce eksikleri ev yerine taşı.', 'Material for this stage is missing. Bring it to the site first.'),
    notNeeded: (id) => T(`Bu aşamada ${lc(name(id).tr)} gerekmiyor.`, `This stage needs no ${lce(name(id).en)}.`),
    plenty: (id) => T(`Ev yerinde yeterince ${lc(name(id).tr)} var.`, `There is enough ${lce(name(id).en)} at the site.`),
    haveNone: (id) => T(`Ne üzerinde ne de depoda ${lc(name(id).tr)} var.`, `There is no ${lce(name(id).en)} in your pack or in the store.`),
    lacks: (id, n) => T(`Bunun için ${n} ${lc(name(id).tr)} gerekiyor; üzerindekiler ve depodakiler sayılır.`, `This needs ${n} ${lce(name(id).en)}; what you carry and what is stored both count.`),
    dark: T('Yapı işi için gün ışığı gerekiyor.', 'Building needs daylight.'),
    storm: T('Fırtınada duvar örülmez.', 'No one builds in a storm.'),
    enough: T('Bugün evinde yeterince çalıştın. Yarın devam edersin.', 'You have worked enough on your house today. Go on tomorrow.'),
    notRoofed: T('Önce evin çatısı kapanmalı.', 'The roof must be closed first.'),
    furnished: T('Bu zaten evinde var.', 'Your house already has this.'),
    noFurniture: T('Böyle bir ev eşyası yok.', 'There is no such furnishing.'),
    started: T('Evinin yeri belli oldu. İlk iş, çukuru kazıp temeli döşemek.', 'The place of your house is chosen. First dig the pit and lay the footing.'),
    stage: [T('Çukur kazıldı, temel döşendi. Sıra taş duvarda.', 'The pit is dug and the footing laid. Now the stone wall.'), T('Duvar tamamlandı. Sıra direklerde.', 'The wall is complete. Now the posts.'), T('Direkler dikildi, kirişler bağlandı. Sıra çatıda.', 'The posts stand and the rafters are lashed. Now the roof.'), T('Evinin çatısı kapandı. Komşuların ilk ateşi seninle yakmaya geldi.', 'The roof of your house is closed. Your neighbours have come to light the first fire with you.')],
    furnish: (id) => T(`Evine eklendi: ${lc(furn(id).tr)}.`, `Added to your house: ${lce(furn(id).en)}.`),
    idle: (n) => T(`${n.tr} evinde çalışacaktı ama malzeme kalmamıştı.`, `${n.en} came to work on your house, but there was no material left.`),
  },
  snare: {
    noSnare: T('Üzerinde ilmik tuzak yok. İp ve düz daldan yapabilirsin.', 'You carry no snare. You can make one from cord and straight branches.'),
    near: T('Köye çok yakın; hayvanlar buraya sokulmaz. Biraz daha uzağa kur.', 'This is too close to the village; animals keep away. Set it farther out.'),
    place: T('Buraya tuzak kurulmaz.', 'No snare can be set here.'),
    full: (n) => T(`Kırda zaten ${n} tuzağın var. Önce birini topla.`, `You already have ${n} snares out. Take one in first.`),
    gone: T('Burada tuzak yok.', 'There is no snare here.'),
    empty: T('Tuzak boş; ilmiği düzelttin.', 'The snare is empty; you straightened the noose.'),
    reset: T('Tuzak boşa kapanmış; ilmiği yeniden kurdun.', 'The snare had sprung for nothing; you set the noose again.'),
  },
  news: {
    caught: T('Şafakta kırdan ses geldi; tuzağına bir hayvan düşmüş olabilir.', 'There was a stir in the scrub at dawn; something may be in your snare.'),
    robbed: T('Bir tilki tuzağındaki avı kapmış.', 'A fox has robbed your snare.'),
    worn: T('Kırdaki tuzaklarından birinin ipi çürüyüp dağılmış.', 'The cord of one of your snares has rotted and fallen apart.'),
    spoiled: T('Depodaki taze yiyeceğin bir kısmı bozulmuş. Kurutulan ve kabuklu olan dayanır.', 'Some of the fresh food in the store has gone bad. What is dried or in its shell will keep.'),
    mice: T('Nem ve fareler depodaki yiyeceğin bir kısmını götürmüş.', 'Damp and mice have taken some of the food in the store.'),
  },
  drive: {
    time: T('Sürek avına gün ışığında, 06.00 ile 15.00 arasında çıkılır.', 'A drive hunt sets out in daylight, between 06:00 and 15:00.'),
    wait: (n) => (n <= 1 ? T('Sürüler hâlâ ürkek. Yarın yeniden denenebilir.', 'The herds are still wary. It can be tried again tomorrow.') : T(`Sürüler ürktü. ${n} gün sonra yeniden denenebilir.`, `The herds have taken fright. It can be tried again in ${n} days.`)),
    bond: T('Sürek avı ortak iştir; topluluk sana biraz daha güvenmeli.', 'A drive hunt is shared work; the community must trust you a little more.'),
    helpers: T('Sürüyü sürmek için seni komşu sayan en az iki yetişkin gerekiyor.', 'Driving the herd needs at least two adults who count you as a neighbour.'),
    storm: T('Bu fırtınada sürek avına çıkılmaz.', 'No one goes on a drive hunt in this storm.'),
    notOn: T('Başlamış bir sürek avı yok.', 'No drive hunt is under way.'),
    none: T('Sürü yana kırılıp kaçtı. Kimse üzülmedi; dönüş yolunda hep birlikte güldünüz.', 'The herd broke away to the side. Nobody minded; you all laughed on the way home.'),
    done: (n) => T(`Sürek avı bitti: ${n} ceylan. Senin payın depoda, gerisi herkesin.`, `The drive is over: ${n} gazelle${n > 1 ? 's' : ''}. Your share is in the store, the rest is for everyone.`),
    meal: T('Akşam ortak sofra kuruldu; bugün kimse aç yatmayacak.', 'A shared meal is laid this evening; no one will go to bed hungry.'),
  },
};

export const OVER = {
  hunger: T('Açlık sessizce ağır bastı. Komşuların seni ateşin yanında andı.', 'Hunger quietly prevailed. Your neighbours remembered you beside the fire.'),
  thirst: T('Su çok uzakta kaldı. Bozkır seni usulca içine aldı.', 'The water was too far away. The plateau took you in gently.'),
  cold: T('Soğuk usulca uykuya çağırdı. Üzerine postlar örttüler.', 'The cold called you softly to sleep. They covered you with furs.'),
  heat: T('Güneş o gün her şeyden güçlüydü. Seni gölgeye taşıdılar.', 'The sun was stronger than all else that day. They carried you into the shade.'),
  animal: T('Bozkır bazen ağır bir bedel ister. Avcılar seni eve taşıdı.', 'Sometimes the plateau asks a heavy price. The hunters carried you home.'),
  exhaustion: T('Bedenin daha fazla dayanamadı. Komşuların yanı başındaydı.', 'Your body could bear no more. Your neighbours were at your side.'),
  injury: T('Yaran iyileşmedi. Hikâyen ateş başında anlatılacak.', 'Your wound did not heal. Your story will be told by the fire.'),
};

/** v0.4: the other settlements and the road. Turkish case endings are written out, never glued on */
const PLACE = {
  home: { n: 'Göbeklitepe', to: "Göbeklitepe'ye", at: "Göbeklitepe'de", from: "Göbeklitepe'den", en: 'Göbeklitepe' },
  karahantepe: { n: 'Karahantepe', to: "Karahantepe'ye", at: "Karahantepe'de", from: "Karahantepe'den", en: 'Karahantepe' },
  sayburc: { n: 'Sayburç', to: "Sayburç'a", at: "Sayburç'ta", from: "Sayburç'tan", en: 'Sayburç' },
  cakmaktepe: { n: 'Çakmaktepe', to: "Çakmaktepe'ye", at: "Çakmaktepe'de", from: "Çakmaktepe'den", en: 'Çakmaktepe' },
};
const clock = (h) => [`${String(h).padStart(2, '0')}.00`, `${String(h).padStart(2, '0')}:00`];
const listed = (items, l) => Object.entries(items).map(([id, n]) => `${n} ${l === 'tr' ? lc(name(id).tr) : lce(name(id).en)}`).join(', ');
export const NET = {
  onRoad: T('Şu an yoldasın.', 'You are on the road just now.'),
  notOnRoad: T('Yola çıkmış değilsin.', 'You are not on a journey.'),
  onlyHome: T('Bu iş kendi köyünde yapılır.', 'This is work for your own village.'),
  storeHome: T('Depo köyde kaldı; burada yalnızca taşıdıkların var.', 'The store is back home; here you only have what you carry.'),
  notHere: (n) => T(`${n.tr} burada değil.`, `${n.en} is not here.`),
  noWork: T('Başka ocağın insanından iş istenmez.', 'One does not ask people of another hearth to work.'),
  hostFire: T('Bu ateşe ev sahipleri bakıyor; zaten yanıyor.', 'Your hosts look after this fire; it is already burning.'),
  hostsCarry: T('Taşıyamadığın parçaları ev sahiplerin aldı; akşam sofrasına konacak.', 'Your hosts took the parts you could not carry; they will be on the table tonight.'),
  // setting out
  noPlace: T('Böyle bir yerin yolunu bilmiyorsun.', 'You do not know the way to such a place.'),
  sameHere: T('Zaten buradasın.', 'You are already here.'),
  homeFirst: T('Buradan bildiğin tek yol eve dönen yol.', 'The only road you know from here leads home.'),
  dark: T('Yola karanlıkta çıkılmaz. Gün ağarmasını bekle.', 'No one sets out in the dark. Wait for first light.'),
  late: T('Yola çıkmak için geç oldu. Yarın gün ağarınca çık.', 'It is too late to set out. Go tomorrow at first light.'),
  storm: T('Bu fırtınada yola çıkılmaz.', 'No one sets out in this storm.'),
  tired: T('Bu yol için fazla yorgunsun; önce uyu.', 'You are too tired for this road; sleep first.'),
  weak: T('Bu yol için gücün yetmez; önce iyileş.', 'You are not strong enough for this road; recover first.'),
  heavy: T('Yükün çok ağır; yola çıkmadan bir kısmını bırak.', 'Your load is too heavy; leave some of it before you set out.'),
  companion: (n) => T(`${n.tr} şu an seninle gelemez.`, `${n.en} cannot come with you just now.`),
  // on the way
  noEvent: T('Şu an verilecek bir karar yok.', 'There is nothing to decide just now.'),
  noChoice: T('Böyle bir seçenek yok.', 'There is no such choice.'),
  lacks: (id, n) => (n > 1 ? T(`Bunun için ${n} ${lc(name(id).tr)} gerekiyor.`, `This needs ${n} of these: ${lce(name(id).en)}.`) : R.noSuch(id)),
  noFood: T('Yanında paylaşacak yiyecek yok.', 'You carry no food to share.'),
  // arriving
  welcome: {
    karahantepe: [T('Seni taş basamakların başında karşıladılar, su uzattılar.', 'They met you at the head of the stone steps and held out water.'), T('Yolunu gözleyenler vardı; ateşin başında yerin hazır.', 'Some had been watching the road for you; your place by the fire is ready.')],
    sayburc: [T('Çocuklar seni uzaktan gördü; köye varmadan suyun hazırdı.', 'The children saw you from afar; there was water for you before you reached the houses.'), T('Adını hatırladılar ve seni doğruca ocağa götürdüler.', 'They remembered your name and led you straight to the hearth.')],
    cakmaktepe: [T('Yaşlı bir avcı yükünü omzundan aldı, sana su verdi.', 'An old hunter lifted the load from your shoulder and gave you water.'), T('Az konuştular, çok yer açtılar. Burada artık yabancı değilsin.', 'They said little and made much room. You are no stranger here any more.')],
    home: [T('Ocağın dumanını uzaktan gördün. Evdesin.', 'You saw the smoke of the hearth from afar. You are home.'), T('Birlikte çıktınız, birlikte döndünüz. Köy sizi bekliyordu.', 'You left together and came back together. The village was waiting for you.')],
  },
  kept: T('Sen yokken ocağa ve depoya komşuların baktı.', 'While you were away your neighbours looked after the hearth and the store.'),
  // ties; index = tier
  tierUp: [null, (id) => T(`${PLACE[id].n} seni artık konuğu sayıyor.`, `${PLACE[id].en} counts you as a guest now.`), (id) => T(`${PLACE[id].n} ile aranızda dostluk kuruldu.`, `There is friendship now between you and ${PLACE[id].en}.`), (id) => T(`${PLACE[id].n} artık kardeş ocağınız.`, `${PLACE[id].en} is a sister hearth now.`)],
  // the hosts' table
  meal: {
    place: T('Bu sofra konuk olduğun yerde kurulur.', 'This table is laid where you are a guest.'),
    time: T('Sofra akşam, 17.00 ile 23.00 arasında kurulur.', 'The table is laid in the evening, between 17:00 and 23:00.'),
    done: T('Bu akşam onların sofrasına oturdun bile.', 'You have already eaten at their table this evening.'),
    tier: T('Seni henüz pek tanımıyorlar. Biraz sohbet, küçük bir armağan işe yarar.', 'They hardly know you yet. Some talk and a small gift would help.'),
  },
  // rites of the other places
  rite: {
    unknown: R.unknownRite,
    place: (id) => T(`Bu yalnızca ${PLACE[id].at} yapılır.`, `This is done only at ${PLACE[id].en}.`),
    tier: T('Bunu konuklarıyla paylaşıyorlar; seni biraz daha tanımaları gerek.', 'They share this with their guests; they need to know you a little better.'),
    time: (a, b) => T(`Bunun vakti ${clock(a)[0]} ile ${clock(b)[0]} arasıdır.`, `The time for this is between ${clock(a)[1]} and ${clock(b)[1]}.`),
    done: T('Bunu bugün birlikte yaptınız. Yarın yine katılabilirsin.', 'You have done this together today. You may join again tomorrow.'),
    storm: T('Fırtına dinmeden bu yapılmaz.', 'This has to wait until the storm has passed.'),
  },
  learned: {
    face: T('Taşa insan yüzü vermeyi öğrendin. Kendi kabartmanda da kullanabilirsin.', 'You have learned to give stone a human face. You can use it in your own relief.'),
    tale: T('Evde anlatılacak yeni bir hikâyen var.', 'You have a new story to tell at home.'),
    patience: T('Avcıların beklemesini öğrendin; tuzakların ve sürek avın daha iyi gidecek.', 'You have learned how the hunters wait; your snares and the drive hunt will go better.'),
  },
  // guests at home
  visitor: {
    come: (n, id) => T(`${n.tr}, ${PLACE[id].from} seni görmeye geldi.`, `${n.en} has come from ${PLACE[id].en} to see you.`),
    go: (n, id) => T(`${n.tr} vedalaştı, ${PLACE[id].to} dönüyor.`, `${n.en} has said goodbye and is walking back to ${PLACE[id].en}.`),
    gift: (n, items) => T(`${n.tr} sana armağan getirmiş: ${listed(items, 'tr')}.`, `${n.en} has brought you a gift: ${listed(items, 'en')}.`),
    left: (n, items) => T(`${n.tr} armağanını depoya bırakmış: ${listed(items, 'tr')}.`, `${n.en} has left a gift in the store: ${listed(items, 'en')}.`),
  },
  raising: (n) => (n > 1 ? T('Komşu ocaklardan gelenler de iplere asıldı.', 'People from the neighbouring hearths pulled on the ropes too.') : T('Komşu ocaktan gelenler de iplere asıldı.', 'People from the neighbouring hearth pulled on the ropes too.')),
};

/** v0.5: the wheel of the year */
export const YEAR_TEXT = {
  notYet: (n) => (n <= 1 ? T('Mevsim yarın dönüyor.', 'The season turns tomorrow.') : T(`Mevsimin dönmesine ${n} gün var.`, `The season turns in ${n} days.`)),
  away: T('Mevsim dönüyor. Yeni mevsim evde, kendi ocağının başında karşılanır.', 'The season is turning. A new season is met at home, by your own hearth.'),
  noChild: T('Yaşam ancak öğrettiğin çocuklardan biriyle sürebilir.', 'Life can only go on with one of the children you have taught.'),
  notNow: T('Bu, yıl tamamlandığında, yeni mevsimin ilk günü kararlaştırılır.', 'This is decided when the year has come full circle, on the first day of the new season.'),
  news: {
    summer: T('Otlar sararıyor, rüzgâr ısındı. Yarın yaza dönüyor.', 'The grass is yellowing and the wind has warmed. Tomorrow turns to summer.'),
    autumn: T('Gölgeler uzadı, sürüler kıpırdanıyor. Yarın sonbahara dönüyor.', 'The shadows are longer and the herds are restless. Tomorrow turns to autumn.'),
    winter: T('Kuzeyden soğuk kokusu geliyor. Yarın kışa dönüyor; depona ve odununa bir daha bak.', 'The north smells of cold. Tomorrow turns to winter; look over your store and your wood once more.'),
    spring: T('Buzun altından su sesi geliyor. Yarın ilkbahara dönüyor.', 'Water is moving under the ice. Tomorrow turns to spring.'),
    shattered: T('Deneme yerindeki olgun başaklar dağılmış, taneler toprağa dökülmüş.', 'The ripe ears on the trial plot have fallen apart and dropped their grain.'),
  },
  trial: {
    dark: T('Bu iş için gün ışığı gerekiyor.', 'This needs daylight.'),
    storm: T('Fırtına dinmeden toprakla uğraşılmaz.', 'No one works the ground until the storm has passed.'),
    noSeed: (n) => T(`En az ${n} ayrılmış tohum gerekiyor. Yabani siyezin en dolgun başaklarını öğütme taşının başında ayır.`, `You need at least ${n} picked seeds. Pick out the fullest ears of wild einkorn at the grinding stone.`),
    when: {
      summer: T('Toprak taş gibi, yağmur yok. Tohum sonbahar yağmurunu bekler.', 'The ground is like stone and there is no rain. Seed waits for the autumn rains.'),
      winter: T('Toprak donmuş. Tohum sonbaharda ya da ilkbaharda atılır.', 'The ground is frozen. Seed goes in during autumn or spring.'),
    },
    tended: T('Bugün ot ayıkladın, kuşları kovdun. Yarın yine bakarsın.', 'You have weeded and chased off the birds today. Look again tomorrow.'),
    opened: T('Birkaç adımlık yeri taştan ve ottan arındırdın. Toprak kara ve gevşek.', 'You have cleared a few steps of ground of stones and grass. The earth is dark and loose.'),
    sown: {
      autumn: T('Tohumu yağmurdan önce toprağa verdin. Kışı toprağın altında geçirecek.', 'You gave the seed to the earth before the rains. It will spend the winter below.'),
      spring: T('Tohumu geç de olsa toprağa verdin. Yağmur yeterse seyrek çıkar.', 'You gave the seed to the earth, late as it is. If the rain lasts, it will come up thin.'),
    },
    tend: {
      sown: T('Toprağın üstüne diken serdin; kuşlar eşeleyemez.', 'You spread thorns over the ground so that the birds cannot scratch.'),
      sprout: T('Filizlerin üstünden karı araladın, ezilenleri doğrulttun.', 'You eased the snow off the shoots and set the crushed ones upright.'),
      green: T('Aralarındaki otu yoldun, ceylan izlerinin önüne taş dizdin.', 'You pulled the weeds between them and set stones across the gazelle tracks.'),
    },
    reaped: T('Başakları avucunun içinde topladın. Yarısı eline gelmeden dağıldı.', 'You gathered the ears into your palm. Half of them fell apart before you had them.'),
  },
};

export const DREAMS = [
  { id: 'gazelle', ...T('Düşünde ceylanlarla birlikte koştun; hiçbiri senden kaçmadı.', 'You dreamed of running with the gazelles; none of them fled from you.') },
  { id: 'stone', ...T('Düşünde taş nefes alıyordu.', 'In your dream the stone was breathing.') },
  { id: 'water', ...T('Düşünde kaynaktan göle kadar suyun yolunu yürüdün.', 'You dreamed of walking the path of the water from the spring to the lake.') },
  { id: 'birds', ...T('Düşünde akbabalar bir ismi göğe taşıdı.', 'In your dream vultures carried a name into the sky.') },
  { id: 'fire', ...T('Düşünde ocağın başında tanımadığın yaşlılar oturuyordu; sana yer açtılar.', 'You dreamed of elders you did not know sitting at the hearth; they made room for you.') },
  { id: 'snow', ...T('Düşünde karın altında yeşil başaklar bekliyordu.', 'You dreamed of green ears waiting beneath the snow.') },
  { id: 'fox', ...T('Düşünde bir tilki sana evin yolunu gösterdi.', 'You dreamed that a fox showed you the way home.') },
  { id: 'stars', ...T('Düşünde yıldızlar taşın üzerindeki oyuklara doldu.', 'In your dream the stars filled the hollows in the stone.') },
];
