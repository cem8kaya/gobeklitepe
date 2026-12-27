// All narrative and factual texts of the game. Pure data; the long v0.2 villager texts live in villager_texts.js and are merged in here.
// Text = {tr, en}. Research notes, corrections and links: docs/ARASTIRMA.md
//
// KNOWLEDGE[cardId]   {title, text, evidence, site, source, sourceUrl}
//                     evidence: 'strong' (dug up and published) | 'debated' (find is real, meaning is not settled) | 'reconstruction' (we imagined it)
// STORIES[]           {id, title, card, pages:[{text, scene, choices?:[{text, reply}]}]}
// VILLAGERS[id]       {role, desc, greet, about, barter, job?, ask, thanks}   shapes and family ties: villager_texts.js; ids k*, s*, c*: network_texts.js
// LESSON_TEXT, COMMUNITY_TIPS   re-exported from villager_texts.js
// SKILL_TEXT, HOUSE_TEXT, ROLE_HOUSE, DRIVE_TEXT, SNARE_TEXT, DESIGN_TEXT   (v0.3) re-exported from craft_texts.js, shapes described there
// PLACE_TEXT, JOURNEY_TEXT, RESIDENT_TEXT, AWAY_TEXT, VISITOR_TEXT, RITE_TEXT, STORY_LEOPARD_MAN   (v0.4) re-exported from network_texts.js, shapes described there.
//                     STORY_LEOPARD_MAN is not in STORIES: it must be learned at Sayburç before it can be told at home
// NPC_LINES[role]     {dawn, morning, noon, afternoon, evening, night, advice} arrays; NPC_LINES.season[s], .weather[w], .advice are shared by all
// TASK_TEXT[taskId]   {title, hint}
// RITUAL_TEXT[id]     {title, intro, how, done[], evidence, note}
// PHASE_TEXT[p]       {title, line}     SEASON_TEXT[s] {intro, hard}     ENDINGS[won|cause] {title, text}
// TIPS[], INTRO[]     Text              SOURCES[] {label, url}
import { VILLAGER_TEXTS } from './villager_texts.js';
export { LESSON_TEXT, COMMUNITY_TIPS } from './villager_texts.js';
import { RESIDENT_TEXT } from './network_texts.js';
export { PLACE_TEXT, JOURNEY_TEXT, RESIDENT_TEXT, AWAY_TEXT, VISITOR_TEXT, RITE_TEXT, STORY_LEOPARD_MAN } from './network_texts.js';
export { SKILL_TEXT, HOUSE_TEXT, ROLE_HOUSE, DRIVE_TEXT, SNARE_TEXT, DESIGN_TEXT } from './craft_texts.js';
import { YEAR_KNOWLEDGE, YEAR_TASKS, YEAR_SOURCES } from './year_texts.js';
export { TURN_TEXT, HEIR_TEXT, LATER_ABOUT } from './year_texts.js';
const T = (tr, en) => ({ tr, en });

const LINK = {
  project: 'https://www.dainst.blog/the-tepe-telegrams/the-research-project/',
  quarry: 'https://www.dainst.blog/the-tepe-telegrams/?p=347',
  beer: 'https://www.dainst.blog/the-tepe-telegrams/2016/04/24/out-for-a-beer-at-the-dawn-of-agriculture/',
  cranes: 'https://www.dainst.blog/the-tepe-telegrams/?p=1785',
  sky: 'https://www.dainst.blog/the-tepe-telegrams/2017/07/03/more-than-a-vulture-a-response-to-sweatman-and-tsikritsis/',
  clare: 'https://publications.dainst.org/journals/efb/article/view/2596/7095',
  cereal: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6493732/',
  crania: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5489262/',
  feasting: 'https://www.cambridge.org/core/journals/antiquity/article/role-of-cult-and-feasting-in-theemergence-of-neolithic-communities-new-evidence-from-gobekli-tepe-southeasternturkey/A1AA4FB20657599F859860D94CCD090E',
  sayburc: 'https://www.cambridge.org/core/product/3A35B54B3265C7224CB225FE70EBDD02/core-reader',
  bread: 'https://doi.org/10.1073/pnas.1801071115',
  karahan: 'https://tastepeler.org/en/settlements/karahantepe',
  face: 'https://www.trthaber.com/foto-galeri/karahantepede-12-bin-yil-oncesine-ait-insan-yuzlu-dikili-tas-bulundu/73912.html',
  finds2025: 'https://www.turkiyetoday.com/culture/new-neolithic-sculptures-uncovered-in-turkiyes-tas-tepeler-reshaping-early-human-hist-3210414',
  statue: 'https://archaeology.org/news/2025/09/29/life-size-human-statue-found-at-gobeklitepe/',
  cakmak: 'https://www.turkiyetoday.com/culture/gazelle-skulls-reveal-prehistoric-rituals-at-cakmaktepe-oldest-settlement-of-tas-tepe-3210508',
  sefer: 'https://arkeonews.net/an-8500-year-old-micro-carved-bead-and-a-10000-year-old-skull-room-reveal-sefertepes-hidden-symbolic-world/',
  dig2026: 'https://www.gzt.com/kultur/gobeklitepede-yeni-kazilarda-dortgen-planli-yapilar-bulundu-4250952',
  room2026: 'https://www.haberturk.com/yasam/karahantepe-de-gizemli-oda-da-yeni-kesif-beklentisi-3898917',
  expo2026: 'https://tr.euronews.com/2026/11/23/gobeklitepe-ve-karahantepeden-34-eser-ilk-kez-sergide',
  obsidian: 'https://www.livescience.com/19085-world-oldest-temple-tools-pilgrimage.html',
  boar: 'https://www.sci.news/archaeology/painted-wild-boar-statue-gobekli-tepe-12337.html',
  shells: 'https://doi.org/10.1016/j.jasrep.2023.104312',
  children: 'https://dergipark.org.tr/tr/pub/hoyuk/article/1544627',
  labour: 'https://www.dainst.blog/the-tepe-telegrams/?p=2366',
  kites: 'https://www.cambridge.org/core/product/B3950C679C1005BD08F97047DBED737F',
  traps: 'https://dergipark.org.tr/en/download/article-file/446698',
  chipped: 'https://www.dainst.blog/the-tepe-telegrams/?p=8217',
  lithics: 'https://www.dainst.blog/the-tepe-telegrams/2023/08/01/looking-at-stones-all-day-long-work-of-lithics-specialists-at-gobekli-tepe-by-thore-hubert/',
  birds: 'https://link.springer.com/article/10.1007/s12520-023-01841-1',
  roofs: 'https://www.degruyterbrill.com/document/doi/10.1515/opar-2022-0317/html',
  magazine: 'https://archaeology.org/issues/march-april-2024/features/discovering-a-new-neolithic-world/',
  cakmakSite: 'https://tastepeler.org/en/settlements/cakmaktepe',
  miyake: 'https://dergipark.org.tr/en/download/article-file/4726240',
  fifty: 'https://www.hurriyetdailynews.com/over-50-neolithic-structures-unearthed-in-sanliurfas-sayburc-settlement-213205',
};
const REGION = T('Taş Tepeler bölgesi', 'Taş Tepeler region');
const GT = T('Göbeklitepe', 'Göbeklitepe'), KT = T('Karahantepe', 'Karahantepe');

/* ------------------------------------------------------------------ knowledge cards */
export const KNOWLEDGE = {
  building_d: {
    title: T('Büyük yapı', 'The great building'),
    text: T('Göbeklitepe\'nin en iyi korunmuş büyük yapısı, D Yapısı. Ortasında, ana kayadan yontulmuş alçak kaidelerin üzerinde iki dev dikilitaş durur. Çevrelerinde daha küçük taşlardan bir halka var; şimdiye dek on bir tanesi ortaya çıktı. Bina MÖ 10. binyılın ortalarında kuruldu, sonra yüzyıllar boyunca onarıldı ve değiştirildi. Oyundaki büyük yapı bu plandan esinlenir; ölçüleri ve kabartmaları birebir değildir.',
      'Building D is the best preserved of the large buildings at Göbeklitepe. Two giant pillars stand at its centre on low pedestals cut from the bedrock. Smaller stones form a ring around them, eleven so far. It was founded around the middle of the 10th millennium BCE, then repaired and altered for centuries. The great building in the game borrows this plan, not its exact measurements or carvings.'),
    evidence: 'strong', site: GT, source: 'DAI, The Tepe Telegrams; Clare 2020', sourceUrl: LINK.project,
  },
  t_pillars: {
    title: T('T biçimli taşlar', 'The T-shaped stones'),
    text: T('Üstteki yatay parça başa, uzun gövde bedene benzer. Bazı taşların yanlarında kollar, karnın üzerinde birleşen eller ve belde bir kemer görülür. Bu yüzden en azından bir bölümünün insan biçimli varlıkları gösterdiği yaygın biçimde kabul edilir. Atalar mıydılar, hikâye kahramanları mı, yoksa yapının koruyucuları mı? Onları dikenler yazı bilmiyordu; cevap taşın içinde kaldı.',
      'The crossbar reads as a head and the long shaft as a body. Some stones have arms down their sides, hands meeting over the belly and a belt at the waist. That is why at least some of them are widely taken to show human-like beings. Ancestors, heroes of a story, guardians of the building? The people who raised them had no writing, and the stones keep the answer to themselves.'),
    evidence: 'strong', site: REGION, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.project,
  },
  central_pillars: {
    title: T('Ortadaki iki dev', 'The two giants in the middle'),
    text: T('D Yapısı\'nın ortasındaki iki taş yaklaşık 5,5 metre boyunda. Kazı ekibi her birinin ağırlığını 8 ila 10 ton olarak tahmin ediyor. Üzerlerinde kollar, eller, kemer ve hayvan postundan bir peştamal seçilir. Taşlardan birinin önünde bulunan küçük tilki kemikleri, oraya bir zamanlar gerçek bir post asılmış ya da bırakılmış olabileceğini düşündürüyor.',
      'The two stones in the middle of Building D are about 5.5 metres tall, and the excavators estimate 8 to 10 tonnes each. You can make out arms, hands, a belt and a loincloth of animal skin. Small fox bones found in front of one of them hint that a real pelt may once have hung there, or been laid at its foot.'),
    evidence: 'strong', site: GT, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.project,
  },
  bedrock_room: {
    title: T('Kayaya oyulmuş oda', 'The room cut into bedrock'),
    text: T('Karahantepe\'nin AB Yapısı neredeyse bütünüyle ana kayadan oyuldu: yaklaşık yedi metreye altı metre. Ustalar odayı boşaltırken on dikmeyi kayadan ayırmadan bıraktı; karşı duvardan da bir insan başı uzanıyor. Yüzeydeki kıvrımlı bir kanal odaya iner. Kazı ekibi burada bir sıvıyla tören yapıldığını düşünüyor. Oda kesin, tören ise güçlü ama kanıtlanmamış bir yorum.',
      'Structure AB at Karahantepe was cut almost entirely out of the bedrock, roughly seven metres by six. As they hollowed it, the carvers left ten pillars attached to the rock, and a human head leans out of the wall opposite. A winding channel runs down into the room. The excavators think a rite with some liquid took place here. The room is certain; the rite is a strong but unproven reading.'),
    evidence: 'strong', site: KT, source: 'Taş Tepeler Projesi', sourceUrl: LINK.karahan,
  },
  sayburc: {
    title: T('Sayburç\'taki sahne', 'The scene at Sayburç'),
    text: T('Taş bir sekinin ön yüzünde beş figür yan yana. Ortadaki adam iki leoparın arasında, yüzü odaya dönük. Yanda çömelmiş bir başkası, elinde yılan ya da çıngırak, bir boğayla karşı karşıya. Kazıyı yürüten Eylem Özdoğan bunu birbirine bağlanan bir anlatı olarak okuyor. Yapı MÖ 9. binyıldan; yani sahne 10 ila 11 bin yaşında, oyunun geçtiği zamandan da biraz genç. Hikâyenin kendisi kayıp.',
      'Five figures stand side by side along the face of a stone bench. The man in the middle faces the room between two leopards. Beside them another crouches before a bull, holding a snake or a rattle. The excavator, Eylem Özdoğan, reads it as one connected narrative. The building dates to the 9th millennium BCE, so the scene is ten to eleven thousand years old, a little younger than the time of this game. The story itself is lost.'),
    evidence: 'strong', site: T('Sayburç', 'Sayburç'), source: 'Özdoğan 2022, Antiquity', sourceUrl: LINK.sayburc,
  },
  quarry_t: {
    title: T('Taş ocağı', 'The quarry'),
    text: T('Bu platoda kireç taşı, aralarında doğal çatlaklar olan kalın tabakalar hâlinde yatar. Ustalar istedikleri biçimin çevresine çakmaktaşı kazmalarla kanal açar, sonra parçayı muhtemelen ağaç kaldıraç ve kamalarla alttan ayırırdı. Göbeklitepe\'nin batı kenarında, hiç kaldırılmamış yedi metrelik bir dikilitaş hâlâ yerinde duruyor. Ağırlığının 50 tona yaklaştığı tahmin ediliyor. Neden bırakıldığını bilmiyoruz.',
      'On this plateau the limestone lies in thick beds with natural seams between them. Carvers cut a channel around the shape they wanted with flint picks, then freed it from below, probably with wooden levers and wedges. On the western edge of Göbeklitepe a seven-metre pillar still lies where it was never lifted. It is thought to weigh about 50 tonnes. Why it was left there, nobody knows.'),
    evidence: 'strong', site: GT, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.quarry,
  },
  houses: {
    title: T('Evler', 'Houses'),
    text: T('Büyük yapılar yalnız değildi. Çakmaktepe\'de elli kadar konut sayıldı, hiçbirinin planı ötekine benzemiyor. Karahantepe\'de evleri andıran binalardan öğütme taşları, havanlar ve tekneler çıktı. Göbeklitepe\'nin yuvarlak ve oval küçük yapıları da büyük olasılıkla anıtlarla aynı çağdan; dörtgen planlar sonradan yaygınlaştı. Duvarlar gerçek; dal, saz ve topraktan çatılar, serili postlar ve kapı perdeleri ise bizim tamamladığımız kısım.',
      'The great buildings did not stand alone. About fifty dwellings have been counted at Çakmaktepe, no two with the same plan. House-like buildings at Karahantepe held grinding stones, mortars and troughs. The small round and oval structures at Göbeklitepe are probably as old as its monuments; rectangular plans became common later. The walls are real. The roofs of branches, reed and earth, the hides on the floor and the door curtains are our own completion.'),
    evidence: 'strong', site: REGION, source: 'Clare 2020; Türkiye Today, 2025', sourceUrl: LINK.clare,
  },
  hearth_life: {
    title: T('Ateşin çevresi', 'Around the fire'),
    text: T('Taş Tepeler\'deki evlerde ocaklar, fırınlar ve yemek hazırlanan köşeler bulunuyor. Çanak çömlek henüz yoktu; yemek közde, kızgın taşın üzerinde ya da içine ısıtılmış taş atılan kaplarda pişmiş olmalı. Buna karşılık bütün yerleşimin toplandığı tek bir ortak ocak, gece boyunca nöbetle korunan köz ve ateş başındaki hikâyeler oyunun kurgusudur. Akla yakın, ama kazılmış değil.',
      'Excavators find hearths, ovens and corners for preparing food in the houses of the Taş Tepeler sites. There was no pottery yet, so meals were probably cooked in embers, on hot stones, or in vessels heated with stones from the fire. One shared hearth for everybody, an ember guarded in turns through the night and tales around the flames belong to the game. Plausible, but nobody has dug them up.'),
    evidence: 'reconstruction', site: REGION, source: 'Türkiye Today, 2025', sourceUrl: LINK.finds2025,
  },
  trough: {
    title: T('Taş tekneler', 'Stone troughs'),
    text: T('Göbeklitepe\'de kireç taşından oyulmuş altı büyük tekne, kullanıldıkları yerde bulundu. En büyüğü 160 litreye kadar sıvı alıyor. İçlerinde su mu bekledi, tahıl mı ıslandı, bir içecek mi mayalandı, tartışma sürüyor. Bir ayrıntı daha: bu tekneler yerleşimin sonraki evresinden, yani oyunun geçtiği zamandan yüzyıllar sonrasından. Onları buraya biraz erken getirdik.',
      'Six large vessels carved from limestone were found at Göbeklitepe where they had been used. The biggest holds up to 160 litres. Whether they kept water, soaked grain or fermented a drink is still argued over. One more detail: they belong to a later phase of the settlement, centuries younger than the time of this game. We have brought them here a little early.'),
    evidence: 'strong', site: GT, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.beer,
  },
  storage: {
    title: T('Depolar', 'Storage'),
    text: T('Oyunda yiyeceğini ortak çukurlarda saklayabiliyorsun. Göbeklitepe\'de ise büyük bir depo ya da ambar henüz bulunmuş değil. Tahıl işleme taşlarını inceleyen araştırmacılar, öğütülen tahılın bekletilmeden, belki kalabalık yemekler için tüketildiğini düşünüyor. Sepetler ve deri torbalar iz bırakmadan çürür; bu yüzden küçük ölçekli saklamayı bütünüyle dışlayamayız. Bu çukurlar bir canlandırma.',
      'In the game you can keep food in shared pits. At Göbeklitepe no large store or silo has been identified so far. The researchers who studied the grinding stones think the grain was eaten soon after it was ground, perhaps at crowded meals. Baskets and hide bags rot without leaving a trace, so storage on a small scale cannot be ruled out. These pits are a reconstruction.'),
    evidence: 'reconstruction', site: GT, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  bread: {
    title: T('Tarımdan önce ekmek', 'Bread before farming'),
    text: T('Ürdün\'deki Shubayqa 1\'de, yaklaşık 14.400 yıl önce sönmüş bir ocakta ekmeğe benzer yanık kırıntılar bulundu. Demek ki hamur, ekili tarladan binlerce yıl daha eski. Göbeklitepe\'de tahılın bolca öğütüldüğünü biliyoruz, ama ele geçmiş bir ekmek parçası yok. Kızgın taşta pişen mayasız yufkamız olası bir yiyecek; tarifi bize ait.',
      'At Shubayqa 1 in Jordan, charred bread-like crumbs were found in a fireplace that went out about 14,400 years ago. Dough, then, is thousands of years older than the sown field. We know that grain was ground in quantity at Göbeklitepe, but no piece of bread has been recovered there. Our unleavened flatbread, baked on a hot stone, is a likely food. The recipe is ours.'),
    evidence: 'debated', site: T('Shubayqa 1, Ürdün', 'Shubayqa 1, Jordan'), source: 'Arranz-Otaegui et al. 2018, PNAS', sourceUrl: LINK.bread,
  },
  brew: {
    title: T('Mayalanmış içecek', 'The fermented drink'),
    text: T('Göbeklitepe\'nin taş teknelerindeki koyu kalıntılar, bira yapılırken oluşan kalsiyum oksalat için incelendi. İlk sonuçlar yalnızca kısmen olumluydu. Araştırmacılar da bunu ön bulgu saydı, sonradan yöntemin yeterince kesin olmadığını belirtti. Yani tahıldan mayalı bir içecek mümkün, ama kanıtlanmış değil. Kesin olan şu: su, tahıl ve birkaç sıcak gün bir araya gelince maya kimseye sormaz.',
      'Dark residues in the stone troughs of Göbeklitepe were tested for calcium oxalate, which forms when beer is brewed. The first results were only partly positive. The researchers called them preliminary and later admitted the method was not conclusive. A fermented grain drink is possible, then, but not proven. One thing is certain: when water, grain and a few warm days meet, yeast asks nobody for permission.'),
    evidence: 'debated', site: GT, source: 'DAI, The Tepe Telegrams; Dietrich et al. 2012', sourceUrl: LINK.beer,
  },
  grinding: {
    title: T('Öğütme taşları', 'Grinding stones'),
    text: T('Göbeklitepe\'de 7.268 öğütme aleti kayda geçti; neredeyse yarısı avuçla tutulan el taşları. Çoğu, yaklaşık iki kilometre ötedeki bir kaynaktan getirilen bazalt. Yüzeylerindeki aşınma izleri ve mikroskobik bitki kalıntıları tahıl öğütüldüğünü gösteriyor. Denemelerde bir kişi yarım kilo siyezi bir saatten kısa sürede un ve kırma hâline getirebildi. Sabah duyduğun o sürtünme sesi, yerleşimin gerçek sesi.',
      'A total of 7,268 grinding tools have been recorded at Göbeklitepe, nearly half of them handstones. They are basalt, brought from an outcrop about two kilometres away. Wear on their surfaces and microscopic plant remains show that they processed cereals. In experiments one person turned half a kilo of einkorn into meal in under an hour. That rasping you hear in the morning is a true sound of the settlement.'),
    evidence: 'strong', site: GT, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  gazelle: {
    title: T('Ceylan', 'Gazelle'),
    text: T('Taş Tepeler\'in baş avı ceylandı. Göbeklitepe\'deki kemikler, sürülerin bölgeden geçtiği yaz ortası ile sonbahar arasında büyük avlar yapıldığını gösteriyor. Hayvan yalnızca et demek değildi: Çakmaktepe\'de ortak bir yapının içinden, önce yakılmış, sonra özenle yerleştirilmiş en az otuz ceylan kafatası çıktı. Kafataslarının neden orada toplandığı henüz bilinmiyor.',
      'Gazelle was the chief quarry of the Taş Tepeler hunters. Bones from Göbeklitepe point to large hunts between midsummer and autumn, when the herds moved through the region. The animal meant more than meat. In a communal building at Çakmaktepe at least thirty gazelle skulls came to light, burnt first and then carefully placed. Why they were gathered there is not yet known.'),
    evidence: 'strong', site: T('Göbeklitepe, Çakmaktepe', 'Göbeklitepe, Çakmaktepe'), source: 'Dietrich et al. 2019; Türkiye Today, 2025', sourceUrl: LINK.cakmak,
  },
  flint: {
    title: T('Çakmaktaşı', 'Flint'),
    text: T('Metal yokken keskin olan her şey taştandı. Çakmaktaşı doğru açıyla vurulunca kenarı jilet kadar ince parçalara ayrılır: bıçak, ok ucu, kazıyıcı, delgi. Dikilitaşlar da bu taşla oyuldu; ocaklarda çakmaktaşı kazmalar kullanıldı. Çakmaktepe gibi yerleşimlerin yaşını kestirirken arkeologlar önce bu yontulmuş taşların biçimine bakıyor; küçücük bir ok ucu koca bir duvardan çok şey söyleyebiliyor.',
      'Before metal, everything sharp was stone. Struck at the right angle, flint splits into pieces with an edge as thin as a razor: knives, arrowheads, scrapers, drills. The great pillars were carved with it too, for flint picks were used in the quarries. When archaeologists first try to judge the age of a site such as Çakmaktepe, they look at the shapes of these chipped stones. A small arrowhead can say more than a long wall.'),
    evidence: 'strong', site: REGION, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.quarry,
  },
  obsidian: {
    title: T('Uzaktan gelen cam', 'Glass from far away'),
    text: T('Obsidyen, yani volkan camı, bu platoda bulunmaz. Göbeklitepe\'den yaklaşık 130 obsidyen parçasının kimyası incelendi. Bazıları Van Gölü çevresinden, bazıları 500 kilometre kadar uzaktaki Kapadokya\'dan geliyor. Bu, birinin bütün yolu tek başına yürüdüğü anlamına gelmez; taş elden ele, armağan ya da takasla da gezmiş olabilir. Kesin olan, insanların birbirinden haberdar olduğu.',
      'Obsidian, volcanic glass, does not occur on this plateau. The chemistry of about 130 obsidian pieces from Göbeklitepe has been studied. Some came from around Lake Van, others from Cappadocia, some 500 kilometres away. That does not mean anyone walked the whole road alone. A stone can travel from hand to hand, as a gift or in exchange. What is certain is that these people knew of one another.'),
    evidence: 'strong', site: GT, source: 'Carter et al.; Live Science, 2012', sourceUrl: LINK.obsidian,
  },
  clothing: {
    title: T('Giysiler', 'Clothing'),
    text: T('Deri, kürk ve örgü bu topraklarda on bin yıl dayanmaz. Elimizde kazıyıcılar, kemik bizler, boncuklar ve taştaki tasvirler var. D Yapısı\'nın ortadaki dikilitaşları kemer ve tilki postundan bir peştamal takıyor; Sayburç\'taki adamın boynunda üçgen bir süs görülüyor. Bunlar günlük giysi miydi, tören giysisi mi, bilmiyoruz. Pelerin, çarık ve hasır başlık bizim tahminimiz.',
      'Hide, fur and weaving do not survive ten thousand years in this soil. We have scrapers, bone awls, beads and the images in stone. The central pillars of Building D wear a belt and a fox-pelt loincloth, and the man at Sayburç has a triangular ornament at his neck. Everyday dress or ceremonial? We cannot tell. The cloak, the footwear and the reed hat are our guess.'),
    evidence: 'debated', site: REGION, source: 'DAI, The Tepe Telegrams; Özdoğan 2022', sourceUrl: LINK.project,
  },
  beads: {
    title: T('Boncuklar', 'Beads'),
    text: T('Sefertepe\'de onlarca taş boncuk bulundu: kireç taşı, yeşim, labradorit. Son ikisi yörenin taşı değil. 2025\'te duyurulan küçücük siyah bir boncuğun ise iki yüzüne de birer insan yüzü işlenmiş. Bir parmak ucuna sığan bu taşı kim taktı, iki yüz kimdi, bilmiyoruz. Bildiğimiz, birinin günlerce sabırla onu delip parlattığı.',
      'Dozens of stone beads have been found at Sefertepe, in limestone, jade and labradorite. The last two are not local stones. A tiny black bead announced in 2025 has a human face carved on each of its two sides. Who wore this thing that fits on a fingertip, and whose faces they were, we do not know. We do know that somebody drilled and polished it with great patience.'),
    evidence: 'strong', site: T('Sefertepe', 'Sefertepe'), source: 'Arkeonews, 2025', sourceUrl: LINK.sefer,
  },
  skulls: {
    title: T('Saklanan kafatasları', 'Skulls that were kept'),
    text: T('Göbeklitepe\'de en az üç yetişkinin kafatasına çakmaktaşıyla derin oluklar açılmış; birinde delik ve aşı boyası izi de var. Belki asılıp sergileniyorlardı. Sefertepe\'deki bir odada ise 22 kafatası bir aradaydı. Saygı duyulan atalar mı, yenilmiş düşmanlar mı? Araştırmacılar iki olasılığı da açık tutuyor. Ölülerle bağın mezarda bitmediği ise açık.',
      'At Göbeklitepe the skulls of at least three adults were cut with deep grooves using flint. One also has a drilled hole and traces of ochre. Perhaps they were hung up and displayed. In a room at Sefertepe, 22 skulls had been set together. Honoured ancestors or defeated enemies? Researchers keep both possibilities open. What is clear is that ties with the dead did not end at burial.'),
    evidence: 'strong', site: T('Göbeklitepe, Sefertepe', 'Göbeklitepe, Sefertepe'), source: 'Gresky et al. 2017, Science Advances', sourceUrl: LINK.crania,
  },
  cranes: {
    title: T('Turnalar', 'Cranes'),
    text: T('Göbeklitepe\'de birkaç dikilitaşta turna kabartması var. Bazılarının bacakları tuhaf biçimde kalın ve dizleri insan gibi bükülü. Turnalar gerçekten eşli ve toplu dans eder; bazı araştırmacılar bu figürleri turna gibi dans eden insanlar olarak okuyor. Kemikleri de kazılarda sık çıkan kuşlar arasında. Yine de kimse bir dans ayini kazmadı: oyundaki halka dansı bu yorumdan doğdu.',
      'Several pillars at Göbeklitepe carry reliefs of cranes. Some have oddly thick legs with knees that bend like ours. Cranes really do dance, in pairs and in groups, and some researchers read these figures as people dancing as cranes. Their bones are also among the commoner bird finds. Still, no one has excavated a dance. The circle dance in the game grew out of that reading.'),
    evidence: 'debated', site: GT, source: 'DAI, The Tepe Telegrams; Russell & McGowan 2003', sourceUrl: LINK.cranes,
  },
  leopard: {
    title: T('Leopar', 'Leopard'),
    text: T('Leopar burada hem gerçek hem simgeydi. Sayburç\'ta bir adamın iki yanında durur. Karahantepe\'de insanla leoparı tek bedende birleştiren bir heykel ve yeşil taştan yontulmuş küçücük leoparlar bulundu. Korkulan komşu, güç işareti ya da bir hikâyenin kahramanı olabilir. Oyundaki leopar da öyle: uzak kayalıklarda yaşar, sen ona gitmezsen o da çoğu gün sana gelmez.',
      'Here the leopard was both an animal and a sign. At Sayburç it stands on either side of a man. Karahantepe has yielded a sculpture joining a person and a leopard in one figure, and tiny leopards carved from green stone. A feared neighbour, a mark of power, a hero in a tale: it could be any of these. In the game it lives in the far rocks, and mostly leaves you alone.'),
    evidence: 'strong', site: T('Sayburç, Karahantepe', 'Sayburç, Karahantepe'), source: 'Özdoğan 2022; Euronews Türkçe, 2026', sourceUrl: LINK.expo2026,
  },
  vulture: {
    title: T('Akbaba', 'Vulture'),
    text: T('D Yapısı\'ndaki ünlü 43 numaralı dikilitaşta kanatlarını açmış bir akbaba, bir akrep ve başsız bir insan aynı yüzde buluşuyor. Karahantepe\'de de küçük bir akbaba heykelciği ile 2026 kazısından büyük bir akbaba başı çıktı. Akbabaların ölüleri temizlediği bir gömme geleneği sık sık öne sürülür. Olabilir; ama taş bize kuşu gösteriyor, töreni anlatmıyor.',
      'On the famous Pillar 43 in Building D a vulture with spread wings appears together with a scorpion and a headless man. Karahantepe has given us a small vulture figurine and, from the 2026 season, a large vulture head. It is often suggested that the dead were left for vultures to clean. That may be so. But the stone shows us the bird, and does not describe the rite.'),
    evidence: 'debated', site: T('Göbeklitepe, Karahantepe', 'Göbeklitepe, Karahantepe'), source: 'Notroff et al. 2017; Euronews Türkçe, 2026', sourceUrl: LINK.sky,
  },
  night_sky: {
    title: T('Gece göğü', 'The night sky'),
    text: T('Şehir ışığı yoktu; Samanyolu bütün parlaklığıyla görünürdü. Kutup yıldızı da bugünkü yıldız değildi, çünkü yerin ekseni yavaşça döner. Avcıların göğe bakıp mevsimi okuduğunu düşünmek doğal. Dikilitaşların bir gökyüzü haritası ya da kuyrukluyıldız kaydı olduğu iddiasını ise Göbeklitepe\'yi kazan ekip 2017\'de ayrıntılı biçimde eleştirdi. Bu konuda uzlaşma yok.',
      'With no city lights, the Milky Way was brilliant. The pole star was not the one we use now, because the axis of the earth slowly turns. It is natural to imagine hunters reading the seasons overhead. The claim that the pillars are a star map or the record of a comet is another matter: the team excavating Göbeklitepe criticised it in detail in 2017. There is no consensus.'),
    evidence: 'debated', site: GT, source: 'Notroff et al. 2017', sourceUrl: LINK.sky,
  },
  network: {
    title: T('Tepeler birbirini tanır', 'The hills know each other'),
    text: T('Göbeklitepe tek başına bir mucize değil. Karahantepe, Sayburç, Sefertepe, Çakmaktepe, Harbetsuvan ve başka tepelerde benzer dikilitaşlar, yapılar ve hayvanlar karşımıza çıkıyor. Hepsi aynı anda yaşanmadı; aralarında yüzyıllar var ve her birinin kendi üslubu görülüyor. Taş Tepeler Projesi bu yerleşimleri birlikte araştırıyor. Oyundaki yerleşim gerçek bir tepe değil, bu dünyanın bir özeti.',
      'Göbeklitepe is not a lone miracle. Similar pillars, buildings and animals turn up at Karahantepe, Sayburç, Sefertepe, Çakmaktepe, Harbetsuvan and other hills. They were not all lived in at the same time; centuries separate some of them, and each has a manner of its own. The Taş Tepeler Project studies them together. The settlement in this game is no single real hill. It is a digest of that world.'),
    evidence: 'strong', site: REGION, source: 'Türkiye Today, 2025', sourceUrl: LINK.finds2025,
  },
  settled_hunters: {
    title: T('Yerleşik avcılar', 'Hunters who stayed'),
    text: T('Eski anlatıda sıra şöyleydi: önce tarım, sonra ev. Taş Tepeler bu sırayı bozdu. Buradaki insanlar yabani tahıl toplayıp yabani hayvan avlarken taş evler ve dev yapılar kurdu. Göbeklitepe\'de kaç kişinin bütün yıl kaldığı, kaçının belli mevsimlerde geldiği ise hâlâ konuşuluyor. Biz herkesin birlikte yaşadığı küçük bir yerleşim hayal ettik.',
      'The old story ran in order: first farming, then houses. The Taş Tepeler sites upset that order. People here built stone houses and enormous buildings while still gathering wild cereals and hunting wild animals. How many stayed at Göbeklitepe all year, and how many came for certain seasons, is still being discussed. We have imagined a small settlement where everyone lives together.'),
    evidence: 'strong', site: REGION, source: 'Clare 2020; Dietrich et al. 2019', sourceUrl: LINK.clare,
  },
  face_pillar: {
    title: T('Yüzü olan taş', 'The stone with a face'),
    text: T('Ekim 2025\'te Karahantepe\'den bir ilk duyuruldu: üst bölümüne insan yüzü işlenmiş T biçimli bir dikilitaş. Göz çukurları derin, hatları keskin, burnu küt ve geniş. Daha önce yalnızca kollar ve eller biliniyordu. Bu taş, T biçiminin insanı gösterdiği düşüncesini çok güçlendirdi. Kimin yüzü olduğu ise hâlâ açık bir soru.',
      'In October 2025 a first was announced from Karahantepe: a T-shaped pillar with a human face carved on its upper part. The eye sockets are deep, the lines sharp, the nose broad and blunt. Until then only arms and hands were known. This stone greatly strengthens the idea that the T shape stands for a person. Whose face it is remains an open question.'),
    evidence: 'strong', site: KT, source: 'TRT Haber, 2025', sourceUrl: LINK.face,
  },
  new_finds: {
    title: T('Yeni buluntular, 2025-2026', 'New finds, 2025-2026'),
    text: T('2025: Göbeklitepe\'de B ve D yapıları arasındaki bir duvarın içinden insan heykeli, Sayburç\'ta ağzı dikili gibi betimlenmiş bir figür, Sefertepe\'de taş bloklara işlenmiş yüzler. 2026: Göbeklitepe\'nin kuzeyinde, ev olabilecek dörtgen yapılar ve Karahantepe\'den büyük bir akbaba başı. Çoğu henüz ayrıntılı yayımlanmadı. Bu kart birkaç yıl içinde eskiyebilir; güzel yanı da bu.',
      '2025: a human statue inside a wall between Buildings B and D at Göbeklitepe, a figure at Sayburç whose mouth looks stitched shut, faces carved on blocks at Sefertepe. 2026: rectangular buildings north of the main area at Göbeklitepe that may be houses, and a large vulture head from Karahantepe. Most await full publication. This card may be out of date in a few years, which is the good part.'),
    evidence: 'strong', site: REGION, source: 'Türkiye Today, 2025; AA / GZT, 2026', sourceUrl: LINK.dig2026,
  },
  evidence_note: {
    title: T('Ne kadar eminiz?', 'How sure are we?'),
    text: T('Her bilgi taşında bir işaret var. "Güçlü", kazılıp yayımlanmış ya da kazı ekibince duyurulmuş bir buluntu demek. "Tartışmalı", buluntu gerçek ama anlamında uzlaşma yok demek. "Canlandırma" ise boşluğu bizim doldurduğumuzu söyler. Kişi adları, konuşmalar, hikâyeler ve günün saatlere bölünüşü bütünüyle kurgu. O insanların kendilerine ne dediğini bilmiyoruz.',
      'Every knowledge stone carries a mark. "Strong" means a find that has been excavated and published, or announced by the excavators. "Debated" means the find is real but its meaning is not agreed. "Reconstruction" says that we filled the gap ourselves. Personal names, conversations, tales and the division of the day into hours are all invented. We do not know what these people called themselves.'),
    evidence: 'strong', site: REGION, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.project,
  },
  aurochs: {
    title: T('Yaban öküzü', 'Aurochs'),
    text: T('Bugünkü sığırların atası olan bu dev hayvanı avlamak, bir ceylan izlemekten çok daha tehlikeliydi. Bir öküz pek çok kişiyi doyururdu; bu yüzden büyük şölenlerle birlikte anılır. Göbeklitepe\'nin 2 numaralı dikilitaşında tilki ve turnayla birlikte görünür. Sayburç\'ta boğanın gövdesi yandan, başı ise sanki yukarıdan bakılmış gibi iki boynuzuyla çizilmiş. Soyu 17. yüzyılda tükendi.',
      'Hunting this giant, the ancestor of today\'s cattle, was far more dangerous than following gazelle. One animal fed a great many people, which is why it is linked with large feasts. It appears with a fox and a crane on Pillar 2 at Göbeklitepe. At Sayburç the bull\'s body is seen from the side but its head as if from above, with both horns showing. The species died out in the 17th century.'),
    evidence: 'strong', site: T('Göbeklitepe, Sayburç', 'Göbeklitepe, Sayburç'), source: 'Özdoğan 2022; DAI, The Tepe Telegrams', sourceUrl: LINK.sayburc,
  },
  boar: {
    title: T('Yaban domuzu', 'Wild boar'),
    text: T('Göbeklitepe\'de 2023\'te gerçek boyda bir yaban domuzu heykeli bulundu. Kireç taşının üzerinde kırmızı, beyaz ve siyah boya izleri duruyordu; bu dönemden bilinen ilk boyalı heykel olarak duyuruldu. Demek ki bugün bize solgun görünen bu yapılar bir zamanlar renkli olabilir. Canlısına gelince: yavrusunun yanındaki dişi, leopardan daha sinirlidir.',
      'In 2023 a life-size statue of a wild boar was found at Göbeklitepe. Traces of red, white and black paint were still on the limestone, and it was announced as the first painted sculpture known from this period. These buildings, so pale today, may once have been colourful. As for the living animal, a sow with young has a shorter temper than any leopard.'),
    evidence: 'strong', site: GT, source: 'Sci.News, 2023', sourceUrl: LINK.boar,
  },
  einkorn: {
    title: T('Yabani siyez', 'Wild einkorn'),
    text: T('Siyez, buğdayın en eski akrabalarından. Yabanisinin başağı olgunlaşınca kendiliğinden dağılır; toplayan kişi o birkaç günü kollamak zorundadır. Göbeklitepe\'de yabani siyez ve arpa kalıntıları tanındı, ama kömürleşmiş tane az ve kötü korunmuş. Asıl kanıt, öğütme taşlarında kalan mikroskobik bitki parçacıkları. Tarla yoktu: herkes tepeye çıkıp doğanın ektiğini biçerdi.',
      'Einkorn is one of the oldest relatives of wheat. When the wild ear ripens it falls apart by itself, so a gatherer has to catch those few days. Wild einkorn and barley have been identified at Göbeklitepe, though charred grains are few and badly preserved. The better evidence is the microscopic plant matter left on the grinding stones. There were no fields. People climbed the hill and reaped what nature had sown.'),
    evidence: 'strong', site: GT, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  lentil: {
    title: T('Yabani mercimek', 'Wild lentils'),
    text: T('Yabani mercimeğin taneleri ufacık, kabuğu çabuk çatlar; bir avuç toplamak yarım sabah sürebilir. Bitki bu bölgede doğal olarak yetişir ve ilk evcilleşen türler arasında yer alır. Göbeklitepe\'nin baktığımız bitki listesinde ise mercimek adı geçmiyor. Bu yüzden lapaya mercimek katmamız bir varsayım: çevrede bulunan, doyurucu ve akla yatkın bir yiyecek.',
      'Wild lentils are tiny and their pods split quickly; a handful can cost half a morning. The plant grows naturally in this region and is among the first that people domesticated. The list of plant remains from Göbeklitepe that we checked, however, does not mention it. Putting lentils in the porridge is therefore our assumption: a filling, sensible food that would have been close at hand.'),
    evidence: 'reconstruction', site: REGION, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  almond: {
    title: T('Badem', 'Almond'),
    text: T('Göbeklitepe\'nin az sayıdaki bitki kalıntısı arasında badem de var. Yağlı, doyurucu, saklaması kolay; yola çıkan biri için iyi bir yiyecek. Ama yabani bademlerin çoğu acıdır ve çiğ olarak çokça yenirse zehirler. Kavurmak, ezmek ya da ıslatmak acılığı azaltır. Hangi ağacın tatlı olduğunu bilmek, kuşaktan kuşağa aktarılan ciddi bir bilgi olmalı.',
      'Almond is among the few plant remains identified at Göbeklitepe. It is oily, filling and keeps well, good food for someone setting out on a path. But most wild almonds are bitter, and poisonous if eaten raw in quantity. Roasting, crushing or soaking reduces the bitterness. Knowing which tree bore sweet nuts must have been serious knowledge, handed down from one generation to the next.'),
    evidence: 'strong', site: GT, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  pistachio: {
    title: T('Menengiç', 'Wild pistachio'),
    text: T('Antep fıstığının küçük, yabani akrabası. Kalıntıları Göbeklitepe\'de de tanındı. Meyvesi avuç dolusu toplanır, kabuğuyla ezilir, yağıyla doyurur; bugün Urfa ve Antep çevresinde hâlâ kahvesi yapılır. Seyrek ağaçlı bu platoda menengiç ve badem ağaçları gölge, yakacak ve sonbahar yiyeceği demekti. Aşısız, bahçesiz: yalnızca nerede olduğunu bilmek yeterdi.',
      'This is the small wild cousin of the pistachio nut, and its remains have been identified at Göbeklitepe too. The fruit is gathered by the handful, crushed whole and rich in oil. Around Urfa and Antep people still make a coffee-like drink from it. On this thinly wooded plateau, pistachio and almond trees meant shade, firewood and autumn food. No grafting, no orchard. You only had to know where they stood.'),
    evidence: 'strong', site: GT, source: 'Dietrich et al. 2019, PLOS ONE', sourceUrl: LINK.cereal,
  },
  raising: {
    title: T('Taşı ayağa kaldırmak', 'Bringing a stone to its feet'),
    text: T('Taşların nasıl taşınıp dikildiğine dair doğrudan bir iz yok. Yol kısaydı: ocaklar yapılara 100 ila 500 metre uzakta. Araştırmacılar ahşap kızak, halat ve kalabalık öneriyor; Endonezya\'daki Nias adasında yüzlerce kişinin büyük bir taşı kızakla çektiği kaydedilmiş. Oyundaki ortak nefes, ritimli adımlar ve ardından gelen şölen bu karşılaştırmalara dayanan bir canlandırma.',
      'No direct trace shows how the stones were moved and set upright. The way was short: the quarries lie 100 to 500 metres from the buildings. Researchers propose wooden sledges, ropes and a crowd, and on the island of Nias in Indonesia hundreds of people were recorded hauling a great stone on a sledge. The shared breath, the stamping steps and the feast in the game are built on such comparisons.'),
    evidence: 'reconstruction', site: GT, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.quarry,
  },
  fox: {
    title: T('Tilki', 'Fox'),
    text: T('Dikilitaşlarda en çok karşımıza çıkan hayvanlardan biri tilki. D Yapısı\'nın dev taşlarından birinin önünde tilki kemikleri bulundu, taşın belinde de tilki postu işlenmiş. Karahantepe\'de tilki, akbaba ve yaban domuzu heykelcikleri aynı taş kabın içinden çıktı; kazı başkanı Necmi Karul bunun bir hikâye anlatıyor olabileceğini düşünüyor. Eti için mi, postu için mi, adı için mi?',
      'The fox is one of the animals met most often on the pillars. Fox bones lay in front of one of the giants of Building D, and a fox pelt is carved at the waist of the stone itself. At Karahantepe figurines of a fox, a vulture and a boar came out of a single stone vessel, which excavation director Necmi Karul thinks may tell a story. Wanted for its meat, its pelt or its name?'),
    evidence: 'strong', site: T('Göbeklitepe, Karahantepe', 'Göbeklitepe, Karahantepe'), source: 'DAI; Euronews Türkçe, 2026', sourceUrl: LINK.expo2026,
  },
  rain_water: {
    title: T('Tepede su', 'Water on the hill'),
    text: T('Göbeklitepe kuru bir sırtın üzerinde. Kazılarda kayaya oyulmuş, sekiz metre genişliğinde bir çukur ve üstü taşla kapatılmış bir kanal bulundu; bunlar yağmur suyunu toplayan bir düzenin parçası olabilir. Sarnıçların 150 metreküp kadar su tuttuğu hesaplanıyor. Oyundaki dere ve göl ise bizim eklememiz: suya yürümek günün bir parçası olsun istedik.',
      'Göbeklitepe sits on a dry ridge. Excavators found a pit eight metres across cut into the rock and a channel covered with slabs, which may belong to a system for catching rain. The cisterns are calculated to hold about 150 cubic metres. The stream and the lake in the game are our addition, because we wanted the walk to water to be part of the day.'),
    evidence: 'debated', site: GT, source: 'Clare 2020; Dietrich et al. 2019', sourceUrl: LINK.clare,
  },
  feast: {
    title: T('Birlikte yemek', 'Eating together'),
    text: T('Yüzlerce kişinin çalıştığı bir işte herkesi kim doyurdu? Araştırmacılar "iş şöleni" düşüncesini öne sürüyor: ceylan sürülerinin geçtiği aylarda insanlar toplanır, bol yemek paylaşılır, karşılığında taş taşınırdı. Binlerce öğütme taşı ve hayvan kemiği bu yoruma uyuyor. Emirle değil, sofrayla kurulan bir ortaklık. Şölen sırasında ne söylendi, nasıl oynandı, onu biz hayal ettik.',
      'When hundreds of people share a task, who feeds them? Researchers propose the idea of the work feast: in the months when the gazelle herds passed through, people gathered, plenty of food was shared, and stones were moved in return. Thousands of grinding stones and animal bones fit this reading. A partnership made at the meal, not by command. What was said and how people danced, we imagined.'),
    evidence: 'debated', site: GT, source: 'Dietrich et al. 2012; 2019', sourceUrl: LINK.cereal,
  },
  exchange: {
    title: T('Elden ele gelen şeyler', 'Things passed from hand to hand'),
    text: T('Obsidyen bu platoda çıkmaz; Göbeklitepe\'de bulunanların bir bölümü 500 kilometre kadar öteden, Kapadokya\'dan gelmiş. Anadolu\'nun erken yerleşimlerinde deniz kabuğundan süsler de var, oysa Göbeklitepe\'ye en yakın kıyı yaklaşık 250 kilometre uzakta. Uzun mesafeli bir ağ olduğu kesin. Bunları kimin taşıdığı, karşılığında ne verildiği bilinmiyor. Komşuların burada, oyundaki gibi eşya değiştirmesi ise bizim hayalimiz.',
      'Obsidian does not occur on this plateau, and some of the pieces found at Göbeklitepe came from Cappadocia, about 500 kilometres away. Early settlements in Anatolia have also yielded ornaments of sea shell, yet the coast nearest to Göbeklitepe is roughly 250 kilometres off. That a long-distance network existed is certain. Who carried these things, and what was given in return, is not known. Neighbours swapping goods inside one settlement, as you do here, is imagined.'),
    evidence: 'strong', site: T('Göbeklitepe, Anadolu', 'Göbeklitepe, Anatolia'), source: 'Baysal & Yelözer 2024, JAS: Reports; Live Science, 2012', sourceUrl: LINK.shells,
  },
  children: {
    title: T('Çocuklar', 'Children'),
    text: T('Kazı raporlarında çocuklara uzun süre az yer verildi. Kapadokya\'daki Aşıklı Höyük\'te, yaklaşık 10.000 yıllık bir yerleşimde, araştırmacılar çocuk iskeletleriyle obsidyen alet üretimini birlikte inceledi ve çocukların bu işe katıldığı sonucuna vardı. Ama orası uzakta ve oyunun geçtiği zamandan genç. Taş Tepeler için böyle bir çalışmaya rastlamadık. Lilu ile Beno\'nun oyunları, soruları ve dersleri bu yüzden bir tahmin.',
      'For a long time children were given little room in excavation reports. At Aşıklı Höyük in Cappadocia, a settlement about 10,000 years old, researchers studied the skeletons of children alongside the making of obsidian tools, and concluded that children had a hand in it. But that site is far away, and younger than the time of this game. We came across no such study for the Taş Tepeler. The games, questions and lessons of Lilu and Beno are a guess.'),
    evidence: 'debated', site: T('Aşıklı Höyük, Kapadokya', 'Aşıklı Höyük, Cappadocia'), source: 'Özbaşaran et al. 2024, Höyük', sourceUrl: LINK.children,
  },
  sharing_work: {
    title: T('Kaç kişi gerekti?', 'How many did it take?'),
    text: T('Göbeklitepe\'nin en büyük taşları 8 ila 10 ton. Belki 25-50 kişilik tek bir avcı toplayıcı grup bu işe yetecek kadar insan ayıramazdı; kazı ekibi birkaç grubun bir süre güç birleştirdiğini düşünüyor. Endonezya\'daki Nias\'ta bir taşı 525 kişi üç gün çekmişti, ama kalabalık orada biraz da saygınlık göstergesiydi. Kesin sayı bilinmiyor, tartışma sürüyor. Oyunda on üç kişinin yetmesi ise bizim kolaylığımız.',
      'The largest stones at Göbeklitepe weigh 8 to 10 tonnes. One band of hunter-gatherers, perhaps 25 to 50 people, could hardly have spared enough hands, so the excavators think several groups joined forces for a time. On Nias in Indonesia 525 people hauled one stone for three days, but the size of that crowd was partly a matter of prestige. The true number is still debated. That thirteen people manage it in this game is a convenience of ours.'),
    evidence: 'debated', site: GT, source: 'DAI, The Tepe Telegrams', sourceUrl: LINK.labour,
  },
  /* v0.3 */
  kite: {
    title: T('Taş duvarlı tuzak alanı', 'The stone-walled trap'),
    text: T('Harran Ovası\'nın çevresinde üç yüzden çok taş av tuzağı biliniyor. Bazılarında alçak duvarlar giderek daralır ve sürüyü çevrili bir alana götürür. Araştırmacılar ilklerinin Çanak Çömleksiz Neolitik\'te kurulduğunu öneriyor. Ama dayanakları kazı değil; yakındaki yerleşimler ve yüzeyden toplanan taş aletler. MÖ 9500 için kanıt yok. Bu yüzden oyundaki tuzak bir tahmin, üstelik gerçeklerinden çok daha küçük.',
      'More than three hundred stone hunting traps are known around the Harran Plain. In some of them low walls draw closer together and lead a herd into an enclosure. Researchers propose that the first were built in the Pre-Pottery Neolithic. Their grounds are nearby settlements and stone tools picked up from the surface, not excavation. For 9500 BCE there is no proof. The trap in this game is a guess, then, and far smaller than the real ones.'),
    evidence: 'debated', site: T('Harran Ovası çevresi, Şanlıurfa', 'Around the Harran Plain, Şanlıurfa'), source: 'Şahin & Massa, Antiquity; Çelik & Tolon 2018', sourceUrl: LINK.kites,
  },
  knapping_steps: {
    title: T('Bıçağın doğuşu', 'How a blade is born'),
    text: T('Çekirdek hazırlanır, parça koparılır, kenar küçük dokunuşlarla düzeltilir. Göbeklitepe\'nin taşlarını inceleyen ekip, tek uçtan işlenen çekirdekleri iki karşıt uçtan işlenenlerden ayırıyor. Parça doğrudan vurarak, araya bir çubuk koyarak ya da bastırarak alınabilir; hangisi olduğunu taştaki izler söyler. Yerden çıkanların çoğu alet değil, geride kalan kırıklar. Oyundaki adımlar, saatler süren bir işin kısa hâli.',
      'A core is prepared, a piece comes off, and small touches trim the edge. The team studying the stones of Göbeklitepe tells cores worked from one end apart from those worked from two opposite ends. The piece may be struck directly, through a rod held in between, or pressed off, and marks on the stone show which. Most of what is dug up is not tools but leftovers. The steps in the game shorten a long job.'),
    evidence: 'strong', site: GT, source: 'DAI, The Tepe Telegrams; Hübert 2023', sourceUrl: LINK.chipped,
  },
  house_building: {
    title: T('Bir ev nasıl kurulur?', 'How do you build a house?'),
    text: T('Göbeklitepe\'nin erken küçük yapıları yuvarlak ya da oval, dörtgen odalar daha sonraki evrenin işi. Oyunda üçünden birini seçebilirsin; dörtgen, MÖ 9500 için biraz erken. Duvarların dibi bugüne kaldı, çatılar kalmadı. Büyük yapıların bir zamanlar örtülü olup olmadığı bile tartışılıyor. Direkler, örtü, bağlar ve işin sırası bu yüzden bizim canlandırmamız. Duvarını ör, gerisini rüzgârla konuşursun.',
      'The early small buildings at Göbeklitepe are round or oval, and rectangular rooms belong to a later phase. You may choose any of the three here, though a rectangle is a little early for 9500 BCE. The feet of the walls have survived, the roofs have not. Even whether the great buildings were once covered is debated. Posts, thatch, lashings and the order of work are therefore our reconstruction. Build your wall, and settle the rest with the wind.'),
    evidence: 'reconstruction', site: GT, source: 'Clare 2020; Banning 2023', sourceUrl: LINK.clare,
  },
  snares: {
    title: T('İz bırakmayan tuzak', 'The trap that leaves no trace'),
    text: T('Göbeklitepe\'de en az seksen dört çeşit kuş tanındı. Sayıca kargalar ve akrabaları önde; kuş etinin en büyük payı ise kekliğin de içinde olduğu av kuşlarından gelmiş. Nasıl yakalandıklarını bilmiyoruz. İlmik, ağ, ok ve yapışkanlı dal olasılıklar arasında, ama hiçbirinin kendisi bulunmadı: ip ve dal toprakta çürür. Oyundaki ilmik ve içine düşen tavşan bizim tahminimiz.',
      'At least eighty-four kinds of bird have been recognised at Göbeklitepe. Crows and their relatives lead by number, but the largest share of bird meat came from ground birds, partridge among them. How they were caught is unknown. Snares, nets, arrows and sticky twigs are all possible, yet none has been found, for cord and branches rot in the ground. The noose in the game, and the hare in it, are our guess.'),
    evidence: 'reconstruction', site: GT, source: 'Pöllath & Peters 2023', sourceUrl: LINK.birds,
  },
  skilled_hands: {
    title: T('Usta eller', 'Skilled hands'),
    text: T('Ustalığın kendisi kazıda çıkmaz, izi çıkar: boşa gitmiş bir vuruş, yarım bırakılmış bir parça, şaşırtacak kadar düzgün bir kenar. Aşıklı Höyük\'te çocukların da obsidyen işine katıldığı sonucuna varılmış; demek ki öğrenmek erken başlıyordu. Bütün gününü tek işe veren ustalar var mıydı, yoksa herkes her işten biraz mı yapardı? Bilmiyoruz. Acemiden ustaya çıkan basamaklar oyunun buluşu.',
      'Skill itself is never dug up, only its traces: a wasted blow, a piece given up halfway, an edge so even that it surprises you. At Aşıklı Höyük researchers concluded that children took part in working obsidian, so learning seems to have begun early. Were there masters who did one thing all day, or did everyone do a little of everything? We do not know. The steps from beginner to master belong to the game.'),
    evidence: 'debated', site: T('Göbeklitepe, Aşıklı Höyük', 'Göbeklitepe, Aşıklı Höyük'), source: 'Özbaşaran et al. 2024; Hübert 2023, DAI', sourceUrl: LINK.children,
  },
  /* v0.4 */
  karahan_hall: {
    title: T('Karahantepe\'nin büyük yapısı', 'The great building of Karahantepe'),
    text: T('AD Yapısı yuvarlak, iç çapı 23 metre. Bir yanı ana kayanın içine 4,5 metre oyulmuş. Duvarında on altı dikilitaş, aralarında iki basamaklı sekiler var; iki dikilitaş da ortada karşı karşıya duruyor. Duvarlarda iç içe en az üç evre görülüyor. Oyundaki yapı daha küçük, 18 metre kadar, taşları da daha az. İçinde kimin nereye oturduğunu, ne konuşulduğunu bilmiyoruz.',
      'Structure AD is round and 23 metres across inside. On one side it was cut 4.5 metres into the bedrock. Sixteen pillars stand in its wall with two-stepped benches between them, and two more face each other in the middle. The walls show at least three phases, one inside the other. The building in the game is smaller, about 18 metres, with fewer stones. Who sat where, and what was said, we do not know.'),
    evidence: 'strong', site: KT, source: 'Taş Tepeler Projesi', sourceUrl: LINK.karahan,
  },
  karahan_pillars: {
    title: T('Bir merdivenden in, ötekinden çık', 'Down one stair, up the other'),
    text: T('Dikmeli oda büyük yapıya bir merdivenle bağlı. Öbür uçta ikinci bir merdiven var, büyük olasılıkla çıkış için. İçeride, kayadan ayrılmamış on dikme duruyor, boyları 1,8 metre kadar. Kazı ekibi buradan bir geçiş töreni çıkarıyor: çocukluktan yetişkinliğe, belki. Merdivenler ve dikmeler kesin, tören bir yorum. Oyundaki yürüyüşün sırası, susma kuralı ve alna götürülen su ise bizden.',
      'A stair joins the pillar room to the great building. At its far end there is a second stair, probably the way out. Inside stand ten shafts still attached to the bedrock, about 1.8 metres high. The excavators infer a rite of passage, perhaps from childhood to adulthood. The stairs and the shafts are certain, the rite is a reading. The order of the walk in the game, its silence and the water on the forehead are our own.'),
    evidence: 'debated', site: KT, source: 'Taş Tepeler Projesi; Archaeology Magazine, 2024', sourceUrl: LINK.karahan,
  },
  karahan_head: {
    title: T('Duvardan bakan baş', 'The head that looks out of the wall'),
    text: T('Odanın uzun duvarından, on dikmenin karşısında, bir insan başı uzanıyor. Sonradan takılmamış, kayanın kendisinden yontulmuş. Kimin başı? Bir ata, bir hikâye kişisi, odaya girenleri karşılayan biri olabilir. Bilmiyoruz. Karahantepe\'de insan bedeni taşın başlıca konularından biri; yüzler, kollar, eller art arda çıkıyor. Nanu\'nun anlattığı, kaya çürük olduğu için boynun uzadığı hikâyesi oyunun şakasıdır.',
      'From the long wall of the room, opposite the ten shafts, a human head reaches out. It was not fitted later but carved from the rock itself. Whose head? An ancestor, perhaps, a figure from a story, or someone who receives those who enter. We do not know. The human body is a great theme at Karahantepe, and faces, arms and hands keep turning up. Nanu\'s rotten rock and the neck that grew too long are a joke of ours.'),
    evidence: 'debated', site: KT, source: 'Taş Tepeler Projesi', sourceUrl: LINK.karahan,
  },
  karahan_statue: {
    title: T('Oturan adam', 'The seated man'),
    text: T('2023\'te Karahantepe\'den oturan bir adam heykeli duyuruldu: 2,3 metre boyunda, kaburgaları ve omuzları belirgin. Yakınından bir akbaba heykeli çıktı. Kimi gösterdiği bilinmiyor. Buradaki heykellerin bir bölümü yüzü duvara ya da yere dönük bulundu; kazı ekibi bunu yapıların bilerek kapatılmasına bağlıyor. Orhu\'nun onu yontarken yanında uyuması, kaburgaları Ushan\'dan alması bizim hayalimiz.',
      'In 2023 a statue of a seated man was announced from Karahantepe, 2.3 metres tall, with ribs and shoulders clearly marked. A statue of a vulture came to light nearby. Whom he represents is unknown. Some sculptures at the site were found facing the wall or the ground, which the excavators link to a deliberate closing of the buildings. That Orhu slept beside him while carving, and borrowed the ribs from Ushan, is imagined.'),
    evidence: 'strong', site: KT, source: 'Bakanlık duyurusu, 2023; Archaeology Magazine, 2024', sourceUrl: LINK.magazine,
  },
  saybuc_relief: {
    title: T('Hikâyesi kayıp sahne', 'A scene without its story'),
    text: T('Kabartma 3,7 metre uzunluğunda, 11 metre çapındaki bir yapının sekisinde duruyor. İki leoparın arasındaki adam öne bakar. Batısında bir başkası boğanın önünde çömelmiş, havadaki elinde altı parmak var. Eylem Özdoğan figürlerin birbirine bağlı bir ya da birkaç hikâye anlatabileceğini düşünüyor. Hangi hikâye? Anlamı bilinmiyor. Tellu\'nun anlattığını biz yazdık. Yapı MÖ 9. binyıldan, oyunun zamanından birkaç yüzyıl genç.',
      'The relief is 3.7 metres long and sits on the bench of a building 11 metres across. The man between the two leopards looks straight ahead. To the west another man squats before a bull, with six fingers on his raised hand. Eylem Özdoğan thinks the figures may tell one or several connected stories. Which ones? The meaning is unknown. We wrote Tellu\'s tale. The building dates to the 9th millennium BCE, centuries after the time of this game.'),
    evidence: 'debated', site: T('Sayburç', 'Sayburç'), source: 'Özdoğan 2022, Antiquity', sourceUrl: LINK.sayburc,
  },
  sayburc_ring: {
    title: T('Yedi taş ve bir taş daha', 'Seven stones and one more'),
    text: T('Sayburç\'un bir başka kazı alanında yedi dikilitaş, tek bir taşın çevresinde halka kuruyor. Göbeklitepe\'nin D Yapısı\'nda ise ortada iki taş var. Bu fark ne anlatıyor? Belki ayrı bir geleneği, belki yalnızca başka bir ustayı. Bilmiyoruz. Taşların sayısı ve dizilişi gerçek; boyları, duvarı ve Kesh\'in sekizinci taş için söyledikleri bizim tahminimiz.',
      'In another part of the excavation at Sayburç seven standing stones form a circle around a single one. In Building D at Göbeklitepe there are two stones in the middle. What does the difference mean? A separate tradition, perhaps, or simply another builder. We do not know. The number of the stones and their arrangement are real. Their height, the wall around them and what Kesh says about the eighth stone are guesses of ours.'),
    evidence: 'strong', site: T('Sayburç', 'Sayburç'), source: 'Archaeology Magazine, 2024', sourceUrl: LINK.magazine,
  },
  sayburc_bench: {
    title: T('Basamaklı seki, devrilmiş taş', 'A stepped bench, a fallen stone'),
    text: T('İki basamaklı sekiler Taş Tepeler\'den tanıdık; Karahantepe\'nin büyük yapısında da var. Sayburç\'ta elliden fazla yapı ortaya çıkarıldı, yani burası birkaç özel odadan ibaret değildi. Oyundaki bu yapının sekisini ve kırık taşını kazı haberlerinden aldık, ayrıntılı bir yayınını okumadık. Taş kendiliğinden mi devrildi, yapı terk edilirken mi? Bu yüzden gördüğün yapının çoğu tahmin.',
      'Benches in two steps are familiar from the Taş Tepeler, and the great building at Karahantepe has them too. More than fifty structures have been uncovered at Sayburç, so it was no mere handful of special rooms. We took the bench and the broken stone here from reports on the excavation and have read no detailed publication. Did the stone fall by itself, or when the place was abandoned? Most of what you see here is therefore a guess.'),
    evidence: 'reconstruction', site: T('Sayburç', 'Sayburç'), source: 'Hürriyet Daily News, 2025; Taş Tepeler Projesi', sourceUrl: LINK.fifty,
  },
  cakmak_building: {
    title: T('Omuzsuz taşların yapısı', 'A building before the T'),
    text: T('Çakmaktepe\'nin ortak yapıları ana kayaya oyulmuş, çapları 16 metreyi buluyor. Birinin tabanında yirmi kadar direk çukuru, kenarında bir kaya sekisi, güneyinde de 1,5 metreye 1,5 metrelik dört köşe bir bölüm var. Çevresinden kabartmasız, düz dikilitaş parçaları çıktı. Kazı ekibi bunların T biçimli taşların öncüsü olabileceğini söylüyor. Çukurlar bir çatıyı düşündürüyor, çatının kendisini ise biz kurduk.',
      'The communal buildings of Çakmaktepe were cut into the bedrock and reach 16 metres across. One has about twenty post holes in its floor, a bench of living rock along the side and, in the south, a square element of 1.5 by 1.5 metres. Pieces of plain standing stones without reliefs were found around it. The excavators suggest they may be forerunners of the T-shaped pillars. The holes point to a roof, but how it looked is our idea.'),
    evidence: 'strong', site: T('Çakmaktepe', 'Çakmaktepe'), source: 'Şahin & Miyake 2025; Taş Tepeler Projesi', sourceUrl: LINK.miyake,
  },
  cakmak_skulls: {
    title: T('Duvar dibindeki konuklar', 'The guests along the wall'),
    text: T('Çakmaktepe\'deki bir yapıda yaban öküzü, koyun ve at ailesinden hayvanların kafatasları duvarların dibine konmuş. Önce dışarıda yakılmış, sonra içeri taşınmışlar; yanlarında gövde kemiği yok. Bir başka yapıdan otuz kadar ceylan kafatası çıktı. Kazı ekibi törensel bir davranış görüyor. Teşekkür mü, övünme mi, özür mü? Kemikler söylemiyor. Ateş bekçisi Ama\'nın onları konuk gibi karşılaması bizim hayalimiz.',
      'In one building at Çakmaktepe the skulls of wild cattle, sheep and animals of the horse family were placed at the foot of the walls. They had been burnt outside first and then brought in, without any bones of the body. Another building held about thirty gazelle skulls. The excavators see ritual behaviour. Was it thanks, pride or an apology? The bones do not say. That Ama, the fire keeper, welcomes them as guests is imagined.'),
    evidence: 'debated', site: T('Çakmaktepe', 'Çakmaktepe'), source: 'Taş Tepeler Projesi; Şahin & Miyake 2025', sourceUrl: LINK.cakmakSite,
  },
  cakmak_burial: {
    title: T('Bir yapıya veda', 'Farewell to a building'),
    text: T('Çakmaktepe\'nin 10 numaralı yapısında duvar taşları sökülmüş, içi kısa sürede doldurulmuş. Dolguda düzgün taş sıraları bile var. Kazı ekibi bunu bilerek yapılmış bir veda olarak yorumluyor. Karahantepe\'deki ortak yapılar için de benzeri söyleniyor. Göbeklitepe\'de ise bu görüş artık reddediliyor; oradaki dolgu yamaçtan kaymış. Her tepeye ayrı bakmak gerekiyor. Sepetler, söylenen sözler ve ardından gelen yemek bizim kurgumuz.',
      'In Building 10 at Çakmaktepe the wall stones had been taken out and the inside filled within a short time. There are even neat rows of stones in the fill. The excavators read it as a deliberate farewell. Much the same is said of the communal buildings at Karahantepe. At Göbeklitepe the idea is now rejected, for the fill there slid down the slope. Each hill needs its own judgement. The baskets, the words and the meal are ours.'),
    evidence: 'debated', site: T('Çakmaktepe, Göbeklitepe', 'Çakmaktepe, Göbeklitepe'), source: 'Şahin & Miyake 2025; Clare 2020', sourceUrl: LINK.miyake,
  },
  cakmak_older: {
    title: T('Ne kadar eski?', 'How much older?'),
    text: T('Çakmaktepe, Taş Tepeler\'in en eskilerinden sayılıyor. Dayanak, El-Khiam denen erken biçimli ok uçları. Proje sayfası MÖ 10.000-9500 diyor. 2025 tarihli makale ise radyokarbon ölçümü bulunmadığını belirtip daha geniş bir aralık veriyor: aşağı yukarı 9600-8800. Yani "daha eski" sağlam bir izlenim, henüz ölçülmüş bir tarih değil. Oyunda bu tepe öbürleriyle aynı günlerde yaşıyor. Gerçekte o sırada kimse kalmamış olabilir.',
      'Çakmaktepe is counted among the oldest of the Taş Tepeler. The grounds are arrowheads of an early type called El-Khiam. The project page says 10,000 to 9500 BCE. The article of 2025 notes that no radiocarbon dates exist yet and gives a wider span, roughly 9600 to 8800. So "older" is a well-founded impression, but not yet a measured date. In the game this hill is alive alongside the others. In reality everyone may have left by then.'),
    evidence: 'debated', site: T('Çakmaktepe', 'Çakmaktepe'), source: 'Taş Tepeler Projesi; Şahin & Miyake 2025', sourceUrl: LINK.cakmakSite,
  },
  journeys: {
    title: T('Tepeden tepeye', 'From hill to hill'),
    text: T('Göbeklitepe\'den Karahantepe\'ye 45-50, Sayburç\'a 40 kilometre kadar. Çakmaktepe için yayımlanmış bir ölçü bulamadık; konumundan 35 kilometre dolayında olduğunu hesapladık. Oyunda bu yollar bir günde yürünüyor. Yükle ve tepelerin üstünden bu iyimser bir hesap, gerçekte yolda gecelemek daha akla yakın. Yerleşimlerin birbirini tanıdığı taşlardan belli. Yolcuların kendisi, patikaları ve yolda başlarına gelenler ise bizim hayalimiz.',
      'From Göbeklitepe it is some 45 to 50 kilometres to Karahantepe and about 40 to Sayburç. For Çakmaktepe we found no published figure and worked out about 35 from its position. In the game each of these roads takes one day on foot. With a load, over the hills, that is optimistic, and a night on the way is more likely. The stones make it plain that the settlements knew each other. The travellers and what befalls them are imagined.'),
    evidence: 'reconstruction', site: REGION, source: 'Archaeology Magazine, 2024; Taş Tepeler Projesi', sourceUrl: LINK.magazine,
  },
  old_camp: {
    title: T('Yolda kalan ocak', 'A fire left by the road'),
    text: T('Üç taş, biraz kül, birkaç kırık kemik. Böyle küçük duraklar arkeologların en zor bulduğu yerler: külü rüzgâr dağıtır, kemiği toprak yer, geriye bir avuç yonga kalır. Harran Ovası\'nın çevresindeki tuzak alanlarını araştıranlar da çoğunlukla yüzeyden topladıkları taş aletlere dayanıyor. Uzun avlarda dışarıda gecelendiği akla yakın. Ama bu kampın kendisi, iliği sevilen kemikleriyle birlikte bir canlandırma.',
      'Three stones, a little ash, some broken bones. Small stopping places like this are among the hardest for archaeologists to find. The wind scatters the ash, the soil eats the bones, and a handful of flakes remains. Those who study the hunting traps around the Harran Plain also rely mostly on stone tools picked up from the surface. That hunters slept out on long hunts is plausible. This camp itself, down to the marrow bones, is a reconstruction.'),
    evidence: 'reconstruction', site: REGION, source: 'Çelik & Tolon 2018', sourceUrl: LINK.traps,
  },
  obsidian_road: {
    title: T('Kara taşın yolu', 'The road of the black stone'),
    text: T('Volkan camı Şanlıurfa çevresinde çıkmaz. Göbeklitepe\'deki parçaların bir bölümü Van Gölü çevresinden, bir bölümü 500 kilometre kadar ötedeki Kapadokya\'dan. Hangi yoldan, kaç elden geçtiği bilinmiyor. Çakmaktepe\'nin 2025 tarihli makalesi ise yalnızca yakındaki kaynaklardan gelen çakmaktaşını anlatıyor, obsidyen anmıyor. Demek ki oyunda orada ve yol kenarında bulduğun kara parçaları biz koyduk.',
      'Volcanic glass does not occur around Şanlıurfa. Some of the pieces from Göbeklitepe came from the Lake Van area, others from Cappadocia, about 500 kilometres away. By which road, and through how many hands, is unknown. The article of 2025 on Çakmaktepe describes only flint from sources close by and does not mention obsidian. The black pieces you find there and beside the road in this game were therefore put there by us.'),
    evidence: 'strong', site: T('Göbeklitepe, Çakmaktepe', 'Göbeklitepe, Çakmaktepe'), source: 'Live Science, 2012; Şahin & Miyake 2025', sourceUrl: LINK.obsidian,
  },
  shells: {
    title: T('Denizden bu kadar uzakta', 'So far from the sea'),
    text: T('Anadolu\'nun erken yerleşimlerinde deniz kabuğundan süsler biliniyor. Göbeklitepe\'ye en yakın kıyı ise yaklaşık 250 kilometre uzakta. Bir kabuğun bu tepelere varması için ya çok el değiştirmesi ya da çok sabırlı bir yolcu bulması gerekirdi. Sayburç\'ta kabuk bulunduğunu yazan bir yayına rastlamadık. Oradaki bolluk, Zina\'nın güneye giden kocası ve dizdiğin kolye bizim hayalimiz.',
      'Ornaments made of sea shell are known from early settlements in Anatolia. Yet the coast nearest to Göbeklitepe is roughly 250 kilometres away. To reach these hills a shell had to pass through many hands, or find one very patient traveller. We came across no publication that reports sea shells at Sayburç. The plenty you see there, Zina\'s husband who went south and the necklace you string are imagined.'),
    evidence: 'debated', site: T('Anadolu', 'Anatolia'), source: 'Baysal & Yelözer 2024, JAS: Reports', sourceUrl: LINK.shells,
  },
  ties: {
    title: T('Komşu ocaklar', 'Neighbouring hearths'),
    text: T('Sayburç\'tan Karahantepe\'ye 70 kilometreden fazla. Yine de iki yerde de T biçimli taşlar, sekili yuvarlak yapılar, leoparlar var. Arkeolog Douglas Baird bölgenin kendine özgü bir bütünlük gösterdiğini, bir arada incelenmesi gerektiğini söylüyor. Bu yakınlık nasıl kuruldu: evlilikle, ortak avla, şölenle, armağanla? Taşta kalmadı. "Uzak ateş"ten "Kardeş ocak"a çıkan basamaklar oyunun buluşu.',
      'From Sayburç to Karahantepe it is more than 70 kilometres. Yet both have T-shaped stones, round buildings with benches, and leopards. The archaeologist Douglas Baird speaks of a coherence peculiar to this region and argues for studying it as a whole. How did such closeness come about? Through marriage, shared hunts, feasts, gifts? The stones have not kept that. The steps from "Distant fire" to "Sister hearth" are an invention of the game.'),
    evidence: 'debated', site: REGION, source: 'Archaeology Magazine, 2024', sourceUrl: LINK.magazine,
  },
  feast_guests: {
    title: T('Halata uzanan yabancı eller', 'Guests on the rope'),
    text: T('Göbeklitepe\'yi kazan ekip 2012\'de şunu önerdi: Dağınık avcı toplayıcı topluluklar büyük işler için bir araya geliyor, şölen de onları hem çağırıyor hem birbirine bağlıyordu. Yığınla hayvan kemiği ve büyük taş kaplar bu düşünceye uyuyor. Kaç topluluk, ne sıklıkta, kimin çağrısıyla geldi, bilinmiyor. Tepede sürekli yaşayanların da olduğu artık daha çok konuşuluyor. Komşu tepelerden gelip halatı tutan konuklar bu önerinin oyundaki hâli.',
      'In 2012 the team excavating Göbeklitepe proposed that scattered groups of hunter-gatherers came together for great tasks, and that feasting both drew them there and bound them to each other. Masses of animal bone and large stone vessels fit the idea. How many groups came, how often and at whose call, nobody knows. That some people lived there all the time is discussed more and more. The guests who take hold of the rope are this proposal turned into play.'),
    evidence: 'debated', site: GT, source: 'Dietrich et al. 2012, Antiquity', sourceUrl: LINK.feasting,
  },
  ...YEAR_KNOWLEDGE,
};

/* ------------------------------------------------------------------ campfire tales (original, written for this game) */
export const STORIES = [
  {
    id: 'two_leopards', card: 'sayburc',
    title: T('İki Leoparın Arasındaki Adam', 'The Man Between Two Leopards'),
    pages: [
      { scene: 'leopard', text: T('Çok kış önce bir adam, kardeşinin izini ararken iki leoparın arasına düştü. Biri solundaydı, biri sağında. Arkasında kaya vardı, önünde gece. Elinde ise hiçbir şey yoktu; mızrağını yokuşun başında, yorulunca bırakmıştı.',
        'Many winters ago a man following his brother\'s tracks walked in between two leopards, one to his left, one to his right. Behind him was rock, before him night. His hands were empty; tired, he had left his spear on the slope.') },
      { scene: 'leopard', text: T('Kaçsa sırtını göreceklerdi. Bağırsa sesinin titrediğini duyacaklardı. Adam durdu, nefesini saydı. Leoparlar da durdu; karşılarındaki ne avcı gibi yürüyor ne av gibi davranıyordu. Sen olsan ne yapardın?',
        'If he ran, they would see his back. If he shouted, they would hear his voice shake. So he stood and counted his breaths. The leopards stood too, for this creature walked like no hunter and behaved like no prey. What would you have done?'),
        choices: [
          { text: T('Yavaşça geri çekilirdim.', 'I would back away slowly.'), reply: T('Oma gülümser. "Arkası kayaydı dedim ya. Ama iyi, hiç olmazsa sonuna kadar dinlemeden kaçmıyorsun."', 'Oma smiles. "I did say there was rock behind him. Still, good. At least you do not run before the end of the tale."') },
          { text: T('Ben de öylece dururdum.', 'I would stand still as well.'), reply: T('"Söylemesi kolay," der Oma. "O gece dizleri de durmayı bilseydi, hikâye daha kısa olurdu."', '"Easily said," Oma answers. "If his knees had known how to stand still that night, the tale would be shorter."') },
        ] },
      { scene: 'bull', text: T('Tam o sırada ötede bir boğa homurdandı. Boğanın önünde kardeşi vardı. Yere çömelmiş, elinde bir şey sallıyordu; kimi yılandı der, kimi kuru kabuklardan bir çıngırak. Boğa başını eğmiş, bu tuhaf yaratığı anlamaya çalışıyordu.',
        'Just then a bull snorted close by. In front of it crouched his brother, shaking something in his hand. Some say a snake, some say a rattle of dry husks. The bull had lowered its head, trying to make sense of him.') },
      { scene: 'leopard', text: T('İki kardeş birbirini gördü ama seslenmedi. Biri leoparlara, öteki boğaya bakmayı sürdürdü. Şafak sökerken leoparlar esnedi, boğa ot aradı. Korku bütün gece oturacak yer beklemiş, kimse kenara çekilmeyince kalkıp gitmişti.',
        'The brothers saw each other and did not call out. One watched the leopards, the other the bull. At first light the leopards yawned and the bull looked for grass. Fear had waited all night for a seat. Nobody made room, so it left.') },
      { scene: 'pillar', text: T('Eve döndüklerinde kimse inanmadı. Onlar da gördüklerini taşa oydu: ortada adam, iki yanında leopar, az ötede boğa. O sekiye oturan herkes hâlâ aynı soruyu sorar: O gece kim kimin yanında durdu?',
        'At home nobody believed them. So they cut it into stone: the man in the middle, a leopard on each side, the bull a little further on. Everyone who sits on that bench still asks the same question. Who stood by whom that night?') },
    ],
  },
  {
    id: 'borrowed_dance', card: 'cranes',
    title: T('Turnalardan Ödünç Alınan Dans', 'The Dance Borrowed from the Cranes'),
    pages: [
      { scene: 'river', text: T('Bir zamanlar iki ocağın insanları aynı suyun iki yanında oturur, birbirine tek söz etmezdi. Küslüğün neden çıktığını kimse hatırlamıyordu. Ama önce kimin konuşması gerektiğini herkes biliyordu: karşıdakilerin.',
        'Once the people of two hearths lived on either side of the same water and never exchanged a word. Nobody remembered how the quarrel had started. But everyone knew exactly who ought to speak first: the ones on the other bank.') },
      { scene: 'crane', text: T('Bir sabah turnalar indi. Biri eğildi, öteki karşılık verdi. Biri sıçradı, ardından hepsi. Her turna yanındakinin kanadına yer bırakıyordu. Halka büyüdükçe büyüdü ama kimse dışarıda kalmadı.',
        'One morning the cranes came down. One bowed and another answered. One leapt, and then they all did. Each crane left room for the wing of its neighbour. The circle grew and grew, and still no one was left outside it.') },
      { scene: 'crane', text: T('Bu yakadan topal bir kız suya yürüdü ve turnalar gibi dizini büktü. Karşı yakadan yaşlı bir adam güldü, sonra o da büktü. İki yaka da susmuş, suyun ortasına bakıyordu. Sen hangi yakada olurdun?',
        'From this bank a girl with a limp waded in and bent her knee as the cranes did. On the far bank an old man laughed, then bent his too. Both sides fell quiet and watched the water. Where would you have been?'),
        choices: [
          { text: T('Suya ilk giren ben olurdum.', 'First into the water.'), reply: T('"O zaman ayakların üşürdü," der Oma. "Ama akşam ateşin en iyi yerini sana verirlerdi."', '"Then your feet would have been cold," says Oma. "But that evening they would have given you the best place by the fire."') },
          { text: T('Kıyıda durup izlerdim.', 'On the bank, watching.'), reply: T('"Halkanın bekleyene de ihtiyacı var," der Oma. "Biri ateşe bakmalı, yoksa dönenler neye dönsün?"', '"A circle needs those who wait," says Oma. "Somebody must mind the fire, or what would the dancers go around?"') },
        ] },
      { scene: 'fire', text: T('Akşam olduğunda kimin hangi yakadan geldiği ayağından anlaşılmıyordu; herkes aynı çamura basmıştı. Tek bir ateş yakıldı. Turnalar gün batarken havalandı. Arkalarında birkaç tüy bıraktılar, bir de adımlarını.',
        'By evening nobody\'s feet showed which bank they had come from; they had all stood in the same mud. One fire was lit. As the sun went down the cranes rose, leaving behind a few feathers, and their steps.') },
      { scene: 'crane', text: T('O günden beri halka kurulunca önce diz bükülür, sonra yandakinin yüzüne bakılır. Adımı şaşıran olursa halka durmaz, yavaşlar. Turnalar böyle yapıyordu. Dansı onlardan ödünç aldık; geri isteyen olursa veririz.',
        'Ever since, when a circle forms, we bend the knee first and then look at the face beside us. If someone loses the step, the circle only slows. That was the cranes\' way. We borrowed the dance. If they ask, we shall return it.') },
    ],
  },
  {
    id: 'pebble_girl', card: 'night_sky',
    title: T('Çakıl Sayan Kız', 'The Girl Who Counted Pebbles'),
    pages: [
      { scene: 'stars', text: T('Suri\'nin babası yola çıkarken söz vermişti: "Ceylanlar dönünce ben de dönerim." Suri ceylanların ne zaman döneceğini bilmiyordu. Her gece evin önüne oturdu, göğe baktı ve sepetine bir çakıl attı.',
        'When Suri\'s father set out he made a promise: "I will be back when the gazelles are back." Suri did not know when that would be. So every night she sat outside, looked at the sky and dropped a pebble into her basket.') },
      { scene: 'stars', text: T('Sepet doldu, yanına ikincisi kondu. Suri bu kez yıldızları saymaya kalktı, her birine bir çakıl. Sabaha dere kıyısında küçük taş kalmadı. Gökteki yıldızlar ise bir tane bile eksilmemişti.',
        'The basket filled, and a second one was set beside it. Then Suri tried counting the stars, one pebble for each. By morning there was not a small stone left along the stream, and the sky had not run short by a single star.') },
      { scene: 'stars', text: T('Ninesi yanına oturdu. "Sayma, bak," dedi. "Hepsi her gece gelmez. Şu parlak olan kaç gündür yok, fark ettin mi?" Gerçekten de sabaha karşı ufukta bir yer boştu. Sen göğe bakınca önce neyi ararsın?',
        'Her grandmother sat down beside her. "Do not count. Look," she said. "They do not all come every night. That bright one has been gone for days." It was true: there was an empty place above the horizon. What do you look for first?'),
        choices: [
          { text: T('En parlak yıldızı.', 'The brightest star.'), reply: T('"Herkes onu arar," der Oma. "O da bilir bunu, o yüzden biraz geç gelir."', '"Everyone looks for that one," says Oma. "It knows, too. That is why it comes a little late."') },
          { text: T('Yıldızların arasındaki karanlığı.', 'The dark between the stars.'), reply: T('Oma bir süre susar. "Avcı gözü var sende," der sonunda. "İz de boşlukta durur."', 'Oma is silent for a while. "You have a hunter\'s eye," she says at last. "A track is an empty place, too."') },
        ] },
      { scene: 'stars', text: T('Bir şafak vakti o yıldız, ateşten sıçramış bir kıvılcım gibi ufkun üstünde yeniden belirdi. Suri bağırıp herkesi uyandırdı. Üç gün sonra kuzeydeki düzlük toynak sesiyle doldu. Arkasından babasının ıslığı duyuldu.',
        'Then one dawn the star was back, just above the horizon, like a spark jumped from a fire. Suri shouted until everyone woke. Three days later the northern plain filled with the sound of hooves, and behind it came her father\'s whistle.') },
      { scene: 'river', text: T('Çakılları dereye geri verdiler, yalnızca ikisi Suri\'de kaldı. Birini yıldızın gittiği gün eşiğe koyar, ötekini döndüğü gün yanına yerleştirirdi. Koca gökyüzü böylece iki küçük taşın arasına sığdı.',
        'They gave the pebbles back to the stream, and Suri kept only two. She set one on the doorstep the day the star left, the other beside it the day it returned. So the whole wide sky came to fit between two small stones.') },
    ],
  },
  {
    id: 'empty_place', card: 't_pillars',
    title: T('Ateş Başındaki Boş Yer', 'The Empty Place by the Fire'),
    pages: [
      { scene: 'fire', text: T('Hana öldüğünde ateşin çevresinde bir yer boş kaldı. Kimse oraya oturamadı, kimse halkayı daraltmaya da kıyamadı. Rüzgâr hep o boşluktan giriyor, ateşi hep o yandan eğiyordu.',
        'When Hana died, one place around the fire stayed empty. Nobody could bring themselves to sit there, and nobody had the heart to close the circle. The wind always came in through that gap, and always bent the flames from that side.') },
      { scene: 'pillar', text: T('Çocuklar oraya bir taş dikti. Taş küçüktü, rüzgâr üstünden atladı. Daha büyüğü için komşu tepelere haber gitti. Gelenlerin de kendi ocaklarında boş bir yeri vardı; herkes omzunda bir halatla geldi.',
        'The children stood a stone there, but it was small, and the wind stepped over it. Word went out to the neighbouring hills for help with a bigger one. Those who came had empty places at their own fires. Each brought a rope.') },
      { scene: 'pillar', text: T('Taş doğrulunca biri, "Omuzları geniş olsun," dedi. Yanlarına iki kol, karnına iki el oydular. Beline kemerini taktılar. Sıra yüze gelince herkes sustu. Sen olsan yüzünü yapar mıydın?',
        'As the stone came upright someone said, "Give it broad shoulders." They carved an arm down each side, two hands on the belly, a belt at the waist. When it came to the face, everyone fell silent. Would you have carved it?'),
        choices: [
          { text: T('Yapardım. Unutulmasın.', 'Yes. So she is not forgotten.'), reply: T('"Bir tepede öyle yapmışlar," der Oma. "Demek senin gibi düşünen biri oradan geçmiş."', '"On one of the hills they did just that," says Oma. "So someone who thinks as you do must have passed that way."') },
          { text: T('Boş bırakırdım.', 'No. I would leave it blank.'), reply: T('"Usta da öyle yaptı," der Oma. "Herkes o boşlukta kendi büyüğünü gördü."', '"So did the carver," says Oma. "And everyone saw their own elder in that blank."') },
        ] },
      { scene: 'fire', text: T('O akşam alevler ilk kez dik yandı. Çocuklar taşa yaslandı, büyükler ona doğru konuştu. Kimse Hana geri geldi demedi. Ama tartışma uzayınca herkes önce taşa bakıyor, sonra sesini alçaltıyordu.',
        'That evening the flames stood straight for the first time. The children leaned against the stone and the grown ones talked towards it. Nobody said that Hana had come back. But when an argument dragged on, people glanced at the stone and lowered their voices.') },
      { scene: 'pillar', text: T('Zamanla başka yerler de boşaldı, başka taşlar dikildi, aralarına duvar örüldü. Büyük yapıya girince dikkat et: Halkada hep bir yer açık durur. Unutulmuş değildir. Orası henüz adını bilmediğimiz birinindir.',
        'In time other places fell empty, other stones were raised, and walls were built between them. In the great building, look carefully: one place in the ring is always open. It is not forgotten. It belongs to someone whose name we do not know yet.') },
    ],
  },
  {
    id: 'winter_ember', card: 'hearth_life',
    title: T('Kapı Kapı Dolaşan Köz', 'The Ember That Went from Door to Door'),
    pages: [
      { scene: 'fire', text: T('Bir gece öyle kar yağdı ki sabah kapılar duvar olmuştu. Sekiz evin yedisinde ateş söndü. Sekizincide, yaşlı Meri\'nin ocağında, külün altında badem kadar bir köz kalmıştı. Dışarıda rüzgâr, içeride sessizlik vardı.',
        'One night so much snow fell that by morning every door had become a wall. In seven of the eight houses the fire went out. In the eighth, old Meri\'s hearth still held one ember under the ash, no bigger than an almond.') },
      { scene: 'fire', text: T('Meri közü kendine saklasa akşama kadar ısınırdı. Komşuya gönderse yolda sönebilirdi. İçi oyuk bir boynuza kül doldurdu, közü ortasına yatırdı ve torununun eline verdi. Sen olsan ne yapardın?',
        'Kept at home, the ember would warm Meri until evening. Sent to a neighbour, it might die on the way. She filled a hollow horn with ash, laid the ember inside and gave it to her grandson. What would you have done?'),
        choices: [
          { text: T('Önce kendi ateşimi büyütürdüm.', 'Built up my own fire first.'), reply: T('"Akıllıca," der Oma. "Yeter ki ateş büyüyünce kapıyı da açasın."', '"Sensible," says Oma. "As long as you open the door once it is burning."') },
          { text: T('Hemen komşuya koşardım.', 'Run straight to the neighbours.'), reply: T('"Koşarsan söner," der Oma. "Közü taşıyan yavaş yürür, ama durmaz."', '"Run and it goes out," says Oma. "The one who carries an ember walks slowly, but does not stop."') },
        ] },
      { scene: 'fox', text: T('Çocuk karın üstünde bir tilki izi buldu ve ona basa basa yürüdü; tilkinin geçtiği yerde kar sertti. Her kapıda köze bir kez üflendi, bir ateş yandı, sonra köz yine boynuzuna döndü.',
        'The boy found the tracks of a fox and set his feet in them, for where the fox had gone the snow was firm. At each door they blew on the ember once, a fire caught, and the ember went back into its horn.') },
      { scene: 'fire', text: T('Yedinci kapıya vardığında köz mercimek kadardı. O evin odunu da yağı da bitmişti. Öbür evlerden birer dal, birer parmak yağ geldi. O gün en büyük ateş, hiçbir şeyi kalmamış o evde yandı.',
        'By the seventh door the ember was the size of a lentil. That house had no wood left and no fat. So each of the others brought one branch and one finger of fat, and the biggest fire of the day burned there.') },
      { scene: 'fire', text: T('Bahar gelince herkes kendi ateşini övdü. Meri güldü: "Hepsi benim közüm." Torunu da güldü: "Hepsi tilkinin yolu." O günden beri ortak ocağın külünü dibine kadar temizlemeyiz. Altında o kış uyuyor.',
        'In spring everyone praised their own fire. Meri laughed: "They are all my ember." Her grandson laughed too: "They are all the path of the fox." Since then we never clean the shared hearth down to the ground. That winter is asleep beneath it.') },
    ],
  },
];

/* ------------------------------------------------------------------ the people of the settlement */
const PEOPLE = {
  v1: { role: 'hunter', desc: T('Az konuşur, çok dinler. Kaçırdığı avı anlatan tek avcı.', 'Speaks little, listens a lot. The only hunter who talks about the ones that got away.') },
  v2: { role: 'hunter', desc: T('En uzun izi o sürer. Yolda bulduğu tüyleri çocuklara getirir.', 'Follows a trail longer than anyone. Brings the feathers she finds home to the children.') },
  v3: { role: 'forager', desc: T('Hangi yamacın hangi gün olgunlaşacağını burnuyla bilir.', 'Knows by smell which slope will ripen on which day.') },
  v4: { role: 'forager', desc: T('Sepeti hep taşar, sözü hiç taşmaz. Söğüt dalından ip bükerken düşünür.', 'His basket always overflows, his talk never does. Does his thinking while twisting cord.') },
  v5: { role: 'carver', desc: T('Hayvanları taşa aceleyle değil inatla işler. Tilkinin ayağında hâlâ takılır.', 'Carves animals with stubbornness, not speed. Still struggles with the feet of the fox.') },
  v6: { role: 'carver', desc: T('Büyük yapının üç dikilitaşında onun kazma izi var. Hangileri, söylemez.', 'His pick marks are on three pillars of the great building. He will not say which.') },
  v7: { role: 'hideworker', desc: T('Elinden geçen her derinin kime pelerin olduğunu hatırlar.', 'Remembers whose cloak every hide she worked has become.') },
  v8: { role: 'grinder', desc: T('Sabahın ilk sesi onun taşıdır. Aç gelen kimseyi boş çevirmez.', 'Her stone is the first sound of the morning. Nobody who comes hungry leaves that way.') },
  v9: { role: 'storyteller', desc: T('Herkesin büyüklerini adıyla bilir. Aynı hikâyeyi iki kez aynı anlatmaz.', 'Knows everybody\'s elders by name. Never tells the same tale the same way twice.') },
  v10: { role: 'firekeeper', desc: T('Ortak ocağın közünü bekler. Uyumadığını söyler, horladığını kimse söylemez.', 'Guards the ember of the shared hearth. Says he never sleeps; nobody mentions the snoring.') },
  v11: { role: 'child', desc: T('Her şeyi sorar, cevabı beklemeden bir sonrakini de sorar.', 'Asks about everything, and asks the next thing before the answer comes.') },
  v12: { role: 'child', desc: T('Avcı olacak. Şimdilik kertenkele tutuyor, o da bazen.', 'Going to be a hunter. For now he catches lizards, some of the time.') },
};

/** one entry per person: who they are plus everything they say in the v0.2 conversation panel; v0.4: the residents of the other places too (no job, no ask) */
export const VILLAGERS = { ...Object.fromEntries(Object.entries(PEOPLE).map(([id, p]) => [id, { ...p, ...VILLAGER_TEXTS[id] }])), ...RESIDENT_TEXT };

export const NPC_LINES = {
  hunter: {
    dawn: [
      T('Yayın kirişi gece nem çekmiş. Biraz ateşe tutayım, sesi yerine gelir.', 'The bowstring drank the damp overnight. A little fire and it will find its voice.'),
      T('Ok uçlarını saydım. Dün akşam altıydı, şimdi beş. Çocuklara bakıyorum.', 'I counted the arrowheads. Six last night, five now. I am looking at the children.'),
    ],
    morning: [
      T('Ceylan önce kulağıyla görür. Sen de ayağınla dinle.', 'A gazelle sees with its ears first. So listen with your feet.'),
      T('Kuzeydeki sürü sakin. Sakin sürü, iyi uyumuş sürüdür.', 'The herd to the north is calm. A calm herd is one that slept well.'),
      T('Koşarsan o da koşar. Ondan hızlı olduğunu sanan çok oldu.', 'Run, and it runs. Plenty of people have thought themselves faster.'),
    ],
    noon: [
      T('Bu saatte ceylan bile gölgede. Ondan akıllı görünmeye çalışma.', 'Even the gazelles are in the shade now. Do not try to look cleverer than they are.'),
      T('Mızrağın sargısı gevşemiş. Islak tendon sarıyorum, kuruyunca bırakmaz.', 'The binding on the spear came loose. I wrap it in wet tendon. Once dry, it never lets go.'),
    ],
    afternoon: [
      T('Et bugünün, ilik yarının. Kemikleri sakın atma.', 'The meat is for today, the marrow for tomorrow. Never throw the bones away.'),
      T('Taş çekmeye biz de geliriz. Omuz aynı omuz, hiç olmazsa taş kaçmıyor.', 'We haul the stone too. Same shoulders, and at least a stone does not run off.'),
    ],
    evening: [
      T('Bugünkü av kaç kişiyi doyurdu? Ben onu sayarım, okları değil.', 'How many did today\'s hunt feed? That is what I count, not arrows.'),
      T('Leopar kuzeydoğudaki kayalıklarda. Ben duymadım, ceylanlar duymuş.', 'The leopard is in the rocks to the northeast. I did not hear it. The gazelles did.'),
      T('Büyük öküzü herkes anlatır. Kaçanı anlatan az.', 'Everyone tells of the great bull. Few tell of the one that got away.'),
    ],
    night: [
      T('Uyku da avın parçası. Yarın elin titrerse suçu yaya atma.', 'Sleep is part of the hunt. If your hand shakes tomorrow, do not blame the bow.'),
      T('Kurt sesi uzaktan geliyor. Yaklaşırsa ateşe odun at, yeter.', 'The wolves are far off. If they come closer, put wood on the fire. That is enough.'),
    ],
    advice: [
      T('Sürüye çömelerek yaklaş. Dur, yayı iyice ger, sonra bırak.', 'Crouch when you near the herd. Stop, draw the bow fully, then let go.'),
      T('Göğse giden bir ok, kalçaya giden üç oktan iyidir.', 'One arrow in the chest is worth three in the haunch.'),
      T('Attığın oku ara. Sağlam ok toplanır, yeniden atılır.', 'Look for the arrow you shot. A sound one can be picked up and used again.'),
      T('Bıçaksız ava çıkma. Hayvanı parçalayamazsan kurda çalışmış olursun.', 'Never hunt without a flint blade. If you cannot butcher it, you have worked for the wolves.'),
      T('Kuzeydeki taş duvarlara tek başına gitme. Sürüyü bir yay değil, çok ayak sürer.', 'Do not go to the stone walls in the north alone. Many feet drive a herd, not one bow.'),
    ],
  },
  forager: {
    dawn: [
      T('Başak çiyliyken tane dökülmez. Erken kalkanın sepeti dolar.', 'Wet with dew, the ears hold their grain. The early riser fills the basket.'),
      T('Sepetin dibini ben onardım. Kenarını ören övünsün, taşıyan benim örgüm.', 'I mended the bottom of the basket. Let the rim have the praise. My part does the carrying.'),
    ],
    morning: [
      T('Olgun başak dokununca dağılır. Önce avucunu altına tut.', 'A ripe ear falls apart at a touch. Put your palm under it first.'),
      T('Hepsini toplama. Yerde kalan, gelecek yılın tepesidir.', 'Do not take it all. What stays on the ground is next year\'s hillside.'),
      T('Her otun bir benzeri var. Biri doyurur, öteki gece uyutmaz. Önce bana göster.', 'Every herb has a double. One feeds you, the other keeps you up all night. Show me first.'),
    ],
    noon: [
      T('Gölgede ip büküyorum. El çalışıyor, sırt dinleniyor.', 'I twist cord in the shade. The hands work, the back rests.'),
      T('Bademin acısını dişin söyler. Söylediğine inan.', 'Your teeth will tell you when an almond is bitter. Believe them.'),
    ],
    afternoon: [
      T('Palamudu suya yatırmadan yiyen bir amcam vardı. Bir daha hiç yemedi.', 'An uncle of mine ate acorns without soaking them. He never ate them again.'),
      T('Odunun kurusunu al. Yaş dal önce duman verir, sonra Koru\'yu kızdırır.', 'Take dry wood. A green branch gives you smoke first and an angry Koru after.'),
    ],
    evening: [
      T('Üç tepe dolaştım, bir avuç mercimek buldum. Anlatınca daha çok görünüyor.', 'I walked three hills for one handful of lentils. It sounds like more when I tell it.'),
      T('Menengiç ezilince ateşin kokusu değişir. Çocuklar sofrayı oradan anlar.', 'Crushed pistachio changes the smell of the fire. That is how the children know to come.'),
    ],
    night: [
      T('Yattım ama ayaklarım hâlâ yürüyor. Birazdan onlar da öğrenir.', 'I am lying down but my feet still walk. They will hear about it soon.'),
      T('Gece toplanmaz. Karanlıkta her ot birbirine benzer.', 'Nobody gathers at night. In the dark every plant looks like every other.'),
    ],
    advice: [
      T('Siyez en çok kuzeydoğu yamacında, arpa batıdaki düzlükte.', 'Einkorn is thickest on the northeast slope, barley on the flat ground to the west.'),
      T('Elinde çakmaktaşı bıçak olursa başakları daha çabuk toplarsın.', 'With a flint blade in your hand the ears come away faster.'),
      T('Badem güneydoğuda çok. Kışın ağaca bakma, bir şey bulamazsın.', 'Almonds grow thick to the southeast. Do not bother the trees in winter; there is little on them.'),
      T('Önce bir sepet ör. Kolun değil, sepetin taşısın.', 'Weave a basket first. Let it do the carrying, not your arm.'),
      T('Tuzağı otun sık, ayağın seyrek olduğu yere kur. Tavşan bizim patikayı kullanmaz.', 'Set your snare where the grass is thick and feet are few. A hare does not use our path.'),
    ],
  },
  carver: {
    dawn: [
      T('Sabah ışığı taşa yandan vurur. Eğri neredeyse kendini ele verir.', 'Morning light strikes the stone from the side. Whatever is crooked gives itself away.'),
      T('Dün kırdığım kazmanın yenisini yontuyorum. Taş bunları yiyor, bir türlü doymuyor.', 'I am knapping a new pick. The stone eats them, and it is never full.'),
    ],
    morning: [
      T('Dikilitaş zaten orada yatıyor. Biz yalnızca çevresini boşaltıyoruz.', 'The pillar is already lying there. We only clear away what is around it.'),
      T('Tilkinin kuyruğu kolay, ayağı zor. Zoru sabah yap, akşam yüzün güler.', 'The tail of the fox is easy, the foot is hard. Do the hard part in the morning.'),
      T('Acele vuran çok toz çıkarır, az iş.', 'A hurried hand makes plenty of dust and little else.'),
    ],
    noon: [
      T('Gölge kısaldı, kabartma düzleşti. Bu saatte göz yanılır, el dinlensin.', 'The shadows are short and the relief looks flat. The eye is easily fooled now, so rest the hand.'),
      T('Toz boğazıma oturmuş. Su içmeden konuşursam sözüm de taş olur.', 'The dust has settled in my throat. Let me drink, or my words will turn to stone.'),
    ],
    afternoon: [
      T('Çevresine kanal aç, altına ağaç kama çak. Taş ayrılırken ses verir, duyarsın.', 'Cut the channel around it, drive wooden wedges below. When it comes free, you will hear it.'),
      T('İpi çekmeden önce herkes birbirine baksın. Taş önce bakışla kalkar.', 'Before we pull the rope, everyone looks at everyone. The stone is lifted with the eyes first.'),
    ],
    evening: [
      T('Büyük yapıda bir yer boş. Geçerken ona bakıyorum, o da bana.', 'One place in the great building is empty. I look at it as I pass, and it looks at me.'),
      T('Ellerim bugün on kış yaşlandı. Yemekten sonra geri gelir.', 'My hands grew ten winters older today. They come back after the meal.'),
      T('Ustaya sormuşlar, "Yüzü nerede?" diye. "Siz tanırsınız," demiş.', 'They asked the old carver, "Where is its face?" He said, "You will know who it is."'),
    ],
    night: [
      T('Taş gece soğuyunca çıtlar. Korkma, yerine alışıyor.', 'Stone cracks its joints when the night cools it. Do not be afraid. It is settling in.'),
      T('Rüyamda da yontuyorum. Orada kazma hiç kırılmıyor.', 'I carve in my dreams as well. There the pick never breaks.'),
    ],
    advice: [
      T('Dikilitaş işi en iyi öğleden sonra yürür. Ocak doğudaki sırtta. Vurgu taşını unutma.', 'The pillar goes best in the afternoon. The quarry is on the ridge to the east. Bring your hammerstone.'),
      T('Vuruşu yerine indir, acele etme. Taş özensizliği saklamaz.', 'Land each blow where it belongs and do not rush. Stone does not hide carelessness.'),
      T('Taşı çekmek için iki ip, dört odun, bir de sana güvenen insanlar gerek. Yemeğini paylaş.', 'To haul the stone you need two cords, four pieces of wood and people who trust you. Share your food.'),
      T('Vurgu taşı bazalttan olur. Yakını güneybatıda, dereye varmadan; bolu uzak doğudaki kayalıkta.', 'A hammerstone is made of basalt. The near one is southwest, before the stream. There is more in the far east.'),
      T('Önce çekirdeği düzelt, sonra vur. Kötü çekirdekten iyi bıçak bekleyen çok taş kırar.', 'Dress the core before you strike. Those who expect good blades from a bad core break a lot of stone.'),
    ],
  },
  hideworker: {
    dawn: [
      T('Gerili deri gece kurumuş. Sabah serinliğinde kazıyınca söz dinler.', 'The stretched hide dried overnight. Scrape it in the cool of the morning and it listens.'),
      T('Kemik bizi bileyledim. Kör biz deriyi değil, sabrı deler.', 'I sharpened the bone awl. A blunt one goes through patience, not through hide.'),
    ],
    morning: [
      T('Önce yağ, sonra kazıyıcı, sonra yine kazıyıcı. Gerisi kol ağrısı.', 'First the fat, then the scraper, then the scraper again. The rest is sore arms.'),
      T('Kötü yüzülmüş deri, bıçağı kimin tuttuğunu söyler. Ben isim vermem.', 'A badly skinned hide tells you who held the blade. I name no names.'),
    ],
    noon: [
      T('Deriyi güneşte bırakma, tahta kesilir. Gölgede ağır ağır kurusun.', 'Do not leave a hide in the sun or it turns to wood. Let it dry slowly, in the shade.'),
      T('Dikişi sık at. Kışın rüzgâr en küçük deliği bilir.', 'Keep your stitches close. In winter the wind knows every little hole.'),
    ],
    afternoon: [
      T('Av gelince önce tendonları ayırın. Sırttaki uzun olanı bana getirin.', 'When the hunt comes in, take out the tendons first. Bring me the long one from the back.'),
      T('Etin yanında durma. Sineklerle kavgam var, arada kalırsın.', 'Do not stand by the meat. I am at war with the flies and you would be in the middle.'),
    ],
    evening: [
      T('Bu pelerin üç ceylan, bir kış, iki de kırık biz eder.', 'This cloak cost three gazelles, one winter and two broken awls.'),
      T('Ateşin rüzgâr altına ben otururum. Kokumu bildiğimden.', 'I sit downwind of the fire. I know what I smell like.'),
    ],
    night: [
      T('Postun tüylü yanını sırtına getir. Sabaha kadar üşümezsin.', 'Turn the furry side of the pelt to your back. You will not be cold before morning.'),
      T('Gözüm karanlıkta dikiş seçmiyor. Kalanını sabah görür.', 'My eyes cannot pick out stitches in the dark. The morning can see to the rest.'),
    ],
    advice: [
      T('Ham deri, biraz yağ, bir kazıyıcı. Üçü tamamsa deri işlenir.', 'A raw hide, a little fat, a scraper. With those three you can work leather.'),
      T('Pelerin için iki işlenmiş deri, iki tendon, bir de kemik biz ister. Kardan önce dik.', 'A cloak takes two worked hides, two tendons and a bone awl. Sew it before the snow.'),
      T('Su tulumun yoksa önce onu yap. Dereyi peşinden getiremezsin.', 'If you have no waterskin, make that first. You cannot bring the stream along.'),
      T('Artan eti kurut. Hafif olur, uzun yola gider; ama susatır, suyunu da al.', 'Dry the meat you do not eat. It is light on a long walk, but it makes you thirsty.'),
      T('Ev kuruyorsan yatağa bir işlenmiş deri ayır. Toprağın soğuğu sırttan girer.', 'If you are building, keep one worked hide for the bed. The cold of the ground comes in through your back.'),
    ],
  },
  grinder: {
    dawn: [
      T('Bu taşın sesi evleri uyandırır. Kızan çıkar, aç kalan çıkmaz.', 'The sound of this stone wakes the houses. Some grumble. Nobody goes hungry.'),
      T('Dizlerim hasırda, sırtım gün doğusuna dönük. Başlayalım.', 'My knees are on the mat, my back is to the sunrise. Let us begin.'),
    ],
    morning: [
      T('Üç avuç başaktan bir avuç kırma çıkar. Kapçığı rüzgârın payı.', 'Three handfuls of ears give one of cracked grain. The husks are the wind\'s share.'),
      T('Bastırma, sür. Ağırlığı taş versin, yolu sen göster.', 'Do not press, push. Let the stone bring the weight. You show it the way.'),
    ],
    noon: [
      T('Öğütme taşını dişliyorum. Yüzü cilalanan taş tane kırmaz, okşar.', 'I am roughening the grinding stone. A polished one does not crack the grain, it strokes it.'),
      T('Lapaya mercimek kat. Tahıl doyurur, mercimek tok tutar.', 'Put lentils in the porridge. Grain fills you, lentils keep you full.'),
    ],
    afternoon: [
      T('Bu el taşı anamındı. Bir yüzünü o aşındırdı, öbürünü ben.', 'This handstone was my mother\'s. She wore down one face, I am working on the other.'),
      T('Boş sepetle gelene laf düşer, dolu sepetle gelene yemek.', 'Come with an empty basket and you get talk. Come with a full one and you get food.'),
    ],
    evening: [
      T('Hamuru kızgın taşa ser, kenarı kalkınca çevir. Konuşmaya dalarsan yanar.', 'Spread the dough on the hot stone and turn it when the edge lifts. Chatter, and it burns.'),
      T('Biri daha gelirse lapaya su katarım. Kimse anlamaz. Sen de anlamadın.', 'If one more comes, I add water to the porridge. Nobody notices. Neither did you.'),
    ],
    night: [
      T('Kollarım yattı, ben hâlâ ayaktayım.', 'My arms have gone to bed. The rest of me is still up.'),
      T('Yarına öğütülmüş tahıl bırakmak güzeldir. Sabahın yükü hafifler.', 'It is good to leave some grain ground for tomorrow. The morning has less to carry.'),
    ],
    advice: [
      T('Üç başak demetinden bir ölçü kırma çıkar. Azla gelirsen boşuna diz çökersin.', 'Three bunches of ears make one measure of cracked grain. Bring fewer and you kneel for nothing.'),
      T('Lapa için kırma tahıl, mercimek ve su ister. Tulumunu doldur da gel.', 'Porridge wants cracked grain, lentils and water. Come with your skin full.'),
      T('Kavrulmuş tahıl kolay iş, hafif yük. Yola çıkarken al.', 'Roasted grain is little work and a light load. Take some when you set out.'),
      T('Karnını en iyi etli tahıl tutar: et, kırma tahıl, bir tutam ot, biraz su.', 'Nothing fills you like meat and grain: meat, cracked grain, a pinch of herbs, some water.'),
      T('Duvar öreceksen önce ye. Aç karnına dizilen taş, eğri dizilir.', 'Eat before you build. Stones laid on an empty stomach are laid crooked.'),
    ],
  },
  storyteller: {
    dawn: [
      T('Rüyanı şimdi anlatma. Sabah hikâyesi aç karna gitmez.', 'Do not tell me your dream yet. A morning tale sits badly on an empty belly.'),
      T('Yaşlının uykusu kuş gibidir. Siz bir döndünüz, ben iki kez uyandım.', 'Old sleep is a bird. You turned over once and I woke up twice.'),
    ],
    morning: [
      T('Herkes iş soruyor. Benim işim unutmamak.', 'Everyone asks what my work is. My work is not forgetting.'),
      T('Turnalara iyi bak. Akşam anlatırken yalan söylersem yüzünden anlayayım.', 'Watch the cranes well. If I lie about them tonight, I want to see it in your face.'),
    ],
    noon: [
      T('Gölgede söz de serinler. Otur, kısasını anlatayım.', 'Words cool down in the shade, too. Sit. I will tell you a short one.'),
      T('Adını bilmediğin bir büyüğün varsa şimdi sor. Ben her zaman burada olmam.', 'If you have an elder whose name you do not know, ask now. I will not always be here.'),
    ],
    afternoon: [
      T('Şu taşı oyan, önce hikâyesini bilecek. Yoksa tilki köstebeğe benzer.', 'Whoever carves that stone must know its story first. Otherwise the fox comes out a mole.'),
      T('Dizim yokuşu sevmiyor. Yokuş da beni özlemiyordur.', 'My knee does not love the slope. I doubt the slope misses me either.'),
    ],
    evening: [
      T('Leoparı anlatırken sesimi kısarım. Leopar için değil, çocuklar yaklaşsın diye.', 'I lower my voice for the leopard. Not because of the leopard. It brings the children closer.'),
      T('Aynı hikâye mi? Aynı. Ama geçen sefer dinleyen bu sen değildin.', 'The same tale? The same. But it was not this you who listened last time.'),
      T('Tam yerinde odun atma. Kıvılcım çıkınca herkes sözü unutuyor.', 'Do not throw wood on at the best part. The sparks fly and everybody forgets the words.'),
    ],
    night: [
      T('Ateş alçalınca kısa hikâye anlatılır. En kısası şu: Sabah oldu.', 'When the fire is low, tell a short tale. The shortest one is this: morning came.'),
      T('Uyumadan önce gidenlerin adını sayarım. Bitirdiğim hiç olmadı.', 'Before I sleep I go through the names of those who left. I have never reached the end.'),
    ],
    advice: [
      T('Hikâye ateşi akşam yanar. Yemeğini erken ye, ocağın başında yer tut.', 'The story fire burns in the evening. Eat early and find a place by the hearth.'),
      T('Ata törenine aşı boyası ve yiyecek götür. Kızıl toprak kuzeybatıdaki yamaçta.', 'Take ochre and some food to the rite of the ancestors. The red earth is on the northwest slope.'),
      T('Suyu şafakta ya da gün batarken dökeriz. Nefesini tut, kanaldan gözünü ayırma.', 'We pour the water at dawn or at dusk. Hold your breath and keep your eyes on the channel.'),
      T('Yalnız kalan çabuk yorulur. Her gün birinin yanına otur.', 'The lonely tire quickly. Sit down beside somebody every day.'),
      T('Taşına kendi çizgini koyabilirsin. Ne olduğunu soran çıkarsa anlatmak sana düşer.', 'You may put a drawing of your own on your stone. If anyone asks what it is, the telling falls to you.'),
    ],
  },
  firekeeper: {
    dawn: [
      T('Külü aç, üfle, bekle. Köz acele edene görünmez.', 'Open the ash, blow, wait. An ember does not show itself to the hasty.'),
      T('Gece üç kez kalktım. Ateş bir kez bile teşekkür etmedi.', 'I got up three times in the night. The fire did not thank me once.'),
    ],
    morning: [
      T('Gündüz ateşi küçük tutarım. Büyük ateş odunu yer, karnımızı doyurmaz.', 'I keep the fire small by day. A big one eats the wood and feeds nobody.'),
      T('Menengiç odunu uzun yanar, söğüt çabuk söner. İkisini karıştır.', 'Pistachio wood burns long, willow is gone at once. Mix the two.'),
    ],
    noon: [
      T('Bu sıcakta ateşin yanında duran bir ben varım. Alıştık birbirimize.', 'In this heat I am the only one beside the fire. We are used to each other.'),
      T('Ocakta taş kızdırıyorum. Suya atınca su kendi kendine kaynar.', 'I am heating stones. Drop them in the water and it boils by itself.'),
    ],
    afternoon: [
      T('Akşama odun az. Bir kucak getiren, en iyi yeri kapar.', 'There is not much wood for tonight. An armful buys the best seat.'),
      T('Duman dik çıkıyor. Yarın hava açık, dizim de aynı fikirde.', 'The smoke goes straight up. Clear tomorrow, and my knee agrees.'),
    ],
    evening: [
      T('Yaklaş ama eteğine dikkat et. Kıvılcım misafir ayırmaz.', 'Come closer, but mind your hem. Sparks do not pick their guests.'),
      T('Bu köz dedemin yaktığı ateşten gelir. Aksini gören olmadı.', 'This ember comes from the fire my grandfather lit. Nobody has seen otherwise.'),
    ],
    night: [
      T('Siz uyuyun. Biri uyanık kalacaksa ben alışkınım.', 'Sleep, all of you. If someone must stay awake, I have the practice.'),
      T('Közün üstünü külle örttüm. Sabaha kadar o da uyusun.', 'I have covered the ember with ash. Let it sleep until morning as well.'),
    ],
    advice: [
      T('Alev sönse de külün altında köz kalır. Önce onu canlandır, sonra odun ekle.', 'When the flames are gone, the ember stays under the ash. Wake it first, then add wood.'),
      T('Soğukta ateşten uzun ayrılma. Titremeye başladıysan dönmek için geç kaldın.', 'In the cold, do not leave the fire for long. If you are shivering, you should already be back.'),
      T('Kendi evinin ocağına da odun at. Soğuk evde uyku dinlendirmez.', 'Feed the hearth in your own house, too. Sleep in a cold house does not rest you.'),
      T('Gece çıkacaksan meşale al. Bir dal, biraz lif, biraz yağ yeter.', 'If you go out at night, take a torch. A branch, some fibre and a little fat will do.'),
      T('Çatıyı bitirmeden ocak kurma. Yağmur köze acımaz, ben de acımam.', 'Do not build a hearth before the roof is done. Rain has no pity on an ember. Neither have I.'),
    ],
  },
  child: {
    dawn: [
      T('Herkesten önce ben uyandım! Koru hariç. O zaten uyumuyormuş.', 'I woke up before everybody! Except Koru. He says he never sleeps.'),
      T('Su taşımaya ben de geliyorum. Yarısını döküyorum ama yarısı kalıyor.', 'I am coming to fetch water. I spill half of it, but half of it stays.'),
    ],
    morning: [
      T('Kertenkele tuttum, kuyruğunu bana bırakıp gitti. Geri ister mi?', 'I caught a lizard and it left me its tail. Will it want it back?'),
      T('Avcılar beni götürmedi. Çok sessizmişim gibi yaptım, inanmadılar.', 'The hunters would not take me. I pretended to be very quiet. They did not believe it.'),
    ],
    noon: [
      T('Büyükler uyuyunca taşlara hayvan çiziyoruz. Bu öküz. Böcek değil!', 'When the big ones sleep we scratch animals on stones. This is a bull. It is not a beetle!'),
      T('Gölge de sıkılıyor bence. Baksana, hep yer değiştiriyor.', 'I think the shade gets bored too. Look, it keeps moving.'),
    ],
    afternoon: [
      T('Taşı çekerken ben de bağırdım. En çok o işe yaradı.', 'I shouted too when they hauled the stone. That was what helped most.'),
      T('Tilkinin tozunu üfledim, hapşırdı! Meğer Daro\'ymuş.', 'I blew the dust off the stone fox and it sneezed! It turned out to be Daro.'),
    ],
    evening: [
      T('Leopar hikâyesinden korkmuyorum. Yakın oturuyorum çünkü üşüdüm.', 'I am not scared of the leopard story. I am sitting close because I am cold.'),
      T('Turna gibi tek ayakta durabiliyorum. Bak! Tamam, şimdi bakma.', 'I can stand on one leg like a crane. Look! All right, do not look now.'),
    ],
    night: [
      T('Uykum yok. Gözlerim kendi kendine kapanıyor.', 'I am not sleepy. My eyes are closing on their own.'),
      T('Yıldızları saydım. Bir sürü, bir de bir tane.', 'I counted the stars. There are lots, and then one more.'),
    ],
    advice: [
      T('Dere güneyde! Patika seni götürüyor, yolu bilmen gerekmiyor.', 'The stream is to the south! The path takes you there, you do not have to know the way.'),
      T('Akşam yemek verince herkes sana gülümsüyor. Denedim, işe yarıyor.', 'If you give people food in the evening, everybody smiles at you. I tried it. It works.'),
      T('Turnalar göl kıyısında. Çömelmezsen hepsi uçuyor.', 'The cranes are by the lake. If you do not crouch, they all fly away.'),
      T('Kırınca içi parlayan taş çakmaktaşıdır. Doğuda biraz, batıda bir sürü var.', 'If a stone is shiny inside when it breaks, it is flint. Some to the east, lots to the west.'),
      T('Tuzağına şafakta bak! İstersen ben bakarım. Parmağımı sokmam, söz.', 'Look at your snare at dawn! I can do it if you like. I will not put my finger in, I promise.'),
    ],
  },
  season: {
    spring: [
      T('Dere bu aralar çok konuşuyor. Kar suyu bitene kadar susmaz.', 'The stream is talkative these days. It will not hush until the snowmelt is gone.'),
      T('Ot bol, başak daha boş. Baharın sepeti yeşildir.', 'Plenty of herbs, but the ears are still empty. Spring fills the basket with green.'),
      T('Turnalar döndü. Artık kışın arkasından konuşabiliriz.', 'The cranes are back. Now we can talk about winter behind its back.'),
    ],
    autumn: [
      T('Badem, menengiç, alıç. Bu mevsim aç kalan, başını kaldırıp ağaca bakmamıştır.', 'Almonds, pistachio, hawthorn. If you go hungry now, you never looked up.'),
      T('Göçen sürü kimseyi beklemez. Eti şimdi kurut.', 'A moving herd waits for nobody. Dry your meat now.'),
      T('Gün kısalıyor. Odun yığını da uzamalı.', 'The days are getting shorter. The woodpile should be getting longer.'),
    ],
    summer: [
      T('Dere inceldi, sözümüz de. Ağzı kuruyan az konuşur.', 'The stream has grown thin and so has our talk. Dry mouths say little.'),
      T('Sabah git, öğlen gölgede ol. Güneşle inatlaşanı geçen yaz sırtımızda getirdik.', 'Go out early, be in the shade by noon. Last summer we carried home the one who argued with the sun.'),
      T('Tulumun boşsa yola çıkma. Kuyruklu yalan gibi uzar o yol.', 'Do not set out with an empty waterskin. That path grows longer like a tall tale.'),
    ],
    winter: [
      T('Kar evin üstünü örttü. Sıcak tutuyor, hakkını yemeyelim.', 'Snow has covered the house. It keeps the warmth in, to give it its due.'),
      T('Bu mevsim insanı postu kadar komşusu da ısıtır.', 'In this season a neighbour warms you as much as a pelt does.'),
      T('Avlar uzakta, geceler uzun. Bugün ne yediysen onu yarın da konuşacağız.', 'The animals are far off and the nights are long. We shall still be discussing today\'s meal tomorrow.'),
    ],
  },
  weather: {
    rain: [
      T('Yağmur deriyi bozar, sohbeti uzatır. İçeri gel.', 'Rain spoils hides and makes talk longer. Come inside.'),
      T('Eşiğe bir sıra taş koy. Su davetsiz girmesin.', 'Set a row of stones on the doorstep, so the water does not come in uninvited.'),
    ],
    snow: [
      T('İzler taze. Hiçbir hayvan karda yalan söyleyemez.', 'The tracks are fresh. No animal can tell a lie in the snow.'),
      T('Kar sesi yutuyor. Arada bir arkana da bak.', 'Snow swallows sound. Look behind you now and then.'),
    ],
    storm: [
      T('Bu havada ağaç altında durulmaz. Duvarın dibine gel.', 'You do not stand under a tree in this. Come in beside the wall.'),
      T('Gök kendi taşlarını yuvarlıyor. Bitirsin, sonra çıkarız.', 'The sky is rolling its own stones. Let it finish, then we go out.'),
    ],
    heat: [
      T('Bugün taşın üstünde et pişer. Sen pişme, gölgeye geç.', 'You could cook meat on that rock today. Do not cook yourself. Get into the shade.'),
      T('Suyu şimdi iç. Susamayı beklersen geç kalırsın.', 'Drink now. If you wait until you are thirsty, you have waited too long.'),
    ],
  },
  advice: [
    T('Önce su, sonra yiyecek, sonra alet. Sırayı şaşıran geri döner.', 'Water first, then food, then tools. Those who mix up the order come back early.'),
    T('Güneşe bak. Gölgen uzadıysa eve dönüş yolunu düşün.', 'Look at the sun. If your shadow has grown long, think about the way home.'),
    T('Yorulunca otur. İnat eden, iki kat yorulur.', 'When you are tired, sit down. Stubbornness tires you twice.'),
    T('Bulduğun tendonu atma. Ok, yay, pelerin: hepsi onunla bağlanır.', 'Never throw away a tendon. Arrow, bow, cloak: it holds them all together.'),
    T('Yaban domuzunun yavrusunu gördüysen annesi de seni görmüştür.', 'If you have seen the piglets, their mother has already seen you.'),
    T('Akşam ateşin başına gel. Aidiyet, birlikte yenen lokmayla büyür.', 'Come to the fire in the evening. Belonging grows with every bite eaten together.'),
  ],
};

/* ------------------------------------------------------------------ daily tasks (ids from src/game/tasks.js) */
export const TASK_TEXT = {
  kindle_ember: { title: T('Közü uyandır', 'Wake the ember'), hint: T('Ortak ocakta külün altındaki közü canlandır; ateş yanıyorsa odun at.', 'Rekindle the ember in the shared hearth, or add wood if the fire still burns.') },
  carry_water: { title: T('Su taşı', 'Carry water'), hint: T('Tulumunu güneydeki derede doldur, üç içimlik suyu taş tekneye boşalt.', 'Fill your waterskin at the stream to the south and empty three draughts into the stone trough.') },
  grind_flour: { title: T('Tahıl öğüt', 'Grind grain'), hint: T('Öğütme taşının başına otur, üç başak demetinden bir ölçü kırma çıkar.', 'Kneel at the grinding stone and turn three bunches of ears into one measure of cracked grain.') },
  gather_cereal: { title: T('Başak topla', 'Gather ears of grain'), hint: T('Altı yabani siyez ya da arpa başağı topla. Siyez kuzeydoğuda, arpa batıda bol.', 'Gather six ears of wild einkorn or barley. Einkorn grows to the northeast, barley to the west.') },
  gather_wild: { title: T('Yaban yiyeceği topla', 'Gather wild food'), hint: T('Ot, mercimek, badem, menengiç, alıç ya da palamut: toplam altı tane yeter.', 'Herbs, lentils, almonds, pistachio, hawthorn or acorns: any six will do.') },
  gather_wood: { title: T('Odun getir', 'Fetch wood'), hint: T('Ağaçların altından dört parça odun ya da düz dal topla.', 'Pick up four pieces of firewood or straight branches from under the trees.') },
  hunt: { title: T('Ava çık', 'Go hunting'), hint: T('Kuzeydeki ceylanlara çömelerek yaklaş. Avını çakmaktaşı bıçakla parçala.', 'Crouch as you near the gazelles to the north. Butcher your catch with a flint blade.') },
  rest_shade: { title: T('Gölgede soluklan', 'Rest in the shade'), hint: T('Bir ağacın ya da duvarın gölgesinde, yahut evinde biraz otur.', 'Sit for a while in the shade of a tree or a wall, or inside your house.') },
  warm_fire: { title: T('Ateşte ısın', 'Warm yourself'), hint: T('Yanan bir ocağın yanında biraz otur, ellerin çözülsün.', 'Sit beside a burning hearth until your hands thaw.') },
  make_tool: { title: T('Bir alet yap', 'Make something useful'), hint: T('Yontma yerinde, örgü köşesinde ya da deri başında bir alet, ip ya da giysi hazırla.', 'At the knapping place, the weaving mat or the hides, make a tool, a cord or something to wear.') },
  quarry_work: { title: T('Taş ocağında çalış', 'Work at the quarry'), hint: T('Vurgu taşını al, doğudaki ocağa git ve dikilitaşın üzerinde bir süre çalış.', 'Take your hammerstone to the quarry in the east and work on the pillar for a while.') },
  butcher: { title: T('Avı işle', 'Work the catch'), hint: T('Bir hayvanı parçala, et kurut ya da ham bir deriyi işle.', 'Butcher an animal, dry some meat or work a raw hide.') },
  share_food: { title: T('Yemeğini paylaş', 'Share your food'), hint: T('Ortak ocakta ya da birine doğrudan iki porsiyon yemek ver.', 'Give away two portions of food, at the shared hearth or to someone in person.') },
  hear_story: { title: T('Hikâye dinle', 'Hear a story'), hint: T('Hava kararınca ortak ocağın başına otur ve Oma\'yı dinle.', 'After dark, sit down by the shared hearth and listen to Oma.') },
  ceremony: { title: T('Bir törene katıl', 'Take part in a rite'), hint: T('Ata töreni, su dökme ya da şölen: hangisine hazırsan ona katıl.', 'The ancestors, the pouring or the feast: join whichever you are ready for.') },
  sleep_home: { title: T('Evinde uyu', 'Sleep at home'), hint: T('Evine dön, ocağına odun at ve en az dört saat uyu.', 'Go home, feed your hearth and sleep for at least four hours.') },
  meet_people: { title: T('İnsanlarla tanış', 'Meet the people here'), hint: T('İki kişinin yanına git, selam ver, adlarını öğren. Henüz konuşmadıklarından başla.', 'Walk up to two people, greet them and learn their names. Start with those you have not spoken to.') },
  help_neighbour: { title: T('Bir komşuya el ver', 'Lend a hand'), hint: T('Birinin istediği şeyi bul ya da yap, sonra kendi eline teslim et.', 'Find or make what someone has asked for, then put it into their hands.') },
  swap_goods: { title: T('Değiş tokuş yap', 'Make an exchange'), hint: T('Sende bol olanı birine götür, karşılığında eksiğini tamamlayacak bir şey al.', 'Take something you have plenty of to a neighbour and come away with something you lack.') },
  teach_child: { title: T('Bir çocuğa öğret', 'Teach a child'), hint: T('Lilu ya da Beno\'yu bul; iz sürmeyi, bitkileri ya da taş yontmayı göster.', 'Find Lilu or Beno and show them how to read tracks, know plants or knap stone.') },
  ask_help: { title: T('Yardım iste', 'Ask for help'), hint: T('Seni tanıyan bir yetişkinden odun, su, yiyecek ya da öğütme işini üstlenmesini rica et.', 'Ask an adult who knows you to take on wood, water, food or grinding.') },
  learn_knap: { title: T('Taş yontmayı öğren', 'Learn to knap'), hint: T('Yontma yerine otur, çekirdeği hazırla, vur, kenarını düzelt. Bir bıçak ya da kazıyıcı çıkar.', 'Sit down at the knapping place. Prepare the core, strike, trim the edge and come away with a blade or a scraper.') },
  set_snare: { title: T('Tuzak kur', 'Set a snare'), hint: T('Bir ip ve iki düz dalla ilmik yap. Evlerden uzakta, otların sık olduğu bir yere kur.', 'Make a noose from one cord and two straight branches. Set it far from the houses, where the grass is thick.') },
  check_snare: { title: T('Tuzağına bak', 'Check your snare'), hint: T('Şafaktan sonra tuzağına uğra. Av varsa al, ilmik boşa kapandıysa topla.', 'Visit your snare after dawn. Take the catch, or pick the snare up if it closed on nothing.') },
  start_house: { title: T('Evine yer seç', 'Choose a place to build'), hint: T('Yerleşimin kıyısındaki işaret taşlarından birine git, evinin biçimini seç, çukuru kazmaya başla.', 'Go to a set of marker stones at the edge of the settlement, choose a shape and begin the pit.') },
  build_house: { title: T('Evini yükselt', 'Work on your house'), hint: T('Taş, odun, ip ve bitki lifi getir, sonra evinin başında bir süre çalış.', 'Bring stone, wood, cord and plant fibre, then work on your house for a while.') },
  journey_first: { title: T('İlk uzun yol', 'The first long road'), hint: T('Yanına yiyecek ve su al, sabah erkenden yol taşından komşu yerleşimlerden birine doğru yola çık.', 'Take food and water and set out early from the cairn towards one of the neighbouring settlements.') },
  journey_all: { title: T('Üç tepe, üç ateş', 'Three hills, three fires'), hint: T('Karahantepe\'yi, Sayburç\'u ve Çakmaktepe\'yi gör. Üçünün de ateşi başında otur.', 'See Karahantepe, Sayburç and Çakmaktepe, and sit by the fire in each of them.') },
  shell_necklace: { title: T('Kabukları ipe diz', 'String the shells'), hint: T('Dört deniz kabuğu, dört boncuk ve bir ipten kolye yap. Kabukları kemik bizle delersin.', 'Make a necklace from four seashells, four beads and a cord. A bone awl will pierce the shells.') },
  obsidian_blade: { title: T('Kara taştan bıçak', 'A blade of black stone'), hint: T('Yontma yerinde bir obsidyen parçasından bıçak çıkar. Çakmaktaşından keskindir, ama çabuk kırılır.', 'At the knapping place, strike a blade from a piece of obsidian. It is sharper than flint and breaks sooner.') },
  guests: { title: T('Konuğu karşıla', 'Receive a guest'), hint: T('Komşu tepelerden biri geldiğinde yanına git, konuş, ateşin başında yer göster.', 'When somebody comes from a neighbouring hill, go to them, talk and show them to a place by the fire.') },
  drive_hunt: { title: T('Sürek avına katıl', 'Join the drive hunt'), hint: T('Sabah kuzeydeki taş duvarların kapısına git. Seni iyi tanıyan iki kişi varsa sürüyü birlikte sürersiniz.', 'In the morning go to the gate of the stone walls in the north. Two people who know you well will help.') },
  ...YEAR_TASKS,
};

/* ------------------------------------------------------------------ rites */
export const RITUAL_TEXT = {
  story: {
    title: T('Hikâye gecesi', 'Story night'),
    intro: T('Yemek bitti, ateş alçaldı. Oma sırtını taşa verdi, çocuklar yavaş yavaş ona doğru kaydı. Konuşmalar birer birer sönüyor. Bu saatte kimse sana iş sormaz. Ateşin başında bir kişilik yer var; otur ve dinle.',
      'The meal is over and the fire is low. Oma leans her back against a stone and the children edge towards her. One by one the conversations go out. Nobody asks about work at this hour. There is room for one more, so sit down and listen.'),
    how: T('Sayfaları sırayla dinle, Oma soru sorunca içinden geleni söyle.', 'Listen page by page, and when Oma asks you something, say what you feel.'),
    done: [
      T('Hikâye bitti, kimse hemen kalkmadı.', 'The tale is over, and nobody gets up right away.'),
      T('Çocuklar uyumuş. Oma son cümleyi yine de söyledi.', 'The children are asleep. Oma said the last sentence all the same.'),
      T('Ateşe bir dal daha atıldı. Bu gece yolun biraz daha kısa.', 'Another branch goes on the fire. Tonight the way home feels shorter.'),
    ],
    evidence: 'reconstruction',
    note: T('Sayburç\'taki kabartma, bu insanların sahneler ve belki hikâyeler kurduğunu gösteriyor. Hikâyelerin sözleri hiçbir yerde kalmadı; burada anlatılanların hepsi bu oyun için yazıldı.',
      'The relief at Sayburç shows that these people composed scenes, and perhaps stories. No words have survived anywhere. Every tale told here was written for this game.'),
  },
  ancestors: {
    title: T('Ata töreni', 'Rite of the ancestors'),
    intro: T('Güneş duvarın ardına indi. Büyük yapının içinde dikilitaşlar uzun gölgeler bırakıyor. Avucunda aşı boyası, yanında bir lokma yiyecek var. Önce taşlar sana sırasını gösterecek, sonra sen her birine dokunup onları anacaksın.',
      'The sun has gone behind the wall. Inside the great building the pillars throw long shadows. You have ochre in your palm and a bite of food beside you. First the stones will show you their order. Then you will touch each one and remember.'),
    how: T('Işıldayan taşların sırasını izle, sonra yürüyerek aynı sırayla dokun.', 'Watch the order in which the stones glow, then walk to them and touch them in that order.'),
    done: [
      T('Taşta kırmızı bir el izi kaldı. Senden önce başkaları da bırakmıştı.', 'A red handprint stays on the stone. Others left theirs before you.'),
      T('Son taşa dokunduğunda herkes aynı anda nefes aldı.', 'As you touched the last stone, everyone drew breath together.'),
      T('Kimse konuşmadı. Yiyecek taşın dibinde kaldı.', 'Nobody spoke. The food stays at the foot of the stone.'),
    ],
    evidence: 'reconstruction',
    note: T('Kafataslarına açılmış oluklar, birindeki aşı boyası izi ve insan biçimli dikilitaşlar gerçek. Taşların ışıldaması, dokunma sırası ve yiyecek sunusu bizim hayalimiz. Bu taşların ataları gösterdiği de kesin değil.',
      'The grooves cut into skulls, the trace of ochre on one of them and the human-like pillars are real. The glow, the order of touching and the food offering are imagined. Nor is it certain that the stones stand for ancestors.'),
  },
  pour: {
    title: T('Su dökme töreni', 'Rite of pouring'),
    intro: T('Taban ana kayadan, deri gibi düz ve serin. İki büyük taş kaidelerinin üstünde susuyor, yüzleri girişe dönük. Uzaktan taşıdığın suyu kayadaki oluğun ağzına getirdin. Su aşağı inip çanağa ulaşana kadar burada kimse nefes almaz.',
      'The floor is living rock, smooth as skin and cool. Two great stones stand silent on their pedestals, facing the way in. You have carried water a long way to the mouth of the groove. Until it has run down and reached the basin, nobody here breathes.'),
    how: T('Suyu taşırmadan, kesmeden dök ve akış bitene kadar nefesini tut.', 'Pour without spilling or stopping, and hold your breath until the water has run through.'),
    done: [
      T('Su çanağa ulaştı. Nefesini bıraktığında taşlar da bıraktı.', 'The water reached the basin. When you let out your breath, so did the stones.'),
      T('Kanal ıslak kaldı, bir yılan gibi parlıyor.', 'The channel is still wet and gleams like a snake.'),
      T('Yukarı çıktığında ışık başka bir renkteydi.', 'When you climbed out, the light had changed colour.'),
    ],
    evidence: 'debated',
    note: T('Sıvıyla yapılan tören fikri Karahantepe\'den geliyor: orada kayaya oyulmuş bir odaya kıvrımlı bir kanal iniyor. Göbeklitepe\'nin kaya tabanlı yapısında böyle bir iz bilinmiyor. Çanak, oluk, nefes tutmak ve görülen düşler bizim eklememiz.',
      'The idea of a rite with liquid comes from Karahantepe, where a winding channel runs down into a room cut from the rock. No such trace is known from the building on the bedrock floor at Göbekli Tepe. The basin, the groove, the held breath and the visions are our addition.'),
  },
  feast: {
    title: T('Şölen', 'The feast'),
    intro: T('Et közde, ekmek kızgın taşta, herkes ayakta. Bu akşam kimse kendi lokmasını saymıyor. Karnı doyan halkaya giriyor, yorulan ateşin başına dönüyor. Yer sert, ayaklar çıplak; adımı kulağınla değil, önce topraktan duyacaksın.',
      'There is meat in the embers, bread on the hot stone, and everyone is on their feet. Tonight nobody counts bites. The full join the circle, the tired go back to the fire. The ground is hard, the feet are bare. You will feel the step through the earth.'),
    how: T('Ayak seslerini dinle ve halkayla aynı anda yere bas.', 'Listen for the footfalls and stamp together with the circle.'),
    done: [
      T('Halka dağıldı, ayak izleri kaldı.', 'The circle has broken up. The footprints remain.'),
      T('Herkes doydu. Bir ağızdan gülündü, sebebini kimse hatırlamıyor.', 'Everyone has eaten. Everyone laughed at once, and nobody remembers why.'),
      T('Küçükler uyuyakaldı, büyükler hâlâ kemik sıyırıyor.', 'The little ones have dropped off to sleep. The big ones are still picking bones.'),
    ],
    evidence: 'debated',
    note: T('Binlerce öğütme taşı ve hayvan kemiği, Göbeklitepe\'de kalabalık yemekler verildiğini düşündürüyor. Mayalı içecek hâlâ tartışmalı. Halka dansının adımlarını ise turna kabartmalarından esinlenerek biz kurduk.',
      'Thousands of grinding stones and animal bones suggest large shared meals at Göbeklitepe. The fermented drink is still debated. The steps of the circle dance are ours, inspired by the reliefs of cranes.'),
  },
  raising: {
    title: T('Dikilitaşın kalkışı', 'Raising the pillar'),
    intro: T('Taş kızaktan indi, dibi yuvasının ağzında. Halatlar gergin, kamalar hazır. Bir zamanlar kayanın içinde yatan şey birazdan ayağa kalkacak. Teshu elini kaldırdı. Herkes yanındakine baktı. Şimdi hepimiz tek bir sırtız.',
      'The stone is off its sledge, its foot at the mouth of the socket. The ropes are taut, the wedges ready. What once lay inside the rock is about to stand. Teshu raises his hand. Everyone looks at the person beside them. Now we are one back.'),
    how: T('Herkes soluğunu verdiği anda çek, aralarda gücünü topla.', 'Pull at the moment everyone breathes out, and gather your strength in between.'),
    done: [
      T('Taş yuvasına oturdu. Yer hafifçe titredi, sonra kimse tek söz etmedi.', 'The stone dropped into its socket. The ground shook a little, and then nobody said a word.'),
      T('Halkadaki boşluk kapandı. Taş ayakta, biz de.', 'The gap in the ring is closed. The stone is standing, and so are we.'),
    ],
    evidence: 'reconstruction',
    note: T('Taş ocakları, yuvalar ve dikilitaşlar gerçek. Nasıl taşınıp dikildiklerine dair doğrudan iz kalmadı. Kızak, halat, kama ve kalabalık, başka yerlerdeki örneklere bakılarak önerilen bir yol; tören ise bütünüyle bizim kurgumuz.',
      'The quarries, the sockets and the pillars are real. No direct trace shows how the stones were moved or raised. Sledge, rope, wedges and a crowd are a method proposed from examples elsewhere. The ceremony is entirely our own.'),
  },
};

/* ------------------------------------------------------------------ day, seasons, tips, endings */
export const PHASE_TEXT = {
  dawn: { title: T('Gün doğumu', 'Dawn'), line: T('Külün altında köz var. Günün ilk işi onu uyandırmak.', 'There is an ember under the ash. The first work of the day is to wake it.') },
  morning: { title: T('Sabah', 'Morning'), line: T('Avcılar kuzeye, toplayıcılar yamaçlara. Sen hangi yola?', 'Hunters go north, foragers to the slopes. Which path is yours?') },
  noon: { title: T('Öğle', 'Noon'), line: T('Gölgeler ayakların dibine çekildi. Eller çalışsın, sırt dinlensin.', 'The shadows have shrunk to your feet. Let the hands work and the back rest.') },
  afternoon: { title: T('Öğleden sonra', 'Afternoon'), line: T('Ocaktan vuruş sesleri geliyor. Ortak iş, ortak omuz ister.', 'The sound of picks comes from the quarry. Shared work wants shared shoulders.') },
  evening: { title: T('Akşam', 'Evening'), line: T('Ateş yandı, yemek bölünüyor. Sana da yer açtılar.', 'The fire is lit and the food is being shared out. They have made room for you.') },
  night: { title: T('Gece', 'Night'), line: T('Sesler alçaldı, yıldızlar yaklaştı. Evin yolunu tut.', 'The voices are low and the stars have come close. Turn towards home.') },
};

export const SEASON_TEXT = {
  spring: {
    intro: T('Kar suyu dereye indi, plato yeşerdi. Turnalar göle kondu, otlar toplanmayı bekliyor. Taş Tepeler\'de yaşamayı öğrenmek için en yumuşak mevsim bu.', 'The snowmelt has reached the stream and the plateau is green. Cranes have settled on the lake and there are herbs to be gathered. No season is gentler for learning to live among the stone hills.'),
    hard: T('Başaklar tam dolmadı, badem ve menengiç daha yok. Geceler hâlâ serin.', 'The ears are not yet full, and there is little nut or fruit to be had. Nights are still cool.'),
  },
  autumn: {
    intro: T('Ağaçlar yüklü: badem, menengiç, alıç. Ceylan sürüleri yolda, günler kısalıyor. Şimdi toplanan, kurutulan ve paylaşılan her şey yaklaşan soğuğa karşı duruyor.', 'The trees are heavy with almonds, pistachio and hawthorn. The gazelle herds are on the move and the days are drawing in. Everything gathered, dried and shared now stands against the coming cold.'),
    hard: T('Yabani tahıl azaldı, sürüler kalıcı değil. Akşam soğuğu erken iner.', 'Wild grain is growing scarce and the herds will not stay. The evening chill comes early.'),
  },
  summer: {
    intro: T('Tahıl olgun, ama gök günlerdir bomboş. Dere inceldi, taş öğlen saatinde elini yakıyor. İşler sabaha ve akşama kaldı; gün ortası gölgenin.', 'The grain is ripe, but the sky has been empty for days. The stream has shrunk and at noon the rock burns your hand. Work belongs to the morning and the evening. The middle of the day belongs to the shade.'),
    hard: T('Su iki kat çabuk tükenir. Tulumsuz uzağa gitme, öğlen güneşinde koşma.', 'Water runs out twice as fast. Do not go far without a waterskin, and never run in the noon sun.'),
  },
  winter: {
    intro: T('Kar platoyu örttü, dere kenarında buz var. Gündüz kısa, sürüler uzakta. Bu mevsimi kimse tek başına çıkaramaz; ateşi, eti ve yeri paylaşanlar bahara varır.', 'Snow covers the plateau and there is ice along the stream. The day is short and the herds are far away. Nobody gets through this season alone. Those who share fire, meat and room reach the spring.'),
    hard: T('Soğuk can yakar, açlık çabuk gelir, toplanacak bitki neredeyse yok. Pelerin ve odun her şeyden önce.', 'The cold hurts, hunger comes fast and there is almost nothing to gather. Cloak and firewood come before all else.'),
  },
};

export const TIPS = [
  T('İlk işin bir vurgu taşı ve çakmaktaşı bıçak olsun. Avı bıçaksız parçalayamazsın.', 'Make a hammerstone and a flint blade first. Without a blade you cannot butcher your catch.'),
  T('Su tulumu, derenin uzağında geçirebileceğin zamanı uzatır. Yazın tulumsuz yola çıkma.', 'A waterskin lets you stay away from the stream longer. In summer, never set out without one.'),
  T('Çömelerek yürürsen hayvanlar seni daha geç fark eder. Koşan ayağın sesini bütün sürü duyar.', 'Animals notice you later when you crouch. The whole herd hears running feet.'),
  T('Yayı tam gerip bırak. Göğse gelen ok, avı uzatmadan bitirir.', 'Draw the bow fully before you let go. An arrow in the chest ends the hunt quickly.'),
  T('Attığın okları geri toplayabilirsin. Yere saplananlara da bak.', 'You can pick up the arrows you shot. Check the ones in the ground, too.'),
  T('Koşmak nefesini, uzun iş gücünü tüketir. İkisi de otururken geri gelir.', 'Running uses up your breath, long work your strength. Both return while you sit.'),
  T('Sıcaklık göstergesinin ortası iyidir. Üşüyorsan ateşe ya da pelerine, terliyorsan gölgeye ve suya git.', 'The middle of the warmth gauge is best. If cold, find a fire or a cloak. If hot, find shade and water.'),
  T('Kürk pelerin kışın hayat kurtarır, yazın bunaltır. Mevsime göre giyin.', 'A fur cloak saves your life in winter and smothers you in summer. Dress for the season.'),
  T('Pişmiş yemek çiğ tahıldan çok daha doyurucudur. Et, kırma tahıl ve otu birlikte pişirmeyi dene.', 'Cooked food fills you far better than nuts and leaves. Try cooking meat, cracked grain and herbs together.'),
  T('Kurutulmuş et hafiftir ve uzun yola iyi gelir. Ama susatır, yanına su al.', 'Dried meat is light and good for long walks. It makes you thirsty, though, so take water.'),
  T('Aidiyet; paylaşınca, konuşunca ve günün işlerine katılınca artar. Dikilitaşı ancak seni benimseyen bir topluluk taşır.', 'Belonging grows when you share, talk and join in the day\'s work. Only people who count you as theirs will haul the pillar.'),
  T('Taş ocağına vurgu taşıyla git; kabartma için bıçak da gerekir. Öğleden sonra herkes oradadır, iş daha çabuk ilerler.', 'Bring a hammerstone to the quarry, and a blade for the relief. In the afternoon everyone is there and the work goes faster.'),
  T('Hayvanın her parçası işe yarar: yağ meşaleye, tendon oka, kemik bize, deri giysiye.', 'Every part of an animal is useful: fat for torches, tendon for arrows, bone for awls, hide for clothing.'),
  T('Evinin ocağı yanıyorsa uyku daha çok dinlendirir. Yatmadan önce odun at.', 'Sleep rests you more when your own hearth is lit. Add wood before you lie down.'),
  T('Leopar ve kurtlar uzak kayalıklarda yaşar. Karşılaşırsan sırtını dönüp koşma; mızrağını kaldır, yavaşça uzaklaş.', 'The leopard and the wolves live in the far rocks. If you meet one, do not turn and run. Raise your spear and move away slowly.'),
  T('Bilgi taşlarındaki işarete bak: Güçlü, tartışmalı ya da canlandırma. Neyi bildiğimizi, neyi hayal ettiğimizi orada yazdık.', 'Look at the mark on each knowledge stone: strong, debated or reconstruction. It tells you what is known and what we imagined.'),
  T('Taş yontmak adım adım yürür: çekirdek, vuruş, düzeltme. Temiz iş, daha keskin ve daha uzun dayanan bir alet verir.', 'Knapping goes step by step: core, strike, trim. Clean work gives a sharper tool that lasts longer.'),
  T('El yaptıkça alışır. Becerilerin Hafıza sayfasında; ilk günkü kaba bıçağa bakıp üzülme, onu herkes yaptı.', 'Hands learn by doing. Your skills are listed under Memory. Do not fret over the rough blade of your first day. Everyone made one.'),
  T('Tuzak yerleşimin yakınında iş görmez. Uzaklaş, sık ot ara. Aynı anda dört tuzağın olabilir; her sabah hepsine uğra.', 'Snares are useless near the settlement. Walk out and look for thick grass. You can have four at a time, so visit them all each morning.'),
  T('Kendi evini kurmak için yerleşimin kıyısındaki işaret taşlarını ara. Duvar çok kireç taşı ister, önceden biriktir.', 'To build a house of your own, look for the marker stones at the edge of the settlement. Walls take a lot of limestone, so save some up.'),
  T('Seni iyi tanıyan bir komşudan evinde çalışmasını iste. Malzeme hazırsa duvar, sen ava gittiğinde de yükselir.', 'Ask a neighbour who knows you well to work on your house. If the material is there, the wall rises even while you are out hunting.'),
  T('Sürek avında sürünün tepesine binme. Arkasında kal, yürü, dur, yine yürü; yolu ona duvarlar gösterir.', 'On a drive hunt, do not crowd the herd. Stay behind it, walk, stop and walk again. The walls will show it the way.'),
];

export const ENDINGS = {
  won: { title: T('Taş ayakta', 'The stone stands'), text: T('Halkadaki boş yer doldu. Yontarken kırdığın kazmaları, paylaştığın lokmaları, birlikte çektiğiniz halatı bu taş hatırlayacak. Sen de artık buralısın. Yarın yine su taşınacak, yine tahıl öğütülecek; hayat, dikilitaşın gölgesinde sürüyor.', 'The empty place in the ring is filled. This stone will remember the picks you broke, the food you shared and the rope you pulled together. You belong here now. Tomorrow there will be water to carry and grain to grind again. Life goes on in the shadow of the pillar.') },
  hunger: { title: T('Açlık', 'Hunger'), text: T('Gücün günler önce tükenmeye başlamıştı, sen yürümeye devam ettin. Huna o akşam yemeği bölerken bir payı ayırdı ve uzun süre kimse ona dokunmadı.', 'Your strength had been leaving you for days, and you kept walking. That evening Huna shared out the food and set one portion aside. For a long time nobody touched it.') },
  thirst: { title: T('Susuzluk', 'Thirst'), text: T('Dere, düşündüğünden biraz daha uzaktı. Seni patikanın gölgesiz yerinde buldular. Çocuklar o günden sonra su taşırken oraya bir avuç döktü.', 'The stream was a little further than you thought. They found you where the path has no shade. From then on, the children poured out a handful there whenever they carried water.') },
  cold: { title: T('Soğuk', 'Cold'), text: T('Önce titredin, sonra titremen durdu ve kar sana yumuşak göründü. Sabah Koru ateşi her zamankinden büyük yaktı. Neden, diye soran olmadı.', 'First you shivered, then the shivering stopped and the snow looked soft. In the morning Koru built the fire higher than usual. Nobody asked him why.') },
  heat: { title: T('Sıcak', 'Heat'), text: T('Güneş tepedeydi, gölge yirmi adım ötede. Seni akşam serinliğinde taşıdılar, yüzünü ıslak otlarla örttüler. Taşlar o gece geç soğudu.', 'The sun was overhead and the shade twenty steps away. They carried you home in the cool of the evening and covered your face with wet grass. The stones were slow to lose their warmth that night.') },
  animal: { title: T('Yaban', 'The wild'), text: T('Hayvan kötü değildi, yalnızca senden önce davrandı. Avcılar izini bulup bir süre başında durdu. Akşam ateşin başında seni anlattılar ve hikâyede hiç korkmadın.', 'The animal meant no evil. It only moved before you did. The hunters found the place and stood there for a while. By the fire that evening they told of you, and in their telling you were not afraid.') },
  exhaustion: { title: T('Tükeniş', 'Exhaustion'), text: T('Bir iş daha, dedin; sonra bir tane daha. Bedenin senden önce yattı. Aletlerini evinin duvarına dizdiler, kimse onları acele kaldırmadı.', 'One more task, you said, and then one more. Your body lay down before you did. They set your tools in a row along the wall of your house, and nobody was in a hurry to move them.') },
  injury: { title: T('Yara', 'The wound'), text: T('Küçük bir yaraydı, büyüdü. Sela bildiği bütün otları denedi, Mirru sargını her gün değiştirdi. Yalnız gitmedin; başucunda hep bir el vardı.', 'It was a small wound, and it grew. Sela tried every herb she knew, and Mirru changed the binding each day. You did not go alone. There was always a hand beside you.') },
};

export const INTRO = [
  T('Bundan yaklaşık on bir bin beş yüz yıl önce. Buzların çekildiği, otların diz boyu olduğu bir plato.', 'About eleven and a half thousand years ago. A plateau where the cold age is ending and the grass stands knee-high.'),
  T('Ne metal var, ne çömlek, ne tarla. Taş var, deri var, ateş var, bir de birbirimiz.', 'There is no metal, no pottery, no field. There is stone, hide and fire, and there is one another.'),
  T('Uzun bir yoldan geldin. Ateşin başında sana yer açtılar, adını sordular.', 'You came by a long road. They made room for you at the fire and asked your name.'),
  T('Büyük yapının halkasında bir taşın yeri boş. O taş hâlâ kayanın içinde bekliyor.', 'In the ring of the great building one stone is missing. It is still waiting inside the rock.'),
];

/* ------------------------------------------------------------------ sources */
export const SOURCES = [
  { label: 'Dietrich, L. et al. (2019). Cereal processing at Early Neolithic Göbekli Tepe, southeastern Turkey. PLOS ONE', url: LINK.cereal },
  { label: 'Gresky, J., Haelm, J., Clare, L. (2017). Modified human crania from Göbekli Tepe. Science Advances', url: LINK.crania },
  { label: 'Arranz-Otaegui, A. et al. (2018). Archaeobotanical evidence reveals the origins of bread 14,400 years ago in northeastern Jordan. PNAS', url: LINK.bread },
  { label: 'Dietrich, O. et al. (2012). The role of cult and feasting in the emergence of Neolithic communities. Antiquity', url: LINK.feasting },
  { label: 'Özdoğan, E. (2022). The Sayburç reliefs: a narrative scene from the Neolithic. Antiquity', url: LINK.sayburc },
  { label: 'Alman Arkeoloji Enstitüsü (DAI), The Tepe Telegrams: The research project', url: LINK.project },
  { label: 'DAI, The Tepe Telegrams: quarries and the unfinished pillar', url: LINK.quarry },
  { label: 'DAI, The Tepe Telegrams: Out for a beer at the dawn of agriculture (2016)', url: LINK.beer },
  { label: 'DAI, The Tepe Telegrams: cranes on the pillars', url: LINK.cranes },
  { label: 'Notroff, J. et al. (2017). More than a vulture: a response to Sweatman and Tsikritsis', url: LINK.sky },
  { label: 'Clare, L. (2020). Göbekli Tepe, Turkey: a brief summary of research (2015-2019). e-Forschungsberichte des DAI', url: LINK.clare },
  { label: 'Taş Tepeler Projesi: Karahantepe', url: LINK.karahan },
  { label: 'TRT Haber (6 Ekim 2025). Karahantepe\'de insan yüzlü dikili taş', url: LINK.face },
  { label: 'Archaeology Magazine (29 Eylül 2025). Life-size human statue found at Göbeklitepe', url: LINK.statue },
  { label: 'Türkiye Today (Kasım 2025). Taş Tepeler\'de yeni heykeller, Bakan Ersoy\'un açıklaması', url: LINK.finds2025 },
  { label: 'Türkiye Today (28 Kasım 2025). Çakmaktepe\'de ceylan kafatasları ve konutlar', url: LINK.cakmak },
  { label: 'Arkeonews (30 Kasım 2025). Sefertepe boncukları ve kafatası odası', url: LINK.sefer },
  { label: 'Habertürk (16 Temmuz 2026). Karahantepe\'de yeni sezon, Necmi Karul', url: LINK.room2026 },
  { label: 'GZT / Anadolu Ajansı (13 Ağustos 2026). Göbeklitepe\'de dörtgen planlı yapılar', url: LINK.dig2026 },
  { label: 'Euronews Türkçe (23 Kasım 2026). Göbeklitepe ve Karahantepe\'den 34 eser', url: LINK.expo2026 },
  { label: 'Live Science (2012). Göbeklitepe obsidyenlerinin kaynakları', url: LINK.obsidian },
  { label: 'Sci.News (2023). Göbeklitepe\'de boyalı yaban domuzu heykeli', url: LINK.boar },
  { label: 'Baysal, E. L., Yelözer, S. (2024). From prehistoric shores: marine shell ornaments, landscape interaction and the Neolithic transition in Anatolia. Journal of Archaeological Science: Reports 53', url: LINK.shells },
  { label: 'Özbaşaran, M., Yelözer, S., Kayacan, N., Duru, G. (2024). Aşıklı Höyük\'ün çocukları. Höyük 13, 1-18', url: LINK.children },
  { label: 'Şahin, F., Massa, M. Mass-hunting in South-west Asia at the dawn of sedentism. Antiquity 99(403), e2 (çevrimiçi 2024)', url: LINK.kites },
  { label: 'Çelik, B., Tolon, K. (2018). Şanlıurfa\'dan Neolitik Dönem Tuzak Alanları. Karadeniz 37', url: LINK.traps },
  { label: 'DAI, The Tepe Telegrams: Chipped stones. What they are and how they can help understand Göbekli Tepe', url: LINK.chipped },
  { label: 'Hübert, T. (2023). Looking at stones all day long. Work of lithics specialists at Göbekli Tepe. DAI, The Tepe Telegrams', url: LINK.lithics },
  { label: 'Pöllath, N., Peters, J. (2023). Distinct modes and intensity of bird exploitation at the dawn of agriculture. Archaeological and Anthropological Sciences 15, 154', url: LINK.birds },
  { label: 'Banning, E. B. (2023). Paradise found or common sense lost? Göbekli Tepe\'s last decade as a pre-farming cult centre. Open Archaeology 9(1)', url: LINK.roofs },
  { label: 'Archaeology Magazine (Mart/Nisan 2024). Discovering a New Neolithic World', url: LINK.magazine },
  { label: 'Taş Tepeler Projesi: Çakmaktepe', url: LINK.cakmakSite },
  { label: 'Şahin, F., Miyake, Y. (2025). Çakmaktepe\'den Avcı-Toplayıcı Yerleşiklere Dair Yeni Veriler. ADerg XXXIV, 1-28', url: LINK.miyake },
  { label: 'Hürriyet Daily News (2025). Sayburç\'ta elliden fazla Neolitik yapı', url: LINK.fifty },
  { label: 'DAI, The Tepe Telegrams: Building big. Incentives for cooperative action of hunter-gatherers at early Neolithic Göbekli Tepe', url: LINK.labour },
  ...YEAR_SOURCES,
];
