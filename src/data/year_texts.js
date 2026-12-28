// Texts of v0.5 "Yılın çarkı": knowledge stones, tasks, the turn of the seasons, the next generation, what the later children tell.
// Facts are paraphrased from the pages in docs/ARASTIRMA.md, section 10.
const T = (tr, en) => ({ tr, en });
export const YEAR_LINK = {
  granary: 'https://doi.org/10.1073/pnas.0812764106',
  ohalo: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4511808',
  fuller: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4035951',
  buildingE: 'https://www.wikipedia.org/wiki/File:Urfa_G%C3%B6beklitepe_Building_E_sept_2019_5284.jpg',
  totem: 'https://www.dainst.blog/the-tepe-telegrams/2017/03/01/the-gobekli-tepe-totem-pole/',
  cereal: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6493732/',
};
export const YEAR_SOURCES = [
  { label: 'Kuijt, I., Finlayson, B. (2009). Evidence for food storage and predomestication granaries 11,000 years ago in the Jordan Valley. PNAS', url: YEAR_LINK.granary },
  { label: 'Snir, A. et al. (2015). The origin of cultivation and proto-weeds, long before Neolithic farming. PLOS ONE', url: YEAR_LINK.ohalo },
  { label: 'Fuller, D. Q. et al. (2014). Convergent evolution and parallelism in plant domestication revealed by an expanding archaeological record. PNAS', url: YEAR_LINK.fuller },
  { label: 'Göbeklitepe, Building E: fotoğraf ve açıklama, Wikimedia Commons', url: YEAR_LINK.buildingE },
  { label: 'DAI, The Tepe Telegrams (2017): The Göbekli Tepe totem pole', url: YEAR_LINK.totem },
];
const GT = T('Göbeklitepe', 'Göbekli Tepe');

export const YEAR_KNOWLEDGE = {
  seasons_round: {
    title: T('Yılın ritmi', 'The rhythm of the year'),
    text: T('Göbeklitepe\'deki hayvan kemikleri, ceylanın en çok yaz ortası ile sonbahar arasında avlandığını düşündürüyor. Araştırmacılar, kalabalık iş şölenlerinin de bu bereketli aylara denk geldiğini öneriyor. Yılın geri kalanında tepede kaç kişinin yaşadığı açık bir soru. Oyundaki altı günlük mevsimler ve aradaki haftalar yalnızca bir anlatım kolaylığı.',
      'Animal bones at Göbekli Tepe suggest that gazelles were hunted mostly between midsummer and autumn. Researchers propose that large work feasts fell in the same months of plenty. How many people lived on the hill for the rest of the year is an open question. The six-day seasons of this game, and the weeks told between them, are only a way of telling.'),
    evidence: 'debated', site: GT, source: 'Dietrich ve diğerleri 2019, PLOS ONE', sourceUrl: YEAR_LINK.cereal,
  },
  granaries: {
    title: T('Tahıldan önce ambar', 'Granaries before farming'),
    text: T('Ürdün Vadisi\'ndeki Dhra\' yerleşiminde, yaklaşık 11.300 yıl önce, yuvarlak kerpiç ambarlar kurulmuş. Tabanları yerden yüksek; böylece nem ve fareler uzak kalıyor. İçlerinden birinde arpa kavuzunun izi bulundu. Yani insanlar tahılı evcilleştirmeden önce saklamayı öğrenmişti. Göbeklitepe\'de böyle bir ambar bilinmiyor; oyundaki depo çukurları ve kurutma çatkıları canlandırmadır.',
      'At Dhra\' in the Jordan Valley, some 11,300 years ago, people built round granaries with mud walls. Their floors were raised, which kept out damp and mice. One of them held traces of barley husk. So people had learned to store grain before they domesticated it. No such granary is known at Göbekli Tepe; the storage pits and drying frames of this game are a reconstruction.'),
    evidence: 'strong', site: T('Dhra\', Ürdün', 'Dhra\', Jordan'), source: 'Kuijt ve Finlayson 2009, PNAS', sourceUrl: YEAR_LINK.granary,
  },
  first_sowing: {
    title: T('Ekmeyi kim denedi?', 'Who first tried sowing?'),
    text: T('Celile Gölü kıyısındaki Ohalo II kampında, 23.000 yıl önce, yabani tahıl tohumları tarla otlarıyla yan yana bulundu. Kazıyı yayımlayanlar bunu küçük bir ekim denemesi sayıyor, ama denemenin sürdüğünü gösteren bir iz yok. Göbeklitepe\'den bilinen tahıl ise yabani. Senin birkaç adımlık yerin de böyle bir deneme: akla yatkın, kanıtsız.',
      'At the camp of Ohalo II by the Sea of Galilee, 23,000 years ago, seeds of wild cereals lay beside the weeds that follow tilled ground. Its excavators read this as a small trial of sowing, yet nothing shows that it was carried on. The cereals known from Göbekli Tepe are wild. Your few steps of cleared ground are a trial of the same kind: plausible, and unproven.'),
    evidence: 'debated', site: T('Ohalo II, Celile Gölü', 'Ohalo II, Sea of Galilee'), source: 'Snir ve diğerleri 2015, PLOS ONE', sourceUrl: YEAR_LINK.ohalo,
  },
  shattering: {
    title: T('Dağılan başak', 'The ear that falls apart'),
    text: T('Yabani siyezin başağı olgunlaşınca dağılır; bitki kendini böyle eker. İnsanlar tanesini bırakmayan başakları farkına varmadan seçti ve sonunda elle ekilmeden çoğalamayan bir bitki ortaya çıktı. Arkeolojik kayıtlar bu değişimin yüzyıllar, hatta binlerce yıl sürdüğünü gösteriyor. Hiç kimse başını ve sonunu bir ömürde görmedi. Bu oyunda da göremezsin.',
      'When an ear of wild einkorn ripens it falls apart, and so the plant sows itself. Without meaning to, people favoured the ears that held on to their grain, until there was a plant that could no longer spread without human hands. The archaeological record shows that this took centuries, even millennia. Nobody saw its beginning and its end in one lifetime. Nor will you in this game.'),
    evidence: 'strong', site: T('Güneybatı Asya', 'South-west Asia'), source: 'Fuller ve diğerleri 2014, PNAS', sourceUrl: YEAR_LINK.fuller,
  },
  building_e: {
    title: T('E Yapısı: kaya taban', 'Building E: a floor of living rock'),
    text: T('Göbeklitepe\'nin kenarında duvarları yok olmuş bir yapı var. Geriye özenle düzleştirilmiş kireç taşı bir taban ve ana kayadan bırakılmış iki kaide kalmış. C ve D yapıları kazılınca bunların iki büyük orta taşın yuvası olduğu anlaşıldı. Kuzeyinde kayaya oyulmuş iki büyük çukur, belki sarnıç, duruyor. Oyundaki duvar, seki ve su töreni canlandırmadır.',
      'At the edge of Göbekli Tepe lies a building whose walls are gone. What remains is a carefully smoothed limestone floor and two pedestals left standing from the bedrock. Once Buildings C and D had been dug, it became clear that these once held two great central stones. North of it are two large pits cut into the rock, perhaps cisterns. The wall, the bench and the rite with water in this game are a reconstruction.'),
    evidence: 'strong', site: GT, source: 'Wikimedia Commons, kazı açıklaması', sourceUrl: YEAR_LINK.buildingE,
  },
  trough_rooms: {
    title: T('Öğüten odalar', 'Rooms for grinding'),
    text: T('Göbeklitepe\'de 7.000\'den fazla öğütme ve ezme aleti incelendi. Dağılımları, yemek hazırlığını büyük taşlı yapılardan çok dörtgen odalara bağlıyor. Bazı odalarda kireç taşından oyulmuş kocaman tekneler de duruyordu. Bu odaların çoğu oyunun geçtiği zamandan birkaç yüzyıl genç. Araştırmacılar burada, ortak iş için toplanan kalabalığın doyurulduğunu öneriyor.',
      'More than 7,000 tools for grinding and pounding from Göbekli Tepe have been studied. Where they lay ties the making of food to the rectangular rooms rather than to the buildings with the great pillars. Some rooms also held huge vessels carved from limestone. Most of these rooms are a few centuries younger than this game. Researchers propose that crowds who came to work together were fed here.'),
    evidence: 'strong', site: GT, source: 'Dietrich ve diğerleri 2019, PLOS ONE', sourceUrl: YEAR_LINK.cereal,
  },
  totem_pole: {
    title: T('Duvardaki direk', 'The pole in the wall'),
    text: T('2010\'da dörtgen bir odanın kuzeydoğu duvarından 1,92 metrelik oyma bir taş direk çıktı. Üst üste binmiş canlılar taşıyor; bir tanesi bir insan başını tutuyor gibi. Direk duvarın içine örülmüştü, odadaki kimse onu göremezdi. Neden saklandığını bilmiyoruz. Oyunda bir yüzü açıkta duruyor, çünkü görünmeyen bir şeyi gösterebilmenin başka yolu yok.',
      'In 2010 a carved stone pole, 1.92 metres long, came out of the north-eastern wall of a rectangular room. It bears figures one above the other, and one of them seems to hold a human head. The pole had been built into the wall, where nobody in the room could see it. Why it was hidden is unknown. In this game one side is left open, since there is no other way to show what was not seen.'),
    evidence: 'strong', site: GT, source: 'DAI, Tepe Telegrams 2017', sourceUrl: YEAR_LINK.totem,
  },
};

export const YEAR_TASKS = {
  stock_wood: { title: T('Kışa odun yığ', 'Stack wood for winter'), hint: T('Topladığın odundan beş tanesini depo çukurlarına bırak. Kış haftaları depodaki odunla ısınır.', 'Put five pieces of wood into the storage pits. The weeks of winter are warmed from the store.') },
  dry_food: { title: T('Kışlık kurut', 'Dry food for winter'), hint: T('Deri yerindeki çatkılarda iki parti et ya da alıç kurut. Taze olan bozulur, kuruyan kalır.', 'Dry two batches of meat or hawthorn at the hide frames. Fresh food spoils, dried food stays.') },
  sow_trial: { title: T('Toprağa tohum ver', 'Give seed to the ground'), hint: T('Köyün güneydoğusunda taşla çevrili küçük yere git; önce aç, sonra ayırdığın tohumu serp.', 'Go to the small stone-ringed spot south-east of the village. Clear it first, then scatter the seed you have picked.') },
  tend_trial: { title: T('Deneme yerine bak', 'Look after the trial plot'), hint: T('Ot ayıkla, kuşları kov. Başaklar olgunsa dağılmadan topla.', 'Pull the weeds and chase off the birds. If the ears are ripe, gather them before they fall apart.') },
};

/** the turn: weeks = what the time between was like, ahead = what comes. Keyed by the season that begins */
export const TURN_TEXT = {
  summer: { title: T('Yaz geldi', 'Summer has come'), weeks: T('Otlar diz boyunu geçti, sonra sarardı. Turnalar kuzeye gitti. Her sabah gölge biraz daha kısa, dere biraz daha ince.', 'The grass rose past the knee and then turned yellow. The cranes went north. Every morning the shade was a little shorter and the stream a little thinner.'),
    ahead: T('Başaklar olgun, ama yağmur yok ve su iki kat çabuk tükenir. Tulumunu doldur, öğleni gölgede geçir.', 'The ears are ripe, but there is no rain and water runs out twice as fast. Fill your waterskin and spend noon in the shade.') },
  autumn: { title: T('Sonbahar geldi', 'Autumn has come'), weeks: T('Son başaklar elden geçti, sıcak kırıldı. Bir gece rüzgâr yön değiştirdi, sabah havada yaprak kokusu vardı.', 'The last ears passed through everyone\'s hands and the heat broke. One night the wind turned, and in the morning the air smelled of leaves.'),
    ahead: T('Badem, menengiç ve alıç dallarda. Altı gün sonra kış: et ve yemiş kurut, odun yığ, pelerinini dik.', 'Almonds, pistachios and hawthorn hang ripe. Winter is six days away: dry meat and fruit, stack wood, sew your cloak.') },
  winter: { title: T('Kış geldi', 'Winter has come'), weeks: T('Sürüler güneye indi, son kuşlar da gitti. İlk karda herkes damını elden geçirdi, ocaklar gündüz de yanık kaldı.', 'The herds moved south and the last birds left. At the first snow everyone went over the roofs, and the hearths burned by day as well.'),
    ahead: T('Geceler sıfırın altında, toplayacak pek bir şey yok. Bundan sonrası depondakiler, ateş ve birbirinize ne kadar yakın durduğunuz.', 'Nights fall below freezing and there is little to gather. From here on it is your store, the fire and how close you stay to one another.') },
  spring: { title: T('İlkbahar geldi', 'Spring has come'), weeks: T('En uzun haftalar bunlardı. Kar iki kez kapıyı örttü. Oma her gece başka bir hikâye anlattı, sonra bir sabah dereden ses geldi.', 'These were the longest weeks. Twice the snow covered the door. Every night Oma told another tale, and then one morning there was a sound from the stream.'),
    ahead: T('Dere dolu, sürüler dönüyor, her yer ot. Depo dibi göründüyse şimdi dolar.', 'The stream is full, the herds are returning and there are herbs everywhere. If you can see the bottom of the store, now it fills again.') },
};
/** a full year has gone round; the life may go on with one of the children */
export const HEIR_TEXT = {
  lead: T('Yıl başladığı yere döndü. Aynı yaşam sürebilir. Ya da yıllar geçer, öğrettiğin çocuklardan biri büyür ve ocağın başına o oturur.', 'The year has come back to where it began. This life can go on. Or the years pass, one of the children you taught grows up, and it is they who sit down by the hearth.'),
  keeps: T('Ev, taş ve köyün seni tanıması kalır. Eller, çocuğun öğrendiği kadarından başlar.', 'The house, the stone and your place among the people remain. The hands begin with as much as the child has learned.'),
  passed: T('Sekiz kış geçti. {n} artık senin boyunda, aletlerini senin tuttuğun gibi tutuyor.', 'Eight winters have passed. {n} is as tall as you were, and holds your tools the way you held them.'),
  wed: T('{n} bir sonbahar {p} gitti ve orada bir ocak kurdu. İki tepe artık akraba.', 'One autumn {n} went to {p} and made a hearth there. The two hills are kin now.'),
  small: T('Köyde yine iki çocuk koşuyor: {a} ile {b}. Onlara da biri öğretecek.', 'Two children run through the village again, {a} and {b}. Somebody will have to teach them, too.'),
  gone: T('Ocağın başında eksilenler var: {a}. Onların işini şimdi {b} sürdürüyor. Ötekilerin de saçına ak düştü.', 'Some are missing by the hearth: {a}. Their work is carried on by {b} now. The others have grey in their hair, too.'),
  goneOne: T('Ocağın başında {a} artık yok. Onun işini şimdi {b} sürdürüyor. Ötekilerin de saçına ak düştü.', '{a} no longer sits by the hearth. The work is carried on by {b} now. The others have grey in their hair, too.'),
  grey: T('Herkesin saçına biraz daha ak düştü.', 'Everybody has a little more grey in their hair.'),
  stone: { new: T('Diktiğiniz taş halkada duruyor, artık ona eskilerden biri diyorlar. Yanındaki yaşlı taş çatladı ve yerini boşalttı. Yenisini taş ocağından sen getireceksin.', 'The stone you raised stands in the ring, and people call it one of the old ones now. The aged stone beside it cracked and made room. You will bring the new one from the quarry.'),
    left: T('Yarım kalan taş hâlâ bekliyor. Onu bitirmek sana düştü.', 'The unfinished stone is still waiting. It falls to you to finish it.'),
    none: T('Halkadaki boş yer hâlâ boş. Belki o taşı sen dikersin.', 'The empty place in the ring is still empty. Perhaps you will be the one to raise that stone.') },
  /** touching a stone of an earlier generation */
  raised: { first: T('Bu taşı ilk gelen, köyle birlikte dikti.', 'The first to come raised this stone together with the village.'), by: T('Bu taşı {n} ve köy birlikte dikti.', '{n} and the village raised this stone together.') },
  morning: T('Bu sabah közü sen canlandırıyorsun.', 'This morning it is you who wakes the ember.'),
};
/** what the children of later generations tell; the first two have their own stories in villager_texts.js */
export const LATER_ABOUT = {
  // those who took over the work of somebody who is gone (data/kin.js)
  v1: [{ tier: 2, text: T('Bu yayı bana benden önceki avcı bıraktı. Kirişi üç kez değişti, ağacı hiç. Ben kaçıncı eliyim, bilmiyorum.', 'The hunter before me left me this bow. The string has been changed three times, the wood never. How many hands had it before mine, I do not know.') }],
  v2: [{ tier: 2, text: T('İlk ceylanımı kaçırdığımda kimse gülmedi. Meğer herkesinki kaçmış. Bunu bana söylemeleri iki yıl sürdü.', 'When I let my first gazelle get away, nobody laughed. It turned out everybody\'s first got away. It took them two years to tell me.') }],
  v3: [{ tier: 2, text: T('Bu sepetin dibi benden yaşlı, kenarı benim. Bir gün dibini de ben öreceğim, kenarını başkası.', 'The bottom of this basket is older than I am, the rim is mine. One day I will weave the bottom as well, and the rim will be somebody else\'s.') }],
  v4: [{ tier: 2, text: T('Hangi mantar yenir, bana iki kişi iki türlü öğretti. İkisi de hâlâ sağ olsaydı sorardım. Şimdilik ikisinin de yeme dediğini yemiyorum.', 'Two people taught me two different things about which mushroom to eat. If either were here, I would ask. For now I leave alone whatever either of them warned me of.') }],
  v5: [{ tier: 2, text: T('Ustam taşı dinlerdi, ben duymuyorum sandım. Sonra sustuğumu fark ettim. Taş o gün konuştu.', 'My teacher used to listen to the stone, and I thought I could not hear it. Then I noticed I had stopped talking. That was the day it spoke.') }],
  v6: [{ tier: 2, text: T('Gözüm eskisi kadar keskin değil, ama parmağım yalan söylemez. Kenarı pürüzlü bırakan genci karanlıkta bile bulurum.', 'My eyes are not what they were, but my finger does not lie. I can find the youngster who left a rough edge even in the dark.') }],
  v7: [{ tier: 2, text: T('Deriyi germeyi öğrenirken kışı üç kez üşüyerek geçirdim. Şimdi kim üşüse önce bana bakıyor, sonra gökyüzüne.', 'While I was learning to stretch a hide I froze through three winters. Now when anyone is cold they look at me first and at the sky second.') }],
  v8: [{ tier: 2, text: T('Bu öğütme taşının ortası benden önce çukurlaşmış. Avucumu koyunca oturuyor. Kimin avucu bu, diye soruyorum bazen una.', 'The hollow in this grinding stone was there before me. My palm fits into it. Whose palm is this, I sometimes ask the flour.') }],
  v9: [{ tier: 2, text: T('Hikâyeleri ben uydurmadım, bana emanet edildi. Bir yerini unutursam çocuklar düzeltiyor. Demek emanet onlara geçmiş bile.', 'I did not make up these stories, they were left in my keeping. When I forget a part, the children correct me. So they are keeping them already.') }],
  v10: [{ tier: 2, text: T('Ateş hiç sönmedi diyorlar. Söndü. Bir gece, bir kez. Komşudan köz getirdim, sabaha kadar kimseye söylemedim. Şimdi sen de biliyorsun.', 'They say this fire has never gone out. It has. One night, once. I fetched an ember from next door and told nobody until morning. Now you know, too.') }],
  v11: [
    { tier: 2, text: T('Oma bana da iki çakıl verdi. Birini saklıyorum, birini kaybettim. Kaybettiğim hangisiydi? İkisi de aynıydı, o zaman kaybolan hangisi? Sen bilir misin?', 'Oma gave me two pebbles as well. I kept one and lost the other. Which one did I lose? They were just the same, so which one is gone? Do you know?') },
    { tier: 3, text: T('Bir zamanlar senin de küçük olduğunu söylediler. Sahi mi? Ben büyüyünce sen gene küçülecek misin? Sıra hep böyle mi dönüyor?', 'They say you were small once, too. Is that true? When I am big, will you be small again? Is that how the turns go?') },
  ],
  v12: [
    { tier: 2, text: T('Duvardaki mızrak kimin, biliyor musun? Herkesin! Boyum yetince benim de olacak. Bugün yetti sayılır. Yani taşın üstüne çıktım, ama kimse görmedi.', 'Do you know whose spear that is on the wall? Everyone\'s! Mine as well, once I am tall enough. Today I nearly was. Well, I stood on a stone, but nobody saw.') },
    { tier: 3, text: T('Kertenkeleleri ben de bırakıyorum, ama sen kimseye söyleme. Kimse öğretmedi, elim kendi kendine açılıyor. Eskiden burada bir çocuk daha varmış, onunki de açılırmış.', 'I let the lizards go, too, but do not tell anyone. Nobody taught me. My hand opens by itself. They say there was another child once whose hand did the same.') },
  ],
};
