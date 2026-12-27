// v0.4 "Taş Tepeler ağı" texts: the three places, the road, the people met there, visitors, shared rites, one story. Pure data, re-exported by content.js.
// Ids come from network.js (EVENTS, RESIDENTS, SITE_RITES) and world/sites.js (REGION).
//
// PLACE_TEXT[site]        {line, arrive:[3], welcome, long, back, meal}   also `home` (no meal). welcome = said by the hosts the first time, arrive = later visits,
//                         long = the stay has become long, back = fits the farewell and the next greeting; home.back = said on coming home
// JOURNEY_TEXT[eventId]   {title, text, choices:{[choiceId]: {label, good, bad}}}   good/bad are one sentence each and true to the numbers in EVENTS.
//                         Outcome 'plain' uses `good`. Two more keys: leg {<season>: {<phase>: [Text]}}, horizon {<sign>: Text}
// RESIDENT_TEXT[id]       {role, desc, greet:[[Text] x5 tiers], about:[{tier, text} x3], barter, thanks:[1], season:{s:[1]}, hour:{phase:[1]}, site:[2], away?}
//                         same shape as VILLAGERS plus season, hour, site. away = what a companion of the same role says at that place (adults only)
// AWAY_TEXT[role]         {road:[2], karahantepe, sayburc, cakmaktepe, back}   the companion from home; every line fits each villager of that role
// VISITOR_TEXT[site]      {come, gift, go, lines:[4]}   lines fit every resident of the place
// RITE_TEXT[id]           {title, intro, how, start?, steps:[{id, text}], done:[3], learned, card, evidence, note}   step ids from src/arch/sites (the first burial step is said when the work begins)
// STORY_LEOPARD_MAN       one more campfire tale in the format of STORIES; told at Sayburç, afterwards by the player
//
// Who is who. Karahantepe thinks in stone and bodies: Ushan (scars), Birra (news and food), Orhu (tells everyone to hold still; made the seated man, with Ushan's ribs),
//   Nanu (last of those who carved the head; dislikes big words), Etti (the order of the rite), Sarru (grit in the flour).
// Sayburç thinks in pictures and stories: Kesh (three pictures), Dalu (sees shapes), Imru (edges, silence), Tellu (hands out parts), Zina + her son Pilu (his father went south for shells).
// Çakmaktepe, hunters of an older way: Baraq (never names the game), his daughter Suna and her daughter Isha (hides), Yami (whispers, carves in secret),
//   Reddu (ashamed of his smell, makes Yami's footwear), Ama (tends the fire for the skulls; same age as Baraq).
import { RESIDENTS } from './network.js';
const T = (tr, en) => ({ tr, en });

/* ------------------------------------------------------------------ places */
export const PLACE_TEXT = {
  karahantepe: {
    line: T('Kayanın içinden bedenlerin çıktığı tepe.', 'The hill where bodies come out of the rock.'),
    arrive: [
      T('Kazma seslerini son sırtı aşmadan duydun.', 'You heard the picks before you crossed the last ridge.'),
      T('Kayaların arasından taş omuzlar görünüyor.', 'Stone shoulders show between the rocks.'),
      T('Toz, duman, bir de kızgın taşta pişen ekmek. Geldin.', 'Dust, smoke, and bread on a hot stone. You are there.'),
    ],
    welcome: T('Uzaktan geldin, omuzların belli ediyor. Otur. Önce su, sonra adın.', 'You have come a long way, your shoulders say so. Sit. Water first, then your name.'),
    long: T('Kaçıncı gecen, sayan kalmadı. Evde ateşine kim bakıyor?', 'Nobody is counting your nights here any more. Who is minding your fire at home?'),
    back: T('Yol seni artık tanıyor. Sekide bir yer senin.', 'The path knows you now. There is a place on the bench that is yours.'),
    meal: T('Et, lapa, bir de Sarru\'nun kaşlarını çatarak uzattığı ikinci pay.', 'Meat, porridge, and a second helping that Sarru handed you with a frown.'),
  },
  sayburc: {
    line: T('Burada kimse bir taşa bakıp susmaz.', 'Nobody here looks at a stone and keeps quiet.'),
    arrive: [
      T('İlk gören Pilu oldu. Seni yere çizmeye başladı bile.', 'Pilu saw you first and is already drawing you in the dirt.'),
      T('Biri bir şey anlatıyor, ötekiler düzeltiyor. Doğru yerdesin.', 'Somebody is telling a story and everybody else is correcting it. This is the right place.'),
      T('Yedi taşın gölgesi yere uzanmış, seninki de yanlarına düştü.', 'Seven stones throw their shadows on the ground, and yours has joined them.'),
    ],
    welcome: T('Dur, öyle kal! Seni böyle anlatacağız: Tozlu, yorgun, şaşkın. Tamam, şimdi otur.', 'Stop, stay like that! This is how we shall tell it: dusty, tired, wide-eyed. Good. Now sit down.'),
    long: T('Bütün hikâyelerimizi dinledin, artık seninkileri anlatıyoruz. Evdekiler merak etmiştir.', 'You have heard all our stories, and now we are telling yours. They will be wondering at home.'),
    back: T('Hikâyenin neresinde kaldığımızı unutma. Biz unutmayız, ama değiştirebiliriz.', 'Remember where we stopped in the story. So shall we, though it may have changed a little.'),
    meal: T('Herkes yedi. Tellu yemeği de anlattı, bir tek onunki soğudu.', 'Everyone ate. Tellu described the food as well, so his was the only share to go cold.'),
  },
  cakmaktepe: {
    line: T('Eski usul avcıların tepesi. Taşları omuzsuz, sözleri kısa.', 'Hunters of the older way. Their stones have no shoulders and their talk is short.'),
    arrive: [
      T('Seni çoktan görmüşler. Kimse bunu söylemedi.', 'They saw you long ago. Nobody mentions it.'),
      T('Rüzgârla birlikte geldin, kokunu bütün tepe aldı.', 'You came with the wind behind you. The whole hill has smelled you.'),
      T('Ateş küçük, çevresi kalabalık.', 'The fire is small. The circle around it is not.'),
    ],
    welcome: T('Gürültülü yürüyorsun. Demek saklayacak bir şeyin yok. Gel.', 'You walk loudly, so you have nothing to hide. Come.'),
    long: T('Av bile bir yerde bu kadar durmaz. Kovmuyoruz. Yalnız, evdekiler izini unutmasın.', 'Even game does not stay in one place this long. We are not sending you off. Only do not let them forget your tracks at home.'),
    back: T('İzini tanıyoruz artık. Gelirken bağırmana gerek yok.', 'We know your track now. No need to call out when you come.'),
    meal: T('Kimse konuşmadı. En yumuşak parça elden ele dolaştı, senin önünde durdu.', 'Nobody spoke. The tenderest piece went from hand to hand and stopped in front of you.'),
  },
  home: {
    line: T('Közünü senin de beklediğin yer.', 'The place where you too have watched over the embers.'),
    arrive: [
      T('Büyük yapının taşlarını uzaktan saydın. Hepsi yerinde.', 'You counted the stones of the great building from far off. They are all there.'),
      T('Çocuklar yol taşına kadar koştu. Beno ikinci geldi, kabul etmiyor.', 'The children ran as far as the cairn. Beno came second and denies it.'),
      T('Koru başını kaldırdı, seni gördü, ateşe bir dal fazla attı.', 'Koru looked up, saw you and put one branch too many on the fire.'),
    ],
    welcome: T('Dönen, giden gibi değildir. Otur da kimi getirdin, bakalım.', 'Those who return are not quite those who left. Sit down and let us see whom you have brought back.'),
    long: T('Yol taşı yerinde duruyor. Ayakların kaşınıyorsa sabahı bekle.', 'The cairn is where it was. If your feet are itching, wait for the morning.'),
    back: T('Huna bir şey sormadan önüne yemek koydu. Lilu her şeyi sordu.', 'Huna put food in front of you and asked nothing. Lilu asked everything.'),
  },
};

/* ------------------------------------------------------------------ the road */
/** lines for stretches without an event; by day the season and the hour both have their say, in the dark only the hour */
const SEASON_LEG = {
  spring: [
    T('Toprak yumuşak, her adımda bir ot kokusu kalkıyor.', 'The ground is soft, and every step lifts a smell of crushed herbs.'),
    T('Sırtın bu yanı yeşil, öbür yanı hâlâ karlı.', 'This side of the ridge is green. The far side still has snow.'),
    T('Turnalar seni geçti, üstelik konuşa konuşa.', 'The cranes have overtaken you, talking all the way.'),
  ],
  summer: [
    T('Otlar kurumuş, yürüdükçe bacağına sürtünüp hışırdıyor.', 'The grass has dried and rustles against your legs.'),
    T('Gölge aramak da yürümekten sayılır.', 'Looking for shade counts as walking.'),
    T('Su azaldıkça her yudum daha uzun düşünülüyor.', 'The less water there is, the longer you think over each mouthful.'),
  ],
  autumn: [
    T('Meşelerin altı palamut dolu. Bir domuz senden önce geçmiş.', 'There are acorns under the oaks. A boar has been here before you.'),
    T('Uzakta bir sürü göçüyor, tozu kendinden önce geliyor.', 'Far off a herd is on the move, and its dust arrives before it.'),
    T('Rüzgâr serin, sırtındaki yük sıcak.', 'The wind is cool. The load on your back is warm.'),
  ],
  winter: [
    T('Kar bütün izleri saklıyor: Tavşan, tilki, bir de sen.', 'The snow keeps every track: hare, fox and you.'),
    T('Nefesin önden gidiyor.', 'Your breath walks ahead of you.'),
    T('Her kayanın rüzgâr almayan yüzünü aramayı öğrendin.', 'You have learned to look for the sheltered side of every rock.'),
  ],
};
const PHASE_LEG = {
  dawn: [
    T('Gün, doğudaki sırtın ucundan sızıyor.', 'The day is leaking over the end of the eastern ridge.'),
    T('Taşlar çiyli. Kuşlar senden önce kalkmış.', 'There is dew on the stones. The birds were up before you.'),
  ],
  morning: [
    T('Gölgen uzun, bacakların taze.', 'Your shadow is long and your legs are fresh.'),
    T('Arkandaki tepe küçüldü, önündeki büyümedi.', 'The hill behind you has shrunk. The one ahead has not grown.'),
  ],
  noon: [
    T('Gölgen ayaklarının altına saklandı.', 'Your shadow has hidden under your feet.'),
    T('Bu saatte senden başka yürüyen yok.', 'Nobody else is out walking now.'),
  ],
  afternoon: [
    T('Güneş yana geçti, taşlar bal rengine döndü.', 'The sun has moved over, and the stones have turned the colour of honey.'),
    T('Omzun yükü saymaya başladı.', 'Your shoulder has begun to count the load.'),
  ],
  evening: [
    T('Uzakta bir duman var, ya da olmasını istiyorsun.', 'There is smoke in the distance, or you would like there to be.'),
    T('Tepeler karardı, birbirlerinden ayırt edilmiyorlar.', 'The hills have gone dark, and you can no longer tell one from another.'),
    T('Kuşlar sustu. Şimdi kendi nefesini duyuyorsun.', 'The birds have stopped. Now you can hear your own breath.'),
  ],
  night: [
    T('Ayak sesin senden büyük.', 'Your footsteps sound bigger than you are.'),
    T('Yolu gözün bıraktı, ayağın arıyor.', 'Your eyes have lost the path, and your feet are looking for it.'),
    T('Yıldızlar yerinde. Sen de hâlâ yoldasın.', 'The stars are where they belong. You are still on the way.'),
  ],
};
const LEG = Object.fromEntries(Object.entries(SEASON_LEG).map(([s, own]) => [s, Object.fromEntries(Object.entries(PHASE_LEG).map(([p, at]) => [p, p === 'evening' || p === 'night' ? at : [...own, ...at]]))]));
const C = (label, good, bad) => ({ label, good, bad });
export const JOURNEY_TEXT = {
  bearing: {
    title: T('Yol hangi yanda?', 'Which way?'),
    text: T('Patika otların arasında eridi. Önünde birkaç sırt var, hepsi birbirine benziyor. Sana anlatılanı hatırla, sonra ufku ağır ağır tara.',
      'The path has melted into the grass. Ahead lie a few ridges, each much like the next. Remember what you were told about the land, then search the horizon slowly.'),
    choices: {
      go: C(T('Ufka bak', 'Read the horizon'),
        T('Geçidi ilk bakışta buldun, patika öbür yanda seni bekliyormuş.', 'You found the gap at first glance, and the path was waiting on the other side.'),
        T('Yanlış sırtın ardına indin, doğrusunu bulana kadar güneş epey yol aldı.', 'You came down behind the wrong ridge, and the sun had moved a good way before you found the right one.')),
    },
  },
  spring: {
    title: T('Taşın altındaki su', 'Water under the rock'),
    text: T('Kayanın dibinden ince bir su sızıyor. Çamurda kuş ayakları var, bir de tilkininki. Senden önce eğilenlerin dizleri taşta iki çukur açmış.',
      'A thread of water runs out from under the rock. There are bird tracks in the mud, and a fox\'s. The knees of those who bent here before you have worn two hollows in the stone.'),
    choices: {
      rest: C(T('Otur, kana kana iç', 'Sit and drink your fill'),
        T('Ayaklarını suya soktun, içtin, bir daha içtin, kalkmak istemedin.', 'You put your feet in the water, drank, drank again and did not want to get up.'),
        T('Fazla hızlı içtin, karnın bir tepe boyunca çalkalandı, ama bacakların dinlendi.', 'You drank too fast and sloshed all the way up the next hill, but your legs are rested.')),
      fill: C(T('Suyunu al, yürü', 'Take water and go'),
        T('İki avuç içtin, suyunu aldın, yola koyuldun.', 'You drank two handfuls, took your water and set off.'),
        T('Acele edince yarısı koluna aktı, kalanı yine de yeter.', 'In your hurry half of it ran down your arm, but there is enough left.')),
      pass: C(T('Durmadan geç', 'Walk on'),
        T('Suyun sesi arkanda kaldı, adımın bozulmadı.', 'The sound of the water stayed behind you and your stride never broke.'),
        T('Bir sonraki yokuşta suyu düşündün, dönüp bakmadın.', 'On the next slope you thought about the water, and you did not look back.')),
    },
  },
  wolf: {
    title: T('Yanından yürüyen', 'Something keeping pace'),
    text: T('Sırtın üstünde bir kurt, seninle aynı hızda yürüyor. Sen durunca o da duruyor. Aç mı, meraklı mı, henüz belli etmedi.',
      'There is a wolf up on the ridge, walking at your pace. When you stop, it stops. Hungry or merely curious, it has not let on.'),
    choices: {
      torch: C(T('Meşaleyi yak, üstüne yürü', 'Light the torch, walk at it'),
        T('Alev parlayınca kurt kulaklarını yatırdı, sırtın öbür yanına indi.', 'The flame leapt up, and the wolf laid back its ears and went down the far side of the ridge.'),
        T('Rüzgâr alevi yüzüne savurdu, ama kurt senden önce vazgeçti.', 'The wind blew the flame back in your face, but the wolf gave up before you did.')),
      detour: C(T('Geniş bir yay çiz', 'Go the long way round'),
        T('Yolun uzadı, bacakların sızladı, kurt da bir süre sonra başka işine baktı.', 'The way grew longer and your legs ached, and after a while the wolf found other business.'),
        T('Dikenlerin arasından dolandın, yorgun çıktın, kurt çoktan gitmişti.', 'You went round through the thorns and came out tired, and the wolf had long since left.')),
      press: C(T('Aldırma, yürü', 'Pay it no heed'),
        T('Dönüp bakmadın, kurt bir taşa oturup seni uğurladı.', 'You never turned your head, and the wolf sat down on a stone and saw you off.'),
        T('Otların içinden bir kez atıldı, baldırında dişlerinin izi kaldı.', 'It came once, low through the grass, and left the mark of its teeth in your calf.')),
    },
  },
  herd: {
    title: T('Rüzgâr senden yana', 'The wind is on your side'),
    text: T('Çukurda ceylanlar otluyor, en yakını bir ok atımı ötede. Rüzgâr onlardan sana esiyor. Kulakları dönüp duruyor, ama başları hâlâ yerde.',
      'Gazelles are grazing in the hollow, the nearest a bowshot away. The wind blows from them to you. Their ears keep turning, but their heads are still down.'),
    choices: {
      hunt: C(T('Yayını ger', 'Draw your bow'),
        T('İkinci ok yerini buldu, eti ve deriyi aldın, gerisini akbabalara bıraktın.', 'The second arrow found its place, and you took meat and hide and left the rest to the vultures.'),
        T('İki ok da otların içine gitti, sürü de çukurdan çıktı.', 'Both arrows went into the grass, and the herd went out of the hollow.')),
      watch: C(T('Çömel, seyret', 'Crouch and watch'),
        T('Bir yavru sebepsiz yere üç kez sıçradı, gülmemek zor oldu.', 'A young one leapt three times for no reason at all, and it was hard not to laugh.'),
        T('Dizin uyuştu, sürü ağır ağır gitti, geriye ezilmiş otlar kaldı.', 'Your knee went numb and the herd drifted off, leaving flattened grass behind.')),
      pass: C(T('Ürkütmeden geç', 'Slip past them'),
        T('Rüzgârın altından dolandın, sürünün haberi olmadı.', 'You went by downwind, and the herd never knew.'),
        T('Ayağının altında bir dal kırıldı, çukur bir anda boşaldı.', 'A twig snapped under your foot, and the hollow was empty at once.')),
    },
  },
  rain: {
    title: T('Gök aşağı indi', 'The sky comes down'),
    text: T('Önce uzak tepe silindi, sonra yakındaki. Damlalar badem kadar. İleride, altına ancak oturularak sığılan bir kaya saçağı var.',
      'First the far hill vanished, then the near one. The drops are as big as almonds. Ahead there is a ledge of rock, just high enough to sit under.'),
    choices: {
      shelter: C(T('Kayanın altında bekle', 'Wait under the ledge'),
        T('Yağmur geçene kadar sırtını taşa verdin, kuru ve dinlenmiş kalktın.', 'You leaned on the rock until it passed, and got up dry and rested.'),
        T('Yağmur inat etti, güneş epey yol aldı, ama kuru kaldın ve biraz dinlendin.', 'The rain was stubborn and the sun had moved a good way, but you stayed dry and got some rest.')),
      walk: C(T('Başını eğ, yürü', 'Head down and walk'),
        T('Yağmur ensenden girip topuğundan çıktı, sen yine de durmadın.', 'The rain came in at your neck and went out at your heels, and still you did not stop.'),
        T('Çamur her adımda ayağını geri istedi, üşüdün ve yoruldun.', 'The mud wanted your foot back at every step, and you ended up cold and tired.')),
    },
  },
  heat: {
    title: T('Taşlar kızdı', 'The stones are hot'),
    text: T('Yerden kalkan hava titriyor. Kertenkeleler bile ayak değiştiriyor. Az ötede bir menengiç var, gölgesi bir kişilik.',
      'The air rises shivering off the ground. Even the lizards keep changing feet. Not far off stands a wild pistachio with shade enough for one.'),
    choices: {
      shade: C(T('Gölgede serinliği bekle', 'Wait in the shade'),
        T('Gölgeyle birlikte ağacın çevresinde döndün, bir yudum içtin, hava serinleyince yola çıktın.', 'You moved round the trunk with the shade, drank a little and set out when the air had cooled.'),
        T('Karıncalar gölgeyi senden önce tutmuştu, yine de uzandın, içtin, uzun kaldın.', 'The ants had claimed the shade first, but you lay down anyway, drank and stayed a long time.')),
      walk: C(T('Başını ört, devam et', 'Cover your head and go on'),
        T('Suyun azaldı, ensen yandı, ama yolun o parçası arkanda kaldı.', 'Your water shrank and your neck burned, but that stretch is behind you.'),
        T('Bir ara taşlarla konuştuğunu fark ettin, içtin, içtin, yine kurudun.', 'At some point you noticed you were talking to the stones, and however much you drank, you stayed dry.')),
    },
  },
  snow: {
    title: T('Yol silindi', 'The path is gone'),
    text: T('Kar artık yukarıdan yağmıyor, yandan geliyor. İzlerin arkanda doluyor. Solda, ağzı alçak bir kaya kovuğu seçiliyor.',
      'The snow has stopped falling and comes from the side. Your tracks are filling in behind you. On the left you can make out a hollow in the rock with a low mouth.'),
    choices: {
      cave: C(T('Kovuğa gir, ateş yak', 'Crawl in and light a fire'),
        T('Odun yandı, parmakların çözüldü, kar dışarıda kendi kendine yoruldu.', 'The wood burned, your fingers thawed, and outside the snow wore itself out.'),
        T('Duman önce senin gözüne kaçtı, ama odun bitene kadar ısındın.', 'The smoke found your eyes first, but you were warm until the wood was gone.')),
      push: C(T('Karın içine yürü', 'Push on through the snow'),
        T('Üşüdün, tükendin, ama bir ayağın hep ötekinin önündeydi.', 'You were cold and worn out, but one foot was always in front of the other.'),
        T('Karın altındaki taşı görmedin, dizinle buldun.', 'You did not see the stone under the snow, and found it with your knee.')),
    },
  },
  travellers: {
    title: T('Üç yabancı', 'Three strangers'),
    text: T('Karşıdan üç kişi geliyor, sırtlarında hasıra sarılı yükler. En öndeki iki elini açıp gösteriyor, boş. Aranızda, oturacak kadar düz bir kaya var.',
      'Three people are coming towards you with bundles wrapped in matting on their backs. The first one opens both hands to show they are empty. Between you lies a rock flat enough to sit on.'),
    choices: {
      share: C(T('Lokmanı bölüş', 'Share your food'),
        T('Yediniz, güldünüz, kalkarken biri avcuna küçük bir deniz kabuğu bıraktı.', 'You ate and laughed, and as you stood up one of them put a small seashell in your palm.'),
        T('Yemek bölününce herkese bir lokma düştü, avcuna konan deniz kabuğu ise sende kaldı.', 'Divided up, the food came to one bite each, but the seashell they put in your palm is yours to keep.')),
      news: C(T('Yoldan haber sor', 'Ask for news of the road'),
        T('Nerede su var, kim nerede konaklamış, hepsini anlattılar, adını da sordular.', 'They told you where the water is and who is camped where, and they asked your name.'),
        T('Sözlerinin yarısını anladın, öbür yarısını elleriyle anlattılar.', 'You understood half their words, and they told you the other half with their hands.')),
      greet: C(T('Selam ver, geç', 'Greet them and pass'),
        T('Elini göğsüne koydun, onlar da koydu, yol hepinize yetti.', 'You laid a hand on your chest, so did they, and the path was wide enough for everyone.'),
        T('Selamını rüzgâr aldı, onlar da başlarıyla yetindi.', 'The wind took your greeting, and they made do with a nod.')),
    },
  },
  flint: {
    title: T('Yamaçtaki yumrular', 'Lumps in the slope'),
    text: T('Yağmur yamacı yarmış. Toprağın içinden yumruk yumruk çakmaktaşı bakıyor, kabukları kemik gibi ak.',
      'Rain has cut the slope open. Flint looks out of the earth in lumps the size of a fist, their skins as white as bone.'),
    choices: {
      take: C(T('İki yumru sök', 'Prise out two lumps'),
        T('Birbirine vurdun, çın diye öttüler, ikisi de sağlam.', 'You knocked them together and they rang, both of them sound.'),
        T('Toprak nazlandı, tırnağın kırıldı, ama iki yumru artık senin.', 'The earth was unwilling and cost you a fingernail, but two lumps are yours.')),
      pass: C(T('Yükün yeter, yürü', 'You carry enough, walk on'),
        T('Yerini aklında tuttun, sırtın buna sevindi.', 'You remembered the place, and your back was glad of it.'),
        T('Üç adım boyunca aklın taşlarda kaldı, ama ayakların dönmedi.', 'For three steps your mind stayed with the stones, but your feet did not turn back.')),
    },
  },
  obsidian: {
    title: T('Kara kırıklar', 'Black splinters'),
    text: T('Kayanın kuytusunda biri oturup taş yontmuş. Kırıklar yarım halka olmuş, oturduğu yer boş kalmış. Buraların taşı değil bu: Gece gibi kara, kenarından ışık geçiyor.',
      'In the lee of a rock somebody once sat and worked stone. The splinters lie in a half ring around the empty place where they sat. This stone is not from here. It is black as night, and light comes through the edge.'),
    choices: {
      look: C(T('Kırıkların arasına bak', 'Search among the splinters'),
        T('Otların altından avuç kadar bir parça çıktı, unutulmuş ya da bırakılmış.', 'Under the grass lay a piece the size of your palm, forgotten or left on purpose.'),
        T('Çoğu kırıntıydı, sonunda işe yarar bir parça bulabildin.', 'Most of it was crumbs, but in the end you found one useful piece.')),
      pass: C(T('Olduğu gibi bırak', 'Leave it as it lies'),
        T('Oturanın yerine basmadan geçtin.', 'You went by without treading on the place where they had sat.'),
        T('Bir kırık ayağının altında çıtırdadı, özür diler gibi baktın.', 'One splinter cracked under your foot, and you caught yourself looking sorry.')),
    },
  },
  sorefoot: {
    title: T('Geride kalan adımlar', 'Steps falling behind'),
    text: T('Yol arkadaşın üç sırttır konuşmuyor. Şimdi bir taşa oturdu, ayağını avcuna aldı. Topuğu açılmış. "Bir şeyim yok," diyor.',
      'Your companion has not spoken for three ridges. Now they sit on a stone, holding one foot. The heel is raw. "It is nothing," they say.'),
    choices: {
      carry: C(T('Yükünü sen al', 'Take their load'),
        T('İki yükle yürüdün, omzun sızladı, ama arkandan bir ıslık geliyordu.', 'You walked under two loads with aching shoulders, but there was whistling behind you.'),
        T('İki yük de aynı omza bindi, çok yoruldun, arkadaşın bunu unutmaz.', 'Both loads settled on the same shoulder and wore you out, and your companion will not forget it.')),
      slow: C(T('Onun adımıyla yürü', 'Walk at their pace'),
        T('Ağır ağır gittiniz, güneş sizi geçti, kimse şikâyet etmedi.', 'You went slowly, the sun overtook you, and nobody complained.'),
        T('Her düzlükte durdunuz, yol uzadı, yine de yan yana yürüdünüz.', 'You stopped at every level place and the way grew long, but you walked it side by side.')),
      on: C(T('"Dayanırsın," de, yürü', 'Tell them to bear it'),
        T('Dişini sıkıp yetişti, ama ondan sonra iki laf etmedi.', 'They gritted their teeth and kept up, and hardly said two words after that.'),
        T('Adımları geride kaldı, dönüp baktığında yüzünü çevirdi.', 'The steps dropped back, and when you turned round, they looked away.')),
    },
  },
  fruit: {
    title: T('Kuşların atladığı yer', 'What the birds missed'),
    text: T('Yamacın kıvrımında bir alıç, yanında yaşlı bir badem. Dallarda buruşmuş alıçlar, otların içinde kabuklu bademler duruyor. Kuşlar burayı atlamış.',
      'In a fold of the slope stand a hawthorn and an old almond tree. Wrinkled berries still hang on the one, and nuts lie in the grass under the other. The birds have missed this place.'),
    choices: {
      gather: C(T('Ne varsa topla', 'Gather what there is'),
        T('Alıç, badem, bir de kolunda birkaç diken çiziği.', 'Berries, almonds and a few thorn scratches up your arm.'),
        T('Kurtlularını ayıklamak uzun sürdü, ama kalanlar sağlam.', 'Picking out the wormy ones took a while, but what is left is good.')),
      pass: C(T('Kuşlara bırak', 'Leave it to the birds'),
        T('Bir ardıç kuşu hemen dala kondu, sıra bekliyormuş.', 'A thrush landed at once, as if it had been waiting its turn.'),
        T('Yürürken karnının sesi ayak sesini bastırdı.', 'As you walked on, your stomach was louder than your feet.')),
    },
  },
  camp: {
    title: T('Soğumuş ocak', 'A cold hearth'),
    text: T('Kayanın dibinde üç taş, ortasında eski kül. Çevresinde kırık kemikler ve körelmiş bir kazıyıcı. Biri burada durmuş, karnını doyurmuş, kalkıp gitmiş.',
      'At the foot of the rock are three stones with old ash between them. Around them lie cracked bones and a worn-out scraper. Somebody stopped here, ate their fill, got up and left.'),
    choices: {
      rest: C(T('Sen de otur, dinlen', 'Sit down and rest'),
        T('Rüzgâr almayan yeri onlar bulmuş, sen de orada dinlendin.', 'They had found the one spot out of the wind, and you rested in it.'),
        T('Oturduğun yerden bir kemik çıktı, yine de bacakların hafifledi.', 'There was a bone right where you sat, but your legs were lighter when you got up.')),
      look: C(T('Kalanlara bak', 'Look at what is left'),
        T('Kemiklerin hepsi aynı yerinden kırılmış, ilik seven biriymiş.', 'Every bone was broken at the same spot, so someone here was fond of marrow.'),
        T('Külü karıştırdın, parmağın karardı, kim olduklarını söylemedi.', 'You stirred the ash and blackened your finger, and it did not say who they were.')),
      pass: C(T('Dokunmadan geç', 'Pass without touching'),
        T('Üç taş yerinde kaldı, belki dönerler.', 'The three stones stay where they are, in case their owners come back.'),
        T('Arkana iki kez baktın, kimse yoktu.', 'You looked back twice, and nobody was there.')),
    },
  },
  flood: {
    title: T('Dere yatağına sığmıyor', 'The stream has left its bed'),
    text: T('Dün üstünden atlanan dere bugün bir ceylanı götürür. Su bulanık, dibi görünmüyor. Yukarıda birkaç taş, başını köpükten çıkarmış.',
      'Yesterday you could have jumped this stream. Today it would carry off a gazelle. The water is brown and shows no bottom. Further up, a few stones hold their heads above the foam.'),
    choices: {
      wade: C(T('Suya gir, karşıya geç', 'Wade across'),
        T('Su beline kadar çıktı, nefesini kesti, titreyerek karşıya vardın.', 'The water came up to your waist and took your breath, and you reached the far bank shivering.'),
        T('Dipteki taş döndü, karşı kıyıya ıslak ve dizin kanayarak çıktın.', 'A stone turned under you, and you climbed out on the far bank soaked and with a bleeding knee.')),
      stones: C(T('Yukarıdaki taşları ara', 'Look for the stones upstream'),
        T('Yukarı yürüdün, taştan taşa geçtin, ayağın bile ıslanmadı.', 'You walked upstream and crossed from stone to stone without wetting a foot.'),
        T('Üçüncü taş yoktu, daha yukarı yürüdün, geç ama kuru geçtin.', 'There was no third stone, so you went further up and crossed late but dry.')),
    },
  },
  night: {
    title: T('Karanlık bastı', 'Darkness falls'),
    text: T('Ayağının altını göremiyorsun. Arkası rüzgâr almayan bir kaya buldun. Uzakta bir şey uludu, daha uzakta bir şey cevap verdi.',
      'You can no longer see your own feet. You have found a rock that keeps off the wind. Far away something howled, and further away something answered.'),
    choices: {
      fire: C(T('Ateş yak, uyu', 'Light a fire and sleep'),
        T('Ateş seni bırakmadı, uyandığında külün altında bir köz hâlâ gözünü açık tutuyordu.', 'The fire kept you company, and when you woke one ember was still open under the ash like an eye.'),
        T('Odun şafaktan önce bitti, ama külün ılığı sabaha yetti.', 'The wood ran out before dawn, but the warmth of the ash lasted until morning.')),
      dark: C(T('Ateşsiz kıvrıl', 'Curl up without a fire'),
        T('Dizlerini karnına çektin, üşüdün, uyudun, gece başka bir şey istemedi.', 'You pulled up your knees, froze and slept, and the night asked nothing more of you.'),
        T('Karanlıkta bir şey elini dişledi, sen bağırınca o da korkup kaçtı.', 'Something bit your hand in the dark, and when you yelled it took fright and ran.')),
    },
  },
  leg: LEG,
  /** what the companion (or an elder at home) said about the way */
  horizon: {
    ridge: T('Uzun sırtı bul, yatan bir öküze benzer. Başının olduğu uçtan geçilir.', 'Find the long ridge, the one like a bull lying down. You cross at the end where its head is.'),
    twin: T('İki tepe vardır, kardeş gibi yan yana. Yol aralarından iner.', 'There are two hills side by side, like sisters. The way goes down between them.'),
    flat: T('Üstü düz bir tepe göreceksin, biri eliyle silmiş gibi. Dibinden yürü.', 'You will see a hill with a flat top, as if a hand had wiped it. Walk along its foot.'),
    notch: T('Sırtta bir çentik var, kırık diş gibi. Rüzgâr oradan girer, sen oradan çık.', 'There is a notch in the ridge, like a broken tooth. The wind comes in there. You go out there.'),
    lonetree: T('Tek başına duran bir menengiç ara. Yanında başka ağaç varsa o değildir.', 'Look for a wild pistachio standing alone. If there is another tree beside it, that is not the one.'),
    sun_left: T('Güneş sol yanağını ısıtsın. Sağını ısıtıyorsa yanlış gidiyorsun.', 'Let the sun warm your left cheek. If it warms the right one, you are going wrong.'),
    sun_right: T('Güneş sağ omzunda dursun, yük gibi. Kayarsa sen de dön.', 'Keep the sun on your right shoulder like a load. If it slips, you turn too.'),
    sun_back: T('Güneşi arkana al, gölgenin peşinden git. Bu sefer yolu o biliyor.', 'Put the sun behind you and follow your shadow. For once it knows the way.'),
  },
};

/* ------------------------------------------------------------------ the eighteen people of the other places */
/** barter: open, little, fair, generous, refuse. season: spring, summer, autumn, winter. hour: early, middle, late part of the day */
const person = ({ desc, greet, about, barter: [open, little, fair, generous, refuse], thanks, season: [spring, summer, autumn, winter], hour: [early, middle, late], site }) => ({
  desc, greet, about: about.map((text, i) => ({ tier: i + 1, text })), barter: { open, little, fair, generous, refuse }, thanks: [thanks],
  season: { spring: [spring], summer: [summer], autumn: [autumn], winter: [winter] },
  hour: { dawn: [early], morning: [early], noon: [middle], afternoon: [middle], evening: [late], night: [late] }, site,
});

const PEOPLE = {
  /* ================================================================ Karahantepe: stone and bodies */
  /* ---------------------------------------------------------------- Ushan: every scar has a name */
  k1: person({
    desc: T('Her yara izinin bir adı var. En büyüğünün adı Merdiven.', 'Every one of his scars has a name. The biggest is called Stairs.'),
    greet: [
      [T('Yeni yüz. Omuzların geniş, adımın kısa. Uzun yoldan gelmişsin.', 'A new face. Broad shoulders, short steps. You have come a long way.'),
        T('Şu izi görüyor musun? Domuz. Şu da kendi mızrağım. Sorma.', 'See this scar? Boar. And this one is my own spear. Do not ask.')],
      [T('Topallamıyorsun. İyi, yol seni ısırmamış.', 'No limp. Good, the road did not bite you.'),
        T('Ver elini, sıkayım. Hım. Güçlenmişsin.', 'Give me your hand. Hm. You have grown stronger.')],
      [T('Bana yeni bir iz göster, sana eskisini anlatayım.', 'Show me a new scar and I will tell you an old one.')],
      [T('Otur, sırtını sırtıma ver. Avda böyle uyunur, böyle de konuşulur.', 'Sit, lean your back on mine. That is how we sleep on a hunt, and it does for talking too.')],
      [T('Sana bir yara adı ayırdım. Yarası daha yok, acele etme.', 'I have saved a scar name for you. There is no scar yet. Take your time.')],
    ],
    about: [
      T('Dizdeki domuz, koldaki leopar, çenedeki kendi yayım. En büyüğü sırtımda, adı Merdiven. Töreni izlemeye gelmiştim, ilk basamakta ayağım kaydı, ötekilerle de tek tek tanıştım. Etti hâlâ, inişin sırası doğruydu der.',
        'The knee is a boar, the arm a leopard, the chin my own bow. The big one on my back is called Stairs. I had come to watch the rite, slipped on the first step and met all the others on the way down. Etti still says I took them in the right order.'),
      T('Orhu\'nun yonttuğu adamın kaburgalarını gördün mü? Onlar benim. Kış sonuydu, zayıftım. Kıpırdama dedi, ateşin yanı sıcaktı, kıpırdamadım. Şimdi çocuklar önce taşın kaburgalarını sayıyor, sonra benimkileri. Taşta bir tane eksik çıkıyor.',
        'Have you seen the ribs on the man Orhu carved? They are mine. It was the end of winter and I was thin. He said do not move, and it was warm by the fire, so I did not. Now the children count the stone\'s ribs and then mine. The stone is one short.'),
      T('Bir leopar var, üç kıştır aynı kayada yatıyor. Neden vurmuyorsun diyorlar. Ok yetişmez diyorum. Yetişir. Geçen kış karda uyuyakaldım, uyandığımda izleri çevremde bir tur atmıştı. Üşümüş müyüm diye bakmış gibi. Ödeştik sayılır. Kimseye söyleme.',
        'There is a leopard that has lain on the same rock for three winters. They ask why I do not shoot it. Too far, I say. It is not. Last winter I fell asleep in the snow, and when I woke its tracks went once around me, as if it had come to see whether I was cold. I suppose we are even. Tell nobody.'),
    ],
    barter: [
      T('Koy önüme. Elime almadan konuşmam.', 'Put it down here. I do not talk until I have held it.'),
      T('Bunu tutarken elim utanıyor.', 'My hand is embarrassed to be holding this.'),
      T('Omuz omuza geldik. Al.', 'We stand shoulder to shoulder. Take it.'),
      T('Bunu taşımaya iki kişi gerek. Biri sen olacaksın.', 'It would take two to carry all this. You will be one of them.'),
      T('Olmaz. Bunun izi bile kalmaz insanda.', 'No. A thing like that would not even leave a mark.'),
    ],
    thanks: T('İyi geldi. Yara değil, ama bunun da bir adı olacak.', 'That did me good. It is no wound, but I shall give it a name all the same.'),
    season: [
      T('Baharda eski yaralar kaşınır. En çok da leoparınki.', 'Old scars itch in spring, and the leopard\'s most of all.'),
      T('Bu sıcakta kaya bile terliyor. Sırtını gölgede tut.', 'Even the rock sweats in this heat. Keep your back in the shade.'),
      T('Sürüler yağlandı, bacakları ağırlaştı. Koşacaksan şimdi koş.', 'The herds are fat and heavy on their legs. If you mean to run, run now.'),
      T('Dizim kar diyor. Hiç yanılmadı, keşke yanılsa.', 'My knee says snow. It has never been wrong. I wish it would be.'),
    ],
    hour: [
      T('Bacak soğukken koşulmaz. Önce yürü, sonra düşün, sonra koş.', 'Never run on cold legs. Walk first, then think, then run.'),
      T('Et bölünüyor. Kaburgalar benim, nedenini biliyorsun.', 'We are sharing out the meat. The ribs are mine. You know why.'),
      T('Bu saatte göz dinlenir, kulak işe çıkar.', 'This is when the eyes rest and the ears go to work.'),
    ],
    site: [
      T('Dikmeli odaya inerken kayaya tutun. Ben tutunmadım.', 'Hold on to the rock when you go down to the pillar room. I did not.'),
      T('Sizin tepede taşlar ayakta durur. Bizimkiler oturur, eğilir, bakar. Alışırsın.', 'The stones on your hill stand. Ours sit, lean over and look at you. You get used to it.'),
    ],
  }),

  /* ---------------------------------------------------------------- Birra: knows everyone by what they eat */
  k3: person({
    desc: T('Kimin ne yediğini bilir, gerisini oradan çıkarır.', 'Knows what everybody ate and works out the rest from there.'),
    greet: [
      [T('Dur, tahmin edeyim: Yolda kuru et, sabah hiçbir şey. Yüzünden belli.', 'Let me guess. Dried meat on the road and nothing this morning. It shows.'),
        T('Sizin tepede menengici kabuğuyla mı yersiniz, kabuksuz mu? Ben insanı buradan tanırım.', 'On your hill, do you eat pistachios with the shell or without? That is how I tell people apart.')],
      [T('Geldin! Sana sakladığım bademi ben yedim, ama niyetim iyiydi.', 'You came! I ate the almonds I was saving for you, but I meant well.'),
        T('Duydun mu? Orhu iki gündür lapaya dokunmamış. Kesin yeni taş.', 'Have you heard? Orhu has not touched his porridge for two days. That means a new stone.')],
      [T('Gel, şuraya çökelim. Üç haberim var, biri doğru.', 'Come, sit down over here. I have three pieces of news, and one is true.')],
      [T('Sana kendi çalımı göstereceğim. Üç kişi hariç kimse bilmez.', 'I will show you my own bush. Nobody knows about it, apart from three people.')],
      [T('Sen yokken akşam yemeğinde iki kere adın geçti. İkisini de ben geçirdim.', 'Your name came up twice over supper while you were away. Both times it was me.')],
    ],
    about: [
      T('Burada kaya çok, toprak az. Başak, taşın çatlağında ne varsa ondan çıkar, ben de yere bakarak yürürüm. Yere bakan çok şey görür: Kimin ayağı kimin evine gitmiş, gece kim kalkıp depoya uğramış. Kötü niyetim yok, önümden geçiyor.',
        'We have plenty of rock here and little earth. The grain comes up from whatever has gathered in the cracks, so I walk with my eyes on the ground. You see a lot that way: whose feet went to whose house, who got up at night and visited the stores. I mean no harm. It just passes in front of me.'),
      T('Ushan\'la Sarru bir kış boyu konuşmadı, bir avuç kavrulmuş tahıl yüzünden. Araya girdim, ikisine de ötekinin özür dilediğini söyledim. Barıştılar. Dilemişler miydi? Yok canım. Ama güzel bir özürdü, ben olsam kabul ederdim.',
        'Ushan and Sarru did not speak for a whole winter, over a handful of roasted grain. I stepped in and told each of them that the other was sorry. They made it up. Had anyone said sorry? Of course not. But it was a fine apology. I would have accepted it.'),
      T('Herkesin haberini bilirim, benimkini soran olmaz. Sen sordun. Bir oğlum vardı, üç bahar gördü. En son ne yediğini hatırlıyorum: Alıç. Çekirdeğini avcuma koymuştu. İnsanlara ne yediklerini ondan soruyorum. Doyduklarını bilmek istiyorum galiba.',
        'I know everybody\'s news, and nobody asks for mine. You did. I had a son. He saw three springs. I remember the last thing he ate. It was a hawthorn berry, and he put the stone in my palm. That is why I ask people what they have eaten. I think I want to know that they are full.'),
    ],
    barter: [
      T('Ne getirdin, kimden aldın, o kimden almış? Sırayla anlat.', 'What have you brought, who gave it to you, and who gave it to them? In that order, please.'),
      T('Buna bir haber veririm, o da eski.', 'For that you get one piece of news, and an old one.'),
      T('Tamam. Kimseye söylemem. Akşama kadar.', 'Done. I will tell nobody. Until this evening.'),
      T('Bu kadarını verirsen herkese anlatırım, baştan söyleyeyim.', 'If you give me this much I shall have to tell everyone. I am only warning you.'),
      T('Yok, bunu alırsam arkamdan konuşurlar. O iş benim.', 'No, if I took that they would talk behind my back. That is my job.'),
    ],
    thanks: T('Sağ ol! Akşama kadar bunu duymayan kalmayacak.', 'Thank you! By evening there will be nobody who has not heard of this.'),
    season: [
      T('Çatlaklar yeşerdi. Kaya bahardan anlıyor, biraz yavaş anlıyor.', 'The cracks have gone green. Rock does understand spring, only a little slowly.'),
      T('Başaklar olgun. Sabah çıkmayan, öğlen kendi kavruluyor.', 'The ears are ripe. Go out in the morning, or at noon it is you who gets roasted.'),
      T('Menengiç zamanı! Herkesin parmağı yapış yapış, kim nereye dokunmuş belli.', 'Pistachio time! Everybody has sticky fingers, and you can see what they touched.'),
      T('Kışın yiyecek az, haber çok. Biriyle ötekini idare ediyoruz.', 'In winter there is little food and plenty of news. We make one do for the other.'),
    ],
    hour: [
      T('Hangi evin dumanı geç çıkıyorsa orada küslük vardır.', 'The house where the smoke is late is the house where they quarrelled.'),
      T('Şimdi herkes yiyor, kimse konuşmuyor. Günün en sıkıcı vakti.', 'Now everyone is eating and nobody talks. It is the dullest part of the day.'),
      T('Karanlıkta herkes doğruyu söyler. Yüzü görünmüyor sanır.', 'People tell the truth in the dark. They think you cannot see their faces.'),
    ],
    site: [
      T('Büyük yapıda üçüncü yere oturma, orası Nanu\'nun. Söylemez, bakar.', 'Do not take the third place in the great building. It is Nanu\'s. She will not say so. She will look at you.'),
      T('Yüzlü taşın önünde tahıl öğütürüz. Dedikoduyu ondan iyi dinleyen yok.', 'We grind our grain in front of the stone with the face. Nobody listens to gossip half so well.'),
    ],
  }),

  /* ---------------------------------------------------------------- Orhu: hold still */
  k5: person({
    desc: T('Karşısındakini dinlerken omuzlarının ölçüsünü alır.', 'Takes the measure of your shoulders while you talk.'),
    greet: [
      [T('Kıpırdama. Boynun... Tamam, kıpırdayabilirsin. Hoş geldin.', 'Do not move. That neck... All right, you may move. Welcome.'),
        T('Sizin tepede herkes böyle mi durur? Bütün ağırlığın sol ayağında.', 'Do they all stand like that on your hill? You have all your weight on the left foot.')],
      [T('Yine sen. Geçen seferden beri köprücük kemiğini düşünüyorum.', 'You again. I have been thinking about your collarbone since last time.'),
        T('Bir soluk al. Daha derin. İşte o kaburgayı arıyordum, sağ ol.', 'Breathe in. Deeper. That is the rib I was looking for, thank you.')],
      [T('Otur. Hayır, öyle değil. Yorgun biri gibi otur.', 'Sit down. No, not like that. Sit like someone who is tired.')],
      [T('Seni ezberledim. Karanlıkta yontsam yine sen çıkarsın.', 'I know you by heart. If I carved in the dark, it would still come out as you.')],
      [T('Yeni taşa başladım, senin duruşun geldi. Kaburgalar yine Ushan\'ın.', 'I have begun a new stone, and it has your way of standing. The ribs are Ushan\'s again.')],
    ],
    about: [
      T('Herkes önce yüzü sorar. Yüz sonra gelir. Bir adam oturacaksa önce ağırlığı oturur, sonra sırtı, sonra elleri. Taşa karın yontarken kendi karnımı içeri çekiyormuşum, Sarru söyledi. Demek akşamları ondan ağrıyor.',
        'Everyone asks about the face first. The face comes later. When a man sits, his weight sits first, then his back, then his hands. It seems I pull in my own belly when I carve a belly. Sarru told me. So that is why it aches in the evenings.'),
      T('Oturan adamı yaparken geceleri yanında uyudum. Duvarın dibinde, sekide, sanki o hep oradaymış da biz yapıyı sonradan çevresine örmüşüz. Kim o diye soruyorlar. Ben de soruyorum. Daha söylemedi, ama sabahları bana eskisinden iyi bakıyor.',
        'While I was making the seated man I slept beside him. He sits on the bench against the wall as if he had always been there and we had built the walls around him afterwards. They ask me who he is. I ask him too. He has not said yet, though he looks at me more kindly in the mornings.'),
      T('Babamın yüzünü unuttum. Ellerini biliyorum, sırtını biliyorum, oturuşunu biliyorum. Yüzü yok. Herkese ondan kıpırdama diyorum. Bir gün biri başını çevirecek, ışık yandan gelecek, işte bu diyeceğim. O güne kadar omuz yontuyorum.',
        'I have forgotten my father\'s face. I know his hands, his back, the way he sat. The face is gone. That is why I tell people to hold still. One day somebody will turn their head, the light will come from the side, and I will say, there he is. Until then I carve shoulders.'),
    ],
    barter: [
      T('Elinde öyle tut. Biraz yukarıda. Güzel. Ne istiyorsun?', 'Hold it like that. A little higher. Good. What do you want for it?'),
      T('Bunun bir kolu eksik gibi.', 'This looks as if it has an arm missing.'),
      T('Dengesi yerinde. Kabul.', 'It is well balanced. Agreed.'),
      T('Bu iki kişilik. Öbürü kim?', 'This is enough for two. Who is the other one?'),
      T('Hayır. Bunun kemiği yok.', 'No. It has no bones in it.'),
    ],
    thanks: T('Şu an yüzünde bir şey oldu. Bir daha yapar mısın?', 'Something happened in your face just then. Could you do it again?'),
    season: [
      T('Işık yumuşadı, taştaki hatalarım da yumuşadı. Şikâyetim yok.', 'The light has softened, and so have my mistakes. I am not complaining.'),
      T('Öğlen yontulmaz. Gölge yoksa burun da yok.', 'You cannot carve at noon. Without a shadow there is no nose.'),
      T('Herkes şişmanladı, aldığım ölçüler tutmuyor.', 'Everyone has put on weight, and none of my measures fit.'),
      T('Kışın insanın kemikleri ortaya çıkar. Benim hasadım o zaman.', 'In winter people\'s bones come out. That is when I do my gathering.'),
    ],
    hour: [
      T('Sabah ışığı yandan gelir. Şimdi konuşma, bak.', 'Morning light comes from the side. Do not talk now, look.'),
      T('Kazmamı gördün mü? Ha. Elimdeymiş.', 'Have you seen my pick? Ah. I am holding it.'),
      T('Ateş ışığında yüzler kımıldar. Taşınkiler de.', 'Faces move in firelight. The stone ones as well.'),
    ],
    site: [
      T('Buranın kayasında damar yok. Omuz yaparken kolu da koparmıyor, sağ olsun.', 'The rock here has no seams. You can carve a shoulder and it lets you keep the arm, bless it.'),
      T('Akbabayı gördün mü? Gagasını üç kez yaptım. Üçüncüde bana baktı, bıraktım.', 'Have you seen the vulture? I made the beak three times. The third time it looked at me, so I stopped.'),
    ],
  }),

  /* ---------------------------------------------------------------- Nanu: no big words, please */
  k6: person({
    desc: T('Duvardaki başı yontanlardan bir o kaldı. Büyük laf duyunca gözünü devirir.', 'The last of those who carved the head in the wall. Rolls her eyes at big words.'),
    greet: [
      [T('Başı görmeye mi geldin? Duvarda. Kaçmaz.', 'Come to see the head? It is in the wall. It will not run away.'),
        T('İnerken önüne bak. Herkes başa bakıyor, sonra dizi kanlı bana geliyor.', 'Watch your feet on the way down. They all look at the head, and then they come to me with bleeding knees.')],
      [T('Ha, soru soran. Bugün kaç tane?', 'Ah, the one with the questions. How many today?'),
        T('Otur. Taş soğuk, altına post al.', 'Sit. The stone is cold, put a hide under you.')],
      [T('İyi ki geldin. Gençlere kalsa her şeyin bir anlamı var, yoruldum.', 'Good that you came. If you listen to the young ones, everything means something. It wears me out.')],
      [T('Elini ver, kalkayım. Çekme. Tut, yeter.', 'Give me your hand, I want to get up. Do not pull. Just hold it.')],
      [T('Sabah başa senden söz ettim. Yüzünü buruşturmadı.', 'I told the head about you this morning. It did not make a face.')],
    ],
    about: [
      T('Boynu neden uzun diye soruyorlar. Yılan mı, diyorlar, doğum mu, diyorlar. Kayanın önü çürüktü, sağlam yere kadar geri gittik, boyun uzadı. Hepsi bu. Ama iyi oldu, kapıdan gireni görmek için uzanmış gibi duruyor.',
        'They ask why the neck is so long. Is it a snake, they say, is it a birth. The front of the rock was rotten, so we went back until it was sound, and the neck got longer. That is all. It turned out well, though. It looks as if it had stretched to see who is at the door.'),
      T('Dikmeleri bıraktık, aralarını oyduk. Ters iştir, dikeceğin yere hiç vurmazsın. On bir kişiydik aşağıda, hepimiz öksürüyorduk. Şimdi sessiz diye herkes sesini kısıyor. O zaman duymalıydılar, keçi sürüsü gibiydik.',
        'We left the shafts standing and cut away what lay between them. It is backwards work. You never strike the thing you are making. There were eleven of us down there, all coughing. Now it is quiet, and people lower their voices. They should have heard us then. We sounded like a herd of goats.'),
      T('Bir şey diyeceğim, gülersen seni merdivenden atarım. Her sabah inip ona günaydın diyorum. Beraber yontanların hepsi gitti, bir o kaldı. Sağ gözünü ben açtım, solunu Mesha. Mesha\'yı özleyince sol gözüne bakıyorum.',
        'I will tell you something, and if you laugh I shall throw you down the stairs. Every morning I go down and wish it good day. All the others who carved it are gone. I opened the right eye and Mesha opened the left. When I miss Mesha, I look at the left one.'),
    ],
    barter: [
      T('Uzatma, göster.', 'No speeches. Show me.'),
      T('Gözüm görmüyor sandın herhalde.', 'I suppose you thought my eyes were bad.'),
      T('Olur. Ver de oturayım.', 'Fine. Hand it over, I want to sit down.'),
      T('Bunda bir iş var. Neyse, vazgeçme.', 'There is something behind this. Never mind, do not change your mind.'),
      T('Götür bunu. Şu yandaki uçurum da olur.', 'Take it away. The cliff over there would do.'),
    ],
    thanks: T('İyi. Fazlasını söylersem alışırsın.', 'Good. If I said more, you would get used to it.'),
    season: [
      T('Kar suyu odaya iniyor. Başın çenesine kadar çıkarsa ben karışmam.', 'The snowmelt is running down into the room. If it reaches the chin, that is not my affair.'),
      T('Aşağısı serin. Yazın herkes birden törene merak salıyor.', 'It is cool down there. In summer everybody suddenly takes an interest in rites.'),
      T('Yapraklar odaya düşüyor. Süpüren kim, sor bakalım.', 'The leaves fall into the room. Go on, ask me who sweeps them out.'),
      T('Basamaklar buz tutmuş. İnmek isteyen bana sorsun, ben de olmaz diyeyim.', 'The steps have iced over. Anyone who wants to go down should ask me, so that I can say no.'),
    ],
    hour: [
      T('Şafakta odaya bir parmak ışık girer. Göreceksen o zaman gör.', 'At dawn one finger of light gets into the room. If you want to see it, see it then.'),
      T('Öğlen aşağıya kimse inmez. En sevdiğim kalabalık.', 'Nobody goes down there at noon. That is the crowd I like best.'),
      T('Akşam başın yüzü değişir. Işıktan. Işıktan dedim.', 'In the evening the face changes. It is the light. I said it is the light.'),
    ],
    site: [
      T('Dikmelerin onu kayadan, biri sonradan kondu. Hangisi, bul bakalım.', 'Ten of the shafts grow out of the rock, and one was set there later. See if you can tell which.'),
      T('Bir merdivenden inilir, öbüründen çıkılır. Biri bir kere aynı yerden çıktı, Etti iki gün söylendi.', 'You go down one stair and up the other. Somebody once came back the same way. Etti muttered for two days.'),
    ],
  }),

  /* ---------------------------------------------------------------- Etti: everything has an order */
  k9: person({
    desc: T('Hangi ayağın önce ineceğini bilir. Çarıklarının ters olduğunu bilmez.', 'Knows which foot goes down first. Does not know that his sandals are on the wrong way round.'),
    greet: [
      [T('Dur. Önce sol ayak. Tamam, şimdi hoş geldin.', 'Stop. Left foot first. There, now you are welcome.'),
        T('Yabancı, selam üç adımdan verilir. Sen ikiden verdin. Bir geri.', 'Stranger, one greets from three steps away. You did it from two. One back, please.')],
      [T('Üç adım! Öğrenmişsin. Bu tepede bunu bilen dört kişi var.', 'Three steps! You have learned. There are four people on this hill who know that.'),
        T('Önce selam, sonra su, sonra dert. Buyur, selamdan başla.', 'First the greeting, then water, then troubles. Go ahead, begin with the greeting.')],
      [T('Gel, kulağına söyleyeyim. Sırayı bazen ben de karıştırıyorum.', 'Come, a word in your ear. Now and then I mix up the order myself.')],
      [T('Seninle konuşurken adım saymayı unutuyorum. İyi mi bu, bilemedim.', 'When I talk to you I forget to count steps. I cannot tell whether that is good.')],
      [T('Ben inemez olunca öne biri geçecek. Adını sorarlarsa ne diyeyim?', 'When I can no longer go down, somebody will have to walk in front. If they ask me who, what shall I say?')],
    ],
    about: [
      T('Önce merdiven, sonra dikmeler, sonra baş, sonra su, sonra çıkış. Neden bu sıra? Benden öncekinden böyle gördüm. Bir kere sordum ona. Tersinden yürü de gör, dedi. Yürüdüm. Hiçbir şey olmadı, ama bütün gün içim rahat etmedi.',
        'First the stair, then the pillars, then the head, then the water, then out. Why that order? I had it from the one before me. I asked him once. Walk it backwards and see, he said. I did. Nothing happened, and I felt uneasy all day.'),
      T('Törenin en zor yeri başın önü sanırlar. Değil, çıkış. İnsan aşağıda ne gördüyse yukarıda hemen anlatmak istiyor. Bir kural koydum: İlk taşa kadar susulur. Kendim uydurdum. Dört kış oldu, şimdi bana bu kuralın çok eski olduğunu anlatıyorlar.',
        'They think the hardest part of the rite is in front of the head. It is the way out. Whatever people saw below, they want to tell at once. So I made a rule: nobody speaks before the first stone. I invented it myself. That was four winters ago, and now they explain to me how ancient it is.'),
      T('İlk indiğimde çocuktum, önümde annem yürüyordu. Başın önüne gelince elimi bıraktı. Sıra öyleydi. Şimdi çocuklar inerken yanlarında duruyorum, elim hazır. Sırada böyle bir yer yok. Kimse sormadı, sen de sorma.',
        'I was a child the first time I went down, with my mother in front of me. Before the head she let go of my hand. That was the order. Now when the children go down I stand beside them with my hand ready. There is no such place in the order. Nobody has asked. Do not ask either.'),
    ],
    barter: [
      T('Önce sen koy, sonra ben. Sonra ikimiz bakarız. Sonra susarız.', 'You put yours down, then I put mine. Then we both look. Then we say nothing.'),
      T('Sırası doğru, miktarı eksik.', 'The order was right. The amount was not.'),
      T('Usulünce oldu.', 'That was done properly.'),
      T('Bunun için bir söz vardı. Unuttum. Sağ ol.', 'There was a saying for this. I have forgotten it. Thank you.'),
      T('Bunu nereye koyacağımı bilen bir kural yok.', 'There is no rule that tells me where to put such a thing.'),
    ],
    thanks: T('Bu, sırada yoktu. Daha güzel oldu.', 'That was not in the order of things. It was better.'),
    season: [
      T('Baharda odaya önce su iner, sonra biz. Suyun önüne geçilmez.', 'In spring the water goes down into the room first, and we go after. One does not push in front of water.'),
      T('Sıcakta tören kısa tutulur. Kural değil bu, akıl.', 'In the heat we keep the rite short. That is no rule, only sense.'),
      T('Sonbaharda komşu tepelerden gelirler. Hepsi sağ ayakla. Ne çektiğimi bilemezsin.', 'In autumn they come from the other hills, every one of them right foot first. You have no idea what I go through.'),
      T('Kar basamakların birini yutuyor. Ben yine de sayıyorum.', 'The snow swallows one of the steps. I count it all the same.'),
    ],
    hour: [
      T('Bu sabah üç kere esnedim. İki olacaktı.', 'I yawned three times this morning. It should have been two.'),
      T('Bugün yemek yedim mi ben? Törenin sırası aklımda, bu değil.', 'Have I eaten today? I know the order of the rite, but not that.'),
      T('Güneş iniyor. Aşağı inecek olan şimdi sussun, alışsın.', 'The sun is going down. Those who will go below should fall silent now and get used to it.'),
    ],
    site: [
      T('Büyük yapıda otururken ayağını uzatma. Ortadaki iki taşın arası boş kalır.', 'Do not stretch your legs in the great building. The space between the two stones in the middle stays empty.'),
      T('Geçit töreni akşama doğru başlar. Erken gelen bekler, geç gelen arkadan yürür.', 'The procession begins towards evening. Those who come early wait, those who come late walk at the back.'),
    ],
  }),

  /* ---------------------------------------------------------------- Sarru: strong arms, grit in the flour */
  k8: person({
    desc: T('Unundaki taş tozunu yontu ustalarından bilir. Haklı.', 'Blames the sculptors for the grit in her flour. She is right.'),
    greet: [
      [T('Bir ağız daha. Dişlerin sağlam mı? Burada lazım olur.', 'Another mouth. Are your teeth sound? You will need them here.'),
        T('Elin boş, karnın boş. Bari yüzün dolu, bakıp duruyorsun.', 'Empty hands and an empty belly. At least your eyes are full, the way you stare.')],
      [T('Gel, şu taşı öbür ucundan it. Konuşmak kolay, un zor.', 'Come and push from the other end. Talk is easy, flour is not.'),
        T('Bugünkü lapada taş az. Kutlamaya yetiştin.', 'There is not much grit in the porridge today. You are in time for the celebration.')],
      [T('Payını büyük kestim. Zayıf konuk benim ayıbım olur.', 'I cut you a big share. A thin guest would be my shame.')],
      [T('Ver kolunu, bilek tutuşalım. Kaybeden öğütür.', 'Give me your arm, let us wrestle. The loser grinds.')],
      [T('Bugün öğütmedim, seninle oturacağım diye. Alışma.', 'I have done no grinding today, so that I could sit with you. Do not get used to it.')],
    ],
    about: [
      T('Orhu kazır, toz kalkar, rüzgâr getirir, ben öğütürüm, hep beraber yeriz. Bu tepede herkesin karnında bir parça heykel var. Bir gün hepimiz taş kesilip sekiye oturacağız, o da boşuna yontmuş olacak.',
        'Orhu scrapes, the dust rises, the wind brings it, I grind it in and we all eat it. Everyone on this hill has a bit of statue in their belly. One day we shall all turn to stone and sit down on that bench, and he will have carved for nothing.'),
      T('Büyük taş taşınırken kaç kişi geldi, bilir misin? Ben bilirim, çünkü ben doyurdum. Taşı kimin çektiğini anlatırlar, lapayı kimin karıştırdığını anlatan yok. Bu kollar oradan. Ushan yaralarını gösterir, ben kolumu, o susar.',
        'Do you know how many came when the big stone was moved? I do, because I fed them. They will tell you who pulled. Nobody tells you who stirred. That is where I got these arms. Ushan shows his scars, I show my arm, and he goes quiet.'),
      T('Bu, annemin el taşı. Ortası çukur, avcumun tam yeri. Onun avcu da burada durmuş, onun annesininki de. Herkes gidip oturan adamın önünde susuyor. Ben sabahları elimi buna koyuyorum, biri de elimi tutuyor. Üstüne un çıkıyor.',
        'This was my mother\'s handstone. It has a hollow just where my palm goes. Her palm was there too, and her mother\'s. The others go and fall silent before the seated man. I put my hand on this in the morning, and somebody holds it. And there is flour at the end of it.'),
    ],
    barter: [
      T('Dök şuraya. Önce taşını ayıklarız.', 'Tip it out here. First we pick out the grit.'),
      T('Bununla bir serçe doyar, o da kibarsa.', 'That would feed a sparrow, if it had manners.'),
      T('Oldu. Bileğin sağlammış.', 'Done. You have a strong wrist.'),
      T('Kendine ne bıraktın? Otur, önce bir ye.', 'What have you left for yourself? Sit down and eat something first.'),
      T('Bunu öğütsem toz olur, öğütmesem yine toz.', 'If I grind it, it is dust. If I do not, it is still dust.'),
    ],
    thanks: T('Aç ağzını. Burada teşekkür böyle edilir.', 'Open your mouth. That is how we say thank you here.'),
    season: [
      T('Deponun dibi göründü, otlar yeni çıktı. Lapa bu ara bolca su.', 'We can see the bottom of the stores, and the herbs are barely up. The porridge is mostly water these days.'),
      T('Başak geliyor, kolum gidiyor.', 'The grain comes in and my arm goes.'),
      T('Palamut acıdır. Islatır, öğütür, yine ıslatırsın. İnsan da öyle.', 'Acorns are bitter. You soak them, grind them and soak them again. People are the same.'),
      T('Kışın taş elime yapışıyor. Nefesimle çözüyorum.', 'In winter the stone sticks to my hand. I thaw it with my breath.'),
    ],
    hour: [
      T('Bu tepeyi ben uyandırırım. Beğenmeyen kalksın, öğütsün.', 'I am the one who wakes this hill. Anyone who minds can get up and grind.'),
      T('Toz indi mi? İnmediyse ekmeğin üstünü ört.', 'Has the dust settled? If not, cover the bread.'),
      T('Kemikleri bana getirin. Yarınki suyun tadı onlarda.', 'Bring me the bones. They are what tomorrow\'s broth will taste of.'),
    ],
    site: [
      T('Yüzlü taşın önünde öğütmeyi severim. Hiç değilse biri bana bakıyor.', 'I like grinding in front of the stone with the face. At least somebody is looking at me.'),
      T('Şölen olacaksa bana önceden söyleyin. Herkes töreni düşünür, lapayı kimse.', 'If there is to be a feast, tell me beforehand. Everybody thinks of the rite and nobody of the porridge.'),
    ],
  }),

  /* ================================================================ Sayburç: pictures and stories */
  /* ---------------------------------------------------------------- Kesh: a hunt in three pictures */
  s1: person({
    desc: T('Her avı üç resimle anlatır, aralarını sana bırakır.', 'Tells every hunt in three pictures and leaves you to fill the gaps.'),
    greet: [
      [T('Birinci resim: Sırtta toz. İkinci resim: Sen. Üçüncüsüne bakacağız.', 'First picture: dust on the ridge. Second picture: you. We shall see about the third.'),
        T('Ellerini görebildiğim konuktan korkmam. Gel.', 'I am not afraid of a guest whose hands I can see. Come.')],
      [T('Seni uzaktan tanıdım. Hep sol omzunla geliyorsun.', 'I knew you from far off. You always arrive left shoulder first.'),
        T('Resim: İkimiz, ortada ateş. Haydi, bunu yapalım.', 'Picture: the two of us with a fire in between. Come, let us make it so.')],
      [T('Dün bir boğa gördüm. Kalanı, sen oturunca.', 'I saw a bull yesterday. You get the rest when you have sat down.')],
      [T('Bugün ben anlatmayacağım. Sen anlat, ben göreyim.', 'No story from me today. You tell, and I will see it.')],
      [T('Üçüncü resimde sen varsın. Orası çoktandır boştu.', 'You are in the third picture. It had been empty for a long time.')],
    ],
    about: [
      T('Avı baştan sona anlatmam, üç resim yeter. Bir: Boğa su içiyor. İki: Boğa başını kaldırmış. Üç: Su duruyor, ne boğa var ne ben. Arasını sen doldur. Kim doldurursa av onun olur.',
        'I do not tell a hunt from beginning to end. Three pictures are enough. One: the bull is drinking. Two: the bull has raised its head. Three: the water, with no bull and no me. You fill in what lies between. Whoever fills it in owns the hunt.'),
      T('Taşta çömelen adamın altı parmağı var. Imru\'ya sordum. Saydım, dedi, altı çıktı. Ben de bir avda elimi açıp boğaya gösterdim. Durdu. Belki o da saydı. O günden beri hep gösteriyorum. Benimki beş, ama boğa bilmiyor.',
        'The man squatting on the stone has six fingers. I asked Imru. I counted, she said, and it came to six. So one day on a hunt I opened my hand and showed it to a bull. It stopped. Perhaps it was counting too. I have done it ever since. I have only five, but the bull does not know that.'),
      T('Sana üç resim. Bir: İki kız kardeş, aynı pusuda. İki: Biri sürüye bakıyor, öteki arkasına. Üç: Bir kız kardeş. Bunu ateşin başında anlatmam, Tellu sonunu değiştirir. Değişmesin. Böyle dursun, bende.',
        'Three pictures for you. One: two sisters, lying in wait together. Two: one is looking at the herd, the other behind her. Three: one sister. I do not tell that one by the fire. Tellu would change the ending. I want it to stay as it is, with me.'),
    ],
    barter: [
      T('Göster. İlk bakışta ne gördüysem odur.', 'Show me. What I see first is what it is.'),
      T('Bu resmin yarısı boş.', 'Half of this picture is empty.'),
      T('İki el, arada bir şey. Güzel resim.', 'Two hands and something between them. A good picture.'),
      T('Bu kadar dolu resme kimse inanmaz.', 'Nobody believes a picture with so much in it.'),
      T('Bunu görmemiş olayım.', 'Let us say I never saw it.'),
    ],
    thanks: T('Bunu aklımda böyle tutacağım: Senin elin, benim yüzüm.', 'This is how I will keep it: your hand and my face.'),
    season: [
      T('Yavrular sürünün ortasında. Baharda uzaktan bakarım, yaklaşmam.', 'The young ones are in the middle of the herd. In spring I look from far off and go no closer.'),
      T('Yazın her sürü tozuyla kendini ele verir.', 'In summer every herd is given away by its own dust.'),
      T('Boğalar birbirine giriyor. Aralarında durma, resimde yassı çıkarsın.', 'The bulls are fighting. Do not stand between them, or you will come out flat in the picture.'),
      T('Kar üstünde her şey çizgi olur. İz sürmek kolay, saklanmak zor.', 'On snow everything turns into lines. It is easy to track and hard to hide.'),
    ],
    hour: [
      T('Güneş alçakken çık. İzlerin içi gölge dolar, derinliği görünür.', 'Go out while the sun is low. The tracks fill with shadow, and you can see how deep they are.'),
      T('Düzlük şimdi bomboş görünür. Kanma, herkes yatmış.', 'The plain looks empty now. Do not believe it. They are all lying down.'),
      T('Son ışıkta önce boynuzlar görünür. Ben hep boynuz sayarım.', 'In the last light the horns show first. I always count horns.'),
    ],
    site: [
      T('Boğayı Imru yonttu, boynuzlarını ben anlattım. İkisi de yukarıdan görünür, çünkü ağaçtaydım.', 'Imru carved the bull, but I told her about the horns. You see them both from above, because I was up a tree.'),
      T('Yedi taşın ortasında durma. Orası sekizincinin.', 'Do not stand in the middle of the seven stones. That place belongs to the eighth.'),
    ],
  }),

  /* ---------------------------------------------------------------- Dalu: everything looks like something */
  s4: person({
    desc: T('Kök toplamaya gider, insana benzeyen köklerle döner.', 'Goes out for roots and comes home with the ones that look like people.'),
    greet: [
      [T('Merhaba. Şu bulut demin sana benziyordu. Sen gelince bozuldu.', 'Hello. That cloud looked like you a moment ago. Then you came, and it fell apart.'),
        T('Yolun hepsini mi yürüdün? Ben hep yarısında bir şey görürüm.', 'Did you walk the whole way? I always see something when I am halfway.')],
      [T('Bak, bu kök sen değil misin? Burası burnun.', 'Look, is this root not you? There is your nose.'),
        T('Seni bekliyordum, sonra bir böceğe daldım, sonra sen geldin.', 'I was waiting for you, then there was a beetle, and then you came.')],
      [T('Yat şuraya, dala alttan bak. Ben bir şey demeyeceğim, sen söyle.', 'Lie down here and look at that branch from below. I will not say anything. You tell me.')],
      [T('Bugün hiçbir şeye benzemeyen bir taş buldum. Korktum, sana sakladım.', 'Today I found a stone that looks like nothing at all. It scared me, so I kept it to show you.')],
      [T('Senin yanında susunca da bir şeyler görüyorum. Herkesle öyle olmuyor.', 'I see things even when we are silent together. It is not like that with everyone.')],
    ],
    about: [
      T('Sepetimde üç kök vardı. Biri koşan bir tilki, biri Tellu\'nun dizi, biri de sadece kök. Akşam Zina üçünü birden köze gömdü. Tilkiyi yerken üzüldüm. En lezzetlisi oydu.',
        'There were three roots in my basket. One was a running fox, one was Tellu\'s knee and one was just a root. In the evening Zina pushed all three into the embers. I was sorry to eat the fox. It was the tastiest.'),
      T('Herkes sekideki resme bakar, ben önündeki yere. Işık kaydıkça leoparların gölgesi uzar, sabahları birbirine dolanır. Imru\'ya söyledim. Onu ben yapmadım, dedi, sesi bir tuhaftı. Ertesi gün gelip yanıma oturdu, gölgeleri birlikte bekledik.',
        'Everyone looks at the picture on the bench. I look at the floor in front of it. As the light moves, the shadows of the leopards grow, and in the mornings they get tangled. I told Imru. I did not make that, she said, in an odd voice. The next day she came and sat beside me, and we waited for the shadows together.'),
      T('Dalgın derler bana. Bir gün bulutta kardeşimi gördüm, el sallıyordu, ben de salladım. O sırada gerçekten el sallıyormuş, dereden, su onu götürüyormuş. Yetiştik, yaşıyor. O günden beri bir şeye benzeyen ne varsa gidip yakından bakıyorum.',
        'They say I dream. One day I saw my brother in a cloud, waving, and I waved back. At that moment he really was waving, from the stream, and the water was taking him. We got to him, and he lives. But since then, when something looks like something else, I walk over and check.'),
    ],
    barter: [
      T('Dur, önce neye benziyor, onu bulalım.', 'Wait, let us first find out what it looks like.'),
      T('Küçük bir kuşa benziyor. Daha uçamayan.', 'It looks like a small bird, one that cannot fly yet.'),
      T('İkisi yan yana güzel durdu. Olsun.', 'They look good side by side. Let it be so.'),
      T('Hepsine birden bakamıyorum, başım döndü.', 'I cannot look at all of it at once. It makes me dizzy.'),
      T('Bunu neye benzettiğimi söylemeyeyim.', 'I would rather not say what this reminds me of.'),
    ],
    thanks: T('Şu an yüzün bir şeye benziyor. Sabaha. Evet, sabaha.', 'Your face looks like something just now. Like morning. Yes, that is it.'),
    season: [
      T('Her tomurcuk yumruğunu sıkmış. Kime kızmışlar, bilmiyorum.', 'Every bud is a clenched fist. I do not know who they are angry with.'),
      T('Ova titriyor, uzakta su varmış gibi. Üç kere kandım, dördüncüye gidiyorum.', 'The plain is shimmering as if there were water out there. It has fooled me three times. I am off for the fourth.'),
      T('Yaprakların hepsi ayrı kırmızı. Bakmaya başlayınca akşam oluyor.', 'Every leaf is a different red. You start looking, and it is evening.'),
      T('Kar her şeyi başka bir şeye benzetiyor. Çok yoruluyorum.', 'Snow makes everything look like something else. I find it very tiring.'),
    ],
    hour: [
      T('Bu saatte ağaçlar insana benzer. Selam verip duruyorum.', 'This early the trees look like people. I keep greeting them.'),
      T('Sepetim mi? Bir ağacın altında. Hangi ağaç, onu düşünüyorum.', 'My basket? It is under a tree. I am thinking about which one.'),
      T('Ateşe bakma, dumana bak. Asıl işler orada dönüyor.', 'Do not look at the fire, look at the smoke. That is where things are happening.'),
    ],
    site: [
      T('Basamaklı yapıda devrilmiş bir taş var. Herkes üzülür. Bana uyuyan birini hatırlatıyor.', 'There is a fallen stone in the building with the steps. It makes the others sad. To me it looks like somebody asleep.'),
      T('Siyez kuzeydoğu yamacında. Ters yöne gidersen de güzel şeyler var.', 'The einkorn is on the northeast slope. There are nice things the other way, too.'),
    ],
  }),

  /* ---------------------------------------------------------------- Imru: the edge first, no explanations */
  s5: person({
    desc: T('Önce kenarı bulur. Anlamını soranı Tellu\'ya yollar.', 'Finds the edge first. Sends anyone who asks about the meaning to Tellu.'),
    greet: [
      [T('Hoş geldin. Gölgen taşımın üstünde. Kalsın, iyi duruyor.', 'Welcome. Your shadow is on my stone. Leave it there, it looks good.'),
        T('Ne anlama geldiğini soracaksan Tellu şu tarafta.', 'If you want to know what it means, Tellu is over there.')],
      [T('Geçen sefer sormadan baktın. Selamı hak ettin.', 'Last time you looked without asking. You have earned a greeting.'),
        T('Gel, sana bir çizgi göstereceğim. Yalnız bir tane.', 'Come, I want to show you a line. Only one.')],
      [T('Sessiz geldin, taşın tozu bile kalkmadı. Sevindim.', 'You came so quietly that the dust did not stir. I am glad.')],
      [T('Şu kenara bak ve bana yalan söyle. Bugün ihtiyacım var.', 'Look at this edge and lie to me. I need it today.')],
      [T('Taşta bir yeri boş bıraktım. Ne için, kimseye söylemedim. Sen biliyorsun.', 'I left one place on the stone empty. I have told nobody what it is for. You know.')],
    ],
    about: [
      T('Leoparın en zor yeri, bacaklarının arasındaki boşluktur. Dişi herkes yapar. Boşluğu yanlış açarsan hayvan olduğu yere yapışır, doğru açarsan yürür. Günlerce hiçbir şey olmayan yeri yonttum. Geldiler, dişlerini beğendiler.',
        'The hardest part of a leopard is the gap between its legs. Anyone can do teeth. Open the gap wrongly and the animal sticks to the stone. Open it well and it walks. For days I carved the place where there is nothing. Then they came and admired the teeth.'),
      T('Tellu hikâyeyi her akşam değiştirir, ben taşı değiştiremem. Bir akşam, adamın boynu çıplaktı, dedi. Parmağını tuttum, taştaki süse bastırdım. Sustu. Ertesi akşam hikâyede koca bir kolye vardı, bir ceylan ağırlığında.',
        'Tellu changes the story every evening. I cannot change the stone. One night he said the man\'s neck was bare. I took his finger and pressed it on the ornament in the stone. He went quiet. The next evening there was a huge necklace in the story, as heavy as a gazelle.'),
      T('Altıncı parmağı soruyorlar, bir anlamı vardır diyorlar. Belki vardır. O gece uyumamıştım, kızım ateşliydi. Saydım mı, saymadım mı, bilmiyorum. Sabah baktım, altı. Kızım da gözünü açmıştı. Düzeltmeye elim varmadı.',
        'They ask about the sixth finger. It must mean something, they say. Perhaps it does. I had not slept that night, for my daughter had a fever. I cannot say whether I counted. In the morning I looked and there were six, and my daughter had opened her eyes. I did not have the heart to correct it.'),
    ],
    barter: [
      T('Yan çevir. Kenarını göreyim.', 'Turn it sideways. I want to see the edge.'),
      T('Bu, varacağı yere varmadan bitmiş.', 'This stops before it gets where it was going.'),
      T('Fazlası yok, eksiği yok. Dokunma, böyle kalsın.', 'Nothing too much, nothing missing. Do not touch it, leave it like that.'),
      T('Yarısı yeterdi. Öbür yarısını da gördüm, sağ ol.', 'Half of this would have done. I noticed the other half, too. Thank you.'),
      T('Hayır. Yeri boşken daha güzeldi.', 'No. The place looked better empty.'),
    ],
    thanks: T('Konuşup bozmayayım.', 'I will not spoil it by talking.'),
    season: [
      T('Taş nemli, çakmaktaşı kayıyor. Baharda yalnız bakarım.', 'The stone is damp and the flint slips. In spring I only look.'),
      T('Toz alnıma yapışıyor. Akşam yüzümde bir kabartma buluyorum.', 'The dust sticks to my brow. In the evening I find a relief on my own face.'),
      T('Güneş eğildi. Kabartmaya en güzel şimdi bakılır, çabuk ol.', 'The sun has dropped low. This is the best time to look at a relief, so be quick.'),
      T('Soğukta taş da kırılır, parmak da. İkimiz de bekliyoruz.', 'In the cold both stone and fingers crack. We are waiting, the two of us.'),
    ],
    hour: [
      T('Işık yandan vuruyor, hatalarım uyandı.', 'The light is coming from the side, and my mistakes are awake.'),
      T('Şimdi bakma. Bu ışıkta her şey düz.', 'Do not look now. In this light everything is flat.'),
      T('Meşaleyi aşağıda tut. Daha aşağıda. Şimdi bak, soluk alıyor.', 'Hold the torch low. Lower. Now look, it is breathing.'),
    ],
    site: [
      T('Beş figür var. Sayan çok, ortadakinin bize baktığını fark eden az.', 'There are five figures. Many people count them. Few notice that the one in the middle is looking at us.'),
      T('Sekide otururken topuğunu sallama. Aşağıda leopar var, burnu yeni.', 'Do not swing your heels when you sit on the bench. There is a leopard down there, and its nose is new.'),
    ],
  }),

  /* ---------------------------------------------------------------- Tellu: a part for everyone */
  s9: person({
    desc: T('Dinleyenlere rol dağıtır. Boğa olmak istemeyen erken gelsin.', 'Hands out parts to his listeners. Come early if you do not want to be the bull.'),
    greet: [
      [T('Tam yerinde geldin! Bize bir yabancı lazımdı. Sen yabancı ol.', 'You come at the right moment! We needed a stranger. You be the stranger.'),
        T('Adını söyleme! Önce ben uydurayım, sonra düzeltirsin.', 'Do not tell me your name! Let me make one up first, and you can correct it.')],
      [T('Nerede kalmıştık? Ha, sen gitmiştin. Orası biraz sıkıcıydı.', 'Where were we? Ah yes, you had left. That part was a little dull.'),
        T('Kollarını aç. Daha geniş. İşte, akbabamız da geldi.', 'Spread your arms. Wider. There, now we have a vulture as well.')],
      [T('Bu akşam leopar sensin. Geçen seferki leopar çok gülüyordu.', 'Tonight you are the leopard. The last leopard kept laughing.')],
      [T('Sana sonunu söyleyeceğim. Ben kimseye sonunu söylemem.', 'I will tell you the ending. I never tell anyone the ending.')],
      [T('Bugün sen anlat, ben boğa olayım. Dizim izin verirse.', 'You tell it tonight and I will be the bull. If my knee allows it.')],
    ],
    about: [
      T('Hikâye ortasından başlar. Başından başlarsan herkes rahatça oturur. Ben, leopar ağzını açtı, diye girerim, kimse oturamaz. Sonra geri dönerim: Peki adam oraya nasıl düştü? Bu arada et pişer. Hepsi hesaplı.',
        'A story begins in the middle. Begin at the beginning and everyone settles down. I come in with the leopard opening its mouth, and nobody can sit. Then I go back. So how did the man get there? Meanwhile the meat cooks. It is all worked out.'),
      T('Taştaki adam kim, bilmiyorum. Duydun, bilmiyorum dedim. Bana anlatan da bilmiyordu. Herkes ona bir ad koyar. Ben çocukken dedem derdim, çünkü dedem de bir leoparla evliydi. Akşamları burasını atlarım, ninemin torunları önde oturuyor.',
        'I do not know who the man on the stone is. You heard me, I said I do not know. Nor did the one who told me. Everybody gives him a name. As a child I called him Grandfather, because my grandfather was also married to a leopard. I skip that in the evenings. Her grandchildren sit in the front row.'),
      T('Bir akşam herkes uyudu, ben anlatmayı sürdürdüm. Kimse bakmazken de elimi kolumu sallıyormuşum. Karım öldü öleli akşamları uzun tutuyorum. Evde rol verecek kimse yok. Hikâyeden kesip attığım yer burası. Sende dursun.',
        'One evening they all fell asleep and I went on telling. I found that I wave my arms about even when nobody is watching. Since my wife died I make the evenings long. At home there is nobody to give a part to. That is the piece I cut out of the story. Keep it for me.'),
    ],
    barter: [
      T('Ortaya koy, herkes görsün! Kimse yok mu? Olsun.', 'Put it in the middle, where everyone can see! There is nobody? Never mind.'),
      T('Burada dinleyenler iç çeker.', 'At this point the listeners sigh.'),
      T('İki taraf da güldü. Burada keselim.', 'Both sides are smiling. Let us stop there.'),
      T('Dur, bunu sona saklayalım, herkes ağlasın.', 'Wait, let us keep this for the end, so that everyone cries.'),
      T('Bu rolü ben bile oynamam.', 'Even I would not play that part.'),
    ],
    thanks: T('Bunu akşam anlatacağım. Seni gün batarken getiririm, ışık iyi olur.', 'I shall tell this tonight. I will have you arrive at sunset. The light is better.'),
    season: [
      T('Baharda herkes dışarıda, dinleyicim kertenkeleler. Fena değiller, kıpırdamıyorlar.', 'In spring they are all outdoors and I tell stories to the lizards. Not bad listeners. They keep still.'),
      T('Yaz hikâyesi kısadır: Güneş, gölge, uyku.', 'A summer story is short: sun, shade, sleep.'),
      T('Konuklar geliyor! Taze kulak, taze boğa.', 'Guests are coming! Fresh ears, and a fresh bull.'),
      T('Kar kapıyı kapattı mı kimse kaçamaz. En sevdiğim mevsim.', 'When the snow blocks the door, nobody can get away. My favourite season.'),
    ],
    hour: [
      T('Sabah sesim kısık olur. Şimdi fısıltılı yerleri çalışıyorum.', 'My voice is hoarse in the morning. I am practising the whispered parts.'),
      T('Gölgede boğayı çalışıyorum. Böğürürsem korkma.', 'I am practising the bull in the shade. Do not be alarmed if I bellow.'),
      T('Herkes yerinde mi? Leopar nerede? Yemekte. Bekleriz.', 'Is everyone in place? Where is the leopard? Still eating. We can wait.'),
    ],
    site: [
      T('Kabartmaya ister soldan başla, ister sağdan. İki ayrı hikâye çıkar, ikisini de ben bilirim.', 'Start on the left of the relief, or on the right. You get two different stories, and I know both.'),
      T('Yedi taşın ortasındakine ne sorsam susuyor. İçimizde en iyi oynayan o.', 'Whatever I ask the stone in the middle of the seven, it says nothing. It is the best player we have.'),
    ],
  }),

  /* ---------------------------------------------------------------- Zina: reads hides, talks between stitches */
  s7: person({
    desc: T('Derideki izlerden hayvanın bütün ömrünü anlatır. Pilu\'nun çizdiklerini de o siler.', 'Can tell an animal\'s whole life from the marks on its hide. Also wipes off what Pilu has drawn on it.'),
    greet: [
      [T('Mhm. Dur, kemik biz ağzımdaydı. Hoş geldin.', 'Mhm. Wait, I had the awl in my mouth. Welcome.'),
        T('Üstündekinin dikişi tutmuş. Kim dikti? Eli iyiymiş.', 'The seam on your back has held. Who sewed it? A good hand.')],
      [T('Gel, ama derinin üstüne basma. Herkes basıyor, sen basma.', 'Come in, but do not step on the hide. Everybody does. Do not be everybody.'),
        T('Pilu\'yu gördün mü? Kömürüm de yok, demek ikisi beraber.', 'Have you seen Pilu? My charcoal is gone as well, so they are together.')],
      [T('Bir yerin sökülmüş. Çıkarma, kıpırdama yeter.', 'You have a torn seam. Do not take it off, just keep still.')],
      [T('Bugün iyi bir deri geldi. Önce sen gör istedim.', 'A good hide came in today. I wanted you to see it first.')],
      [T('Pilu seni çizmiş, en iyi derime. Silmedim. İlk defa.', 'Pilu has drawn you, on my best hide. I did not wipe it off. That has never happened before.')],
    ],
    about: [
      T('Şuraya bak. Omuzda iki çizik, leopar, elinden kurtulmuş. Karında dikenler, hep aynı çalının altından geçmiş. Boyunda tüysüz bir yer, yavrusu oraya yaslanmış. Kazıyınca hepsi gidiyor. O yüzden başlamadan bir kere yüksek sesle söylerim. Biri duymuş olsun.',
        'Look here. Two scratches on the shoulder: a leopard, and it got away. Thorn marks on the belly: always under the same bush. A bald patch on the neck, where its young one leaned. All of it goes when I scrape. So I say it aloud once before I start. Somebody should have heard it.'),
      T('Pilu her şeye çizer. Duvara, deriye, uyuyan Dalu\'ya. Kızar, silerim. Geçen gün bir köşede küçük bir kadın gördüm, elleri kocaman. Bu kim, dedim. Sensin, dedi. O deriyi kimseye vermedim. Üstünde oturuyorum, görmesinler.',
        'Pilu draws on everything. The wall, the hides, Dalu when he is asleep. I scold him and wipe it off. The other day I found a small woman in one corner, with enormous hands. Who is this, I said. You, he said. I have not given that hide to anyone. I sit on it so that nobody sees.'),
      T('Babası güneye gitti, kabuk getirecekti. İki sonbahar oldu. Ona pelerin dikiyordum, bir kenarı açık duruyor. Bitirsem gelmeyecek gibi, söksem yine öyle. Pilu sorunca yol uzun diyorum. Yalan değil. Yalnız nerede susacağımı biliyorum.',
        'His father went south to bring back shells. That was two autumns ago. I was sewing him a cloak, and one edge is still open. If I finish it, I feel he will not come. If I unpick it, the same. When Pilu asks, I say the road is long. It is no lie. I only know where to stop talking.'),
    ],
    barter: [
      T('Yere yay. Şimdi altını çevir.', 'Spread it out. Now turn it over.'),
      T('Bununla bir parmak örtülür.', 'That would cover one finger.'),
      T('Kenarlar tuttu. Dikiyorum.', 'The edges meet. Consider it sewn.'),
      T('Bol kesmişsin. Fazlası dikiş payı olsun, bende kalsın.', 'You cut it generously. I will keep the extra for the seam.'),
      T('Bunun deliği var. Görmedim sanma.', 'There is a hole in it. Do not think I missed that.'),
    ],
    thanks: T('Bunu iyi bir yere koyacağım. Pilu\'nun boyunun yetmediği bir yere.', 'I shall put this somewhere good. Somewhere Pilu cannot reach.'),
    season: [
      T('Kış postu dökülüyor. Baharda deri getirme, tüyü elinde kalır.', 'They are shedding their winter coats. Bring me no hides in spring, the hair comes off in your hand.'),
      T('Bu sıcakta deri yarım günde kokar. Getireceksen koş.', 'In this heat a hide turns in half a day. If you are bringing me one, run.'),
      T('Derinin en kalını şimdi. Herkes bana geliyor, elim iki tane.', 'The hides are at their thickest. Everyone comes to me, and I have two hands.'),
      T('İçeride çalışıyorum. Kokuya alışırsın, ben alıştım.', 'I work indoors now. You get used to the smell. I did.'),
    ],
    hour: [
      T('Sabah deri sert olur. Ben de.', 'Hides are stiff in the morning. So am I.'),
      T('Şimdi yumuşatma vakti. Deriyi diyorum, Pilu\'yu değil.', 'This is the time for softening. The hide, I mean. Nothing softens Pilu.'),
      T('Işık bitti, dikiş bitmedi. Parmağım yolu biliyor.', 'The light is gone and the seam is not done. My finger knows the way.'),
    ],
    site: [
      T('Basamaklı yapının alt basamağında deri yumuşatırım. Söyleme, orayı oturmak için sanıyorlar.', 'I soften hides on the lower step of the stepped building. Do not tell, they think it is for sitting.'),
      T('Burada herkes anlatır, kimse sepet taşımaz. Taşırsan seni de anlatırlar.', 'Here everybody tells stories and nobody carries baskets. Carry one and they will tell stories about you.'),
    ],
  }),

  /* ---------------------------------------------------------------- Pilu: draws wherever there is charcoal */
  s12: person({
    desc: T('Kömür bulursa kömürle çizer, bulamazsa parmağıyla.', 'Draws with charcoal when he finds some and with his finger when he does not.'),
    greet: [
      [T('Kıpırdama, çiziyorum! Of, kafan sığmadı.', 'Hold still, I am drawing you! Oh no, your head does not fit.'),
        T('Uzaktayken küçücüktün. Gelirken büyüdün. Nasıl yaptın?', 'You were tiny when you were far away. Then you got big. How did you do that?')],
      [T('Seni çizmiştim, üstüne biri bastı. Şimdi yassısın.', 'I drew you, and then somebody stepped on it. You are flat now.'),
        T('Sen mi çizeceksin, ben mi? Ben!', 'Are you going to draw, or am I? Me!')],
      [T('Bir leopar yaptım. Çok bacağı var, çünkü koşuyor.', 'I made a leopard. It has a lot of legs, because it is running.')],
      [T('Bu sefer kafanı önce çizdim! Ayakların sığmadı.', 'This time I drew your head first! Your feet do not fit.')],
      [T('Bu ev, bu annem, bu ben, bu da sen. Elimi tutuyorsun, kolun ondan uzun.', 'This is the house, this is my mother, this is me, and that is you. You are holding my hand, so your arm is very long.')],
    ],
    about: [
      T('Duvara çizdim, sildi. Deriye çizdim, sildi. Dalu\'ya çizdim, uyandı. Şimdi kuma çiziyorum, onu da rüzgâr siliyor. Rüzgâr annemin arkadaşı bence.',
        'I drew on the wall and she wiped it off. I drew on a hide and she wiped it off. I drew on Dalu and he woke up. Now I draw in the sand and the wind wipes it off. I think the wind is my mother\'s friend.'),
      T('Imru taşa vurmama izin verdi! Bir kere. Nokta oldu. Nerede olduğunu söylemem, leoparın bir yerinde. Herkes bakıyor, kimse görmüyor. Ben her gün gidip bakıyorum, duruyor.',
        'Imru let me hit the stone! Once. It made a dot. I am not telling you where. It is somewhere on the leopard. Everybody looks and nobody sees it. I go every day to look, and it is still there.'),
      T('Babamı çizecektim, bilemedim. Uzundu, sesi vardı, sakalı vardı. Ses çizilmiyor. Anneme sordum, dışarı çıktı. Ben de babamı arkasından çizdim, yürürken. Öylesi kolay. Dönünce önünü de çizeceğim.',
        'I wanted to draw my father and did not know how. He was tall, and he had a voice and a beard. You cannot draw a voice. I asked my mother and she went outside. So I drew him from behind, walking. That is easier. When he comes back I will draw the front.'),
    ],
    barter: [
      T('Ben resim veriyorum. Sen ne veriyorsun?', 'I give pictures. What do you give?'),
      T('Buna ancak bir böcek çizerim. Küçük.', 'For that I can only draw you a beetle. A small one.'),
      T('Oldu! Elin kara oldu ama, o benden.', 'Done! Your hand is black now. That was me.'),
      T('Hepsi benim mi? Sana ev kadar bir öküz çizeceğim!', 'Is all of it mine? I will draw you a bull as big as a house!'),
      T('Olmaz. Bununla çizilmiyor bile.', 'No. You cannot even draw with it.'),
    ],
    thanks: T('Bunu da çizeceğim! Dur, gitme, önce bunu çizeceğim.', 'I am going to draw this as well! Wait, do not go, I have to draw it first.'),
    season: [
      T('Çamur! Resim yapmak için en iyi yer çamur!', 'Mud! There is no better place for pictures than mud!'),
      T('Taşlar sıcak. Ayağımla çiziyorum, hızlı hızlı.', 'The stones are hot. I draw with my foot, very fast.'),
      T('Alıçla çizince kırmızı oluyor. Annem kan sandı.', 'Hawthorn makes red pictures. My mother thought it was blood.'),
      T('Kara kocaman bir öküz çizdim! Sonra üstüne kar yağdı. Haksızlık.', 'I drew a huge bull in the snow! Then it snowed on it. That is not fair.'),
    ],
    hour: [
      T('Daha kimse basmadı. Bütün kum benim!', 'Nobody has walked on it yet. All the sand is mine!'),
      T('Gölgeni çizdim, sonra gölgen gitti. Geri gel.', 'I drew round your shadow, and then it left. Come back.'),
      T('Uyumuyorum, içimden çiziyorum.', 'I am not asleep. I am drawing in my head.'),
    ],
    site: [
      T('Gel, sana leoparı göstereyim! Dişine dokunabilirsin, ısırmıyor, denedim.', 'Come, I will show you the leopard! You can touch its teeth. It does not bite, I tried.'),
      T('Yedi taşı saydım, sekiz çıktı. Bir daha saydım, acıktım.', 'I counted the seven stones and got eight. I counted again and got hungry.'),
    ],
  }),

  /* ================================================================ Çakmaktepe: hunters of an older way */
  /* ---------------------------------------------------------------- Baraq: never says the name of the game */
  c1: person({
    desc: T('Avladığı hayvanın adını söylemez. Duyarlar, der.', 'Never says the name of what he hunts. They hear it, he says.'),
    greet: [
      [T('Geldiğini biliyordum. Kuşlar senden önce söyledi.', 'I knew you were coming. The birds said so before you did.'),
        T('Çok şey taşıyorsun. Av buna uzaktan güler.', 'You carry too many things. The game laughs at that from far off.')],
      [T('Adımın düzelmiş. Topuğun hâlâ konuşuyor.', 'Your step is better. Your heel still talks.'),
        T('Otur. Ne zaman kalkacağımızı ben söylerim.', 'Sit. I will say when we get up.')],
      [T('Bugün hızlı olanı gördüm. Adını söyletme bana.', 'I saw the quick one today. Do not make me say its name.')],
      [T('Rüzgâr altına geç. Kokunu ben tanıyorum, av tanımasın.', 'Move downwind. I know your smell by now. The game need not.')],
      [T('Bir şey bekliyordum. Senmişsin. Geç kaldın.', 'I was waiting for something. It was you. You are late.')],
    ],
    about: [
      T('Ağır olan. Hızlı olan. Benekli. Adlarını söylemem, söylersen kulağını diker. Gençler gülüyor. Geçen sonbahar Yami adını bağıra bağıra geldi, düzlük boşaldı. O akşam kök yedik. Kimse gülmedi.',
        'The heavy one. The quick one. The spotted one. I do not say their names. If you say them, they prick up their ears. The young ones laugh. Last autumn Yami came shouting the name, and the plain emptied. We ate roots that evening. Nobody laughed.'),
      T('Sizin orada taşa omuz, kol, kemer yapıyorlarmış. Bizimkiler düz. Neden düz, dediler. Taş kim olduğunu biliyorsa söylemeye ne gerek var? Yami gitti, gördü, iki gece uyumadı. Bir gün ben de bakarım. Uzaktan.',
        'Where you live, I hear, they give the stones shoulders, arms, a belt. Ours are plain. Why plain, they ask me. If a stone knows who it is, why say so? But Yami went and saw them, and did not sleep for two nights. One day I may look as well. From a distance.'),
      T('Beklemeyi bana bir çocuk öğretti. Torunum. Ava götürdüm, bir taşın arkasına koydum, kıpırdama dedim, unuttum. Akşam döndüm. Üstüne kar yağmıştı, kıpırdamamıştı, gülüyordu. Isha. O günden beri beklerken bir de taşların arkasına bakarım.',
        'A child taught me how to wait. My granddaughter. I took her hunting, put her behind a stone, told her not to move, and forgot. In the evening I came back. There was snow on her. She had not moved, and she was laughing. Isha. Ever since, when I wait, I also look behind the stones.'),
    ],
    barter: [
      T('Koy. Geri çekil. Bakarım.', 'Put it down. Step back. I will look.'),
      T('Buna pusu kurulmaz.', 'I would not lie in wait for that.'),
      T('Değer.', 'Worth it.'),
      T('Bunu bir gün geri vereceğim. Bekle.', 'One day I will give this back. Wait.'),
      T('Gerek yok. İyi ki yok.', 'I have no need of it. I am glad of that.'),
    ],
    thanks: T('Unutmam. Hiçbir izi unutmadım.', 'I will not forget. I have never forgotten a track.'),
    season: [
      T('Hızlı olan yavruladı. Bu mevsim yalnız bakarız.', 'The quick one has young. In this season we only look.'),
      T('Su başında bekle. Hepsi gelir. Sen de geldin.', 'Wait by the water. They all come. So did you.'),
      T('Ağır olan şimdi öfkeli. Rüzgârı bil. Ağaca çıkmayı da bil.', 'The heavy one is angry now. Know the wind. Know how to climb a tree as well.'),
      T('Karda iz sürmek iş değil. İz bırakmamak iş.', 'Following tracks in snow is nothing. Leaving none is something.'),
    ],
    hour: [
      T('Siste konuşma. Sis sesi alır, taşır, avın önüne bırakır.', 'Do not talk in the mist. It takes your voice and carries it to the game.'),
      T('Av yatıyor. Sen neden ayaktasın?', 'The game is lying down. Why are you standing?'),
      T('Sırtını ateşe ver. Gözün karanlığa alışsın, lazım olur.', 'Turn your back to the fire. Let your eyes learn the dark. You will need them.'),
    ],
    site: [
      T('Kafataslı yapıda sesini yükseltme. Dinliyorlar.', 'Do not raise your voice in the building with the skulls. They are listening.'),
      T('Kuzeydeki düzlüğe sürü iner. Benden duymadın.', 'The herd comes down to the plain in the north. You did not hear it from me.'),
    ],
  }),

  /* ---------------------------------------------------------------- Yami: whispers, and wants to see more */
  c2: person({
    desc: T('Hep fısıldar, alışkanlık. Omuzlu taşları görmek için bir gece boyu yürüdü.', 'Always whispers, out of habit. Once walked all night to see the stones with shoulders.'),
    greet: [
      [T('Fısıldadığıma bakma, alışkanlık. Hoş geldin.', 'Do not mind the whispering, it is a habit. Welcome.'),
        T('Omuzlu taşların oradan mı geliyorsun? Yaklaş. Kaç parmakları var?', 'Do you come from where the stones have shoulders? Come closer. How many fingers do they have?')],
      [T('Baraq seni sırttan beri izledi. Söylemez, ama beğendi.', 'Baraq has watched you since the ridge. He will not say so, but he approves.'),
        T('Geldin! Affedersin, bağırdım. Tamam, yine fısıldıyorum.', 'You came! Sorry, I shouted. There, I am whispering again.')],
      [T('Taşların ellerini anlat bana. Baraq duymadan.', 'Tell me about the hands on the stones. Before Baraq hears.')],
      [T('Şu düz taşa bir omuz çizdim, kömürle. Sabaha silerim.', 'I drew a shoulder on that plain stone, in charcoal. I will wipe it off by morning.')],
      [T('Bir gün senin yolundan geleceğim. Kapıyı duymazsan bak, ben olabilirim.', 'One day I will come along your road. If you hear nothing at the door, look outside. It may be me.')],
    ],
    about: [
      T('Avda fısıldarsın, eve gelirsin, yine fısıldarsın. Bir akşam yemek hazır diye fısıldadım. Kimse duymadı, hepsini ben yedim. İyi bir akşamdı.',
        'You whisper on the hunt, then you come home and go on whispering. One evening I whispered that the food was ready. Nobody heard, so I ate it all. It was a good evening.'),
      T('Yedi taşın olduğu tepeye gittim. Vardığımda geceydi, ay vardı. Taşlar ayakta duruyordu, omuzlarıyla. Selam verdim, cevap vermediler, ben de sabaha kadar onlarla nöbet tuttum. Dönünce Baraq\'a anlattım. Yolda kaç hayvan gördün, dedi.',
        'I went to the hill where the seven stones are. It was night when I got there, and there was a moon. The stones stood there with their shoulders. I greeted them. They did not answer, so I kept watch with them until morning. When I came home I told Baraq. How many animals did you see on the way, he said.'),
      T('Derenin yukarısında gizli bir taşım var. Ona omuz yapıyorum. Biri oldu, öbürü kırıldı, şimdi bir yana eğik duruyor, kulak kabartmış gibi. Avcı taş yontar mı? Baraq öğrenirse ne der, biliyorum. Hiçbir şey demez. O daha kötü.',
        'I have a secret stone upstream. I am giving it shoulders. One came out well and the other broke, so now it leans to one side as if it were listening. A hunter, carving stone! I know what Baraq will say when he finds out. Nothing at all. That is worse.'),
    ],
    barter: [
      T('Yavaş koy, ses çıkmasın. Alışkanlık.', 'Put it down gently, no noise. Habit.'),
      T('Bu fısıldamaya bile değmez.', 'That is not worth even a whisper.'),
      T('Tamam. Kimse duymadı.', 'Agreed. Nobody heard.'),
      T('Bu... Bağırabilir miyim?', 'This is... May I shout?'),
      T('Şşt. Hayır.', 'Shh. No.'),
    ],
    thanks: T('Sağ ol. Bunu yüksek sesle söylemek isterdim.', 'Thank you. I would like to have said that out loud.'),
    season: [
      T('Otlar yumuşak, adımım duyulmuyor. Bazen ben bile kendimi kaybediyorum.', 'The grass is soft and swallows my steps. Sometimes even I lose track of myself.'),
      T('Kuru ot çıtırdıyor. Yazın yalın ayak giderim.', 'Dry grass crackles. In summer I go barefoot.'),
      T('Sürüler yer değiştiriyor. Benim de ayaklarım durmuyor.', 'The herds are moving on. My feet will not keep still either.'),
      T('Kar ayak sesini büyütür. Bir adım, iki nefes.', 'Snow makes footsteps louder. One step, two breaths.'),
    ],
    hour: [
      T('Şafakta çıktım. Ceylanlar benden önce çıkmış.', 'I went out at first light. The gazelles had gone out earlier.'),
      T('Ok ucu yapıyorum. Baraq\'ınkinden biraz ince. Ona söyleme.', 'I am making arrowheads, a little thinner than Baraq\'s. Do not tell him.'),
      T('Herkes uyuyunca kuzeye bakıyorum. Orada da bir ateş var, küçücük.', 'When they are all asleep I look north. There is a fire there too, very small.'),
    ],
    site: [
      T('Bizim taşlarda yüz arama. Ben aradım, üçüncü gün bulmaya başladım.', 'Do not look for faces on our stones. I did. On the third day I began to find them.'),
      T('Yuvarlak yapıdaki yüksekçe yere çıkma. Orası söyleyecek sözü olanın, bizde de o pek çıkmaz.', 'Keep off the raised square in the round building. It is for people with something to say, and we are short of those.'),
    ],
  }),

  /* ---------------------------------------------------------------- Suna: words between the blows of the pestle */
  c3: person({
    desc: T('Kayadaki çukurlarda tane döver. Sözünü iki vuruşun arasına sıkıştırır.', 'Pounds grain in the holes in the bedrock. Fits her words in between two blows.'),
    greet: [
      [T('Hoş geldin, güm, otur, güm, çukura basma.', 'Welcome, thump, sit down, thump, mind the hole.'),
        T('Yerdeki çukurlara dikkat. Konukların yarısı ilk gün bileğini burkar.', 'Mind the holes in the rock. Half our guests twist an ankle on the first day.')],
      [T('Geldin. Al tokmağı, ben bir soluklanayım.', 'You came. Take the pestle, I need a breath.'),
        T('Isha\'yı arama. O seni bulur.', 'Do not look for Isha. She will find you.')],
      [T('Sana bir çukur boşalttım. Bizde bu büyük laftır.', 'I have cleared a hole for you. Here that is a big thing to say.')],
      [T('Bugün ağır vurdum, kafam doluydu. Gel, hafif şeyler konuşalım.', 'I pounded hard today, I had a full head. Come, let us talk of light things.')],
      [T('Isha babama seni sormuş, bizden mi diye. Babam başını sallamış. O kolay sallamaz.', 'Isha asked my father whether you are one of us. He nodded. He does not nod easily.')],
    ],
    about: [
      T('Şu çukuru ninem açmış, şunu annem. Benimki bu, daha sığ. Her vuruş biraz taneyi ezer, biraz kayayı. Kimse çukur açayım diye oturmamış, yemek yaparken olmuş. Isha\'ya da bir yer seçtik. Şimdilik içine çakıl saklıyor.',
        'My grandmother made this hole, my mother that one. This one is mine, still shallow. Every blow crushes a little grain and a little rock. Nobody ever sat down to make a hole. It happened while they were making food. We have chosen a place for Isha as well. So far she hides pebbles in it.'),
      T('Babam konuşmaz, kızım saklanır. Akşam ikisi aynı taşın arkasında oturur, ben de tokmakla çağırırım. Üç vuruş yemek, iki vuruş yağmur, bir vuruş da çabuk buraya gelin demek. Bir vuruşta babam da koşar.',
        'My father does not talk and my daughter hides. In the evening the two of them sit behind the same stone, and I call them with the pestle. Three blows mean food, two mean rain, and one means come here at once. At one blow even my father runs.'),
      T('Şu gömdüğümüz yapı var ya, ben orada evlendim. Üstüne toprak dökmek kolay değil. Annem kestiği saçımı toprağa gömerdi, yenisi gür çıksın diye. Ben de her sepetin içine bir söz söylüyorum. Bakalım ne çıkacak.',
        'You know the building we are burying? I was wed in there. It is not easy to tip earth on it. When my mother cut my hair she used to bury it, so that it would grow back thick. So I say a word into every basket. We shall see what comes up.'),
    ],
    barter: [
      T('Göster. Ben dövmeye devam edeyim, gözüm sende.', 'Show me. I shall go on pounding, but I am looking.'),
      T('Bu, çukurun dibini bile örtmez.', 'That would not cover the bottom of the hole.'),
      T('Güm. Oldu.', 'Thump. Done.'),
      T('Bu taşar. Taşsın, bir kere de taşsın.', 'It will spill over. Let it, for once.'),
      T('Bunu dövsem tokmağım bana küser.', 'If I pounded that, my pestle would never forgive me.'),
    ],
    thanks: T('Tanenin arasına iyi bir söz koydum. Yerken bulursun.', 'I have put a good word in with the grain. You will find it when you eat.'),
    season: [
      T('Çukurlar yağmur suyu doldu. Kuşlar içiyor, ben bekliyorum.', 'The holes are full of rain. The birds drink, and I wait.'),
      T('Tane bol. Akşam kolum kendi kendine vuruyor.', 'There is plenty of grain. In the evening my arm goes on pounding by itself.'),
      T('Menengici kabuğuyla döv, yağı elinde kalsın. Kokla.', 'Pound the pistachios in their shells and the oil stays on your hands. Smell.'),
      T('Tokmağın sesi karda uzağa gider. Kaybolan bana doğru yürüsün.', 'The sound of the pestle carries far over snow. If you are lost, walk towards me.'),
    ],
    hour: [
      T('Güm, güm. Günaydın demek.', 'Thump, thump. That means good morning.'),
      T('Kaya ısındı, tane kolay kırılıyor. İşin en tatlı yeri.', 'The rock has warmed up and the grain cracks easily. This is the best part.'),
      T('Tokmak sustu mu Isha ortaya çıkar. Yemeğin kokusunu benden önce alır.', 'When the pestle stops, Isha appears. She smells the food before I do.'),
    ],
    site: [
      T('Yuvarlak yapıdaki çukurlar direklerin. Bir kere içinde tane dövdüm, babam üç gün konuşmadı. Fark etmedim.', 'The holes in the round building are for the posts. I once pounded grain in one, and my father did not speak to me for three days. I never noticed.'),
      T('Gömülen yapıya bir sepet de sen dök. Elin değmiş olsun.', 'Tip a basket of your own into the building we are burying. Then your hand will have been in it too.'),
    ],
  }),

  /* ---------------------------------------------------------------- Reddu: big, gentle, downwind */
  c7: person({
    desc: T('Kokusundan utanır, rüzgâr altında durur. Elleri sesinden de yumuşak.', 'Shy about his smell and stands downwind. His hands are even softer than his voice.'),
    greet: [
      [T('Orada durabilirsin. Rüzgâr... Yani, koku. Ben Reddu.', 'You may want to stay over there. The wind... I mean, the smell. I am Reddu.'),
        T('Hoş geldin. Elimi uzatmıyorum, alınma, yağlı.', 'Welcome. I am not giving you my hand. Do not take it badly, it is greasy.')],
      [T('Yine geldin. Burnun mu tıkalı, iyi biri misin?', 'You came back. Is your nose blocked, or are you just kind?'),
        T('Sana yer hazırladım. Rüzgârın öbür yanında.', 'I have made a place for you. On the other side of the wind.')],
      [T('Yaklaşabilirsin. Dün derede yıkandım, balıklar gitti.', 'You can come nearer. I washed in the stream yesterday. The fish have left.')],
      [T('Sen yanımda oturunca unutuyorum. Kokuyu yani. Ötekileri de.', 'When you sit beside me I forget about it. The smell, I mean. And the rest.')],
      [T('Geleceğini duydum, saçımı kille yıkadım. Belli oluyor mu?', 'I heard you were coming and washed my hair with clay. Can you tell?')],
    ],
    about: [
      T('Deriyi hayvanın kendi beyniyle yumuşatırsın. Her hayvanın beyni kendi derisine yetermiş, büyükler öyle der. Bende tutmamış, derim çok geldi. Şaka yaptım. Ara sıra yaparım, haber veririm.',
        'You soften a hide with the animal\'s own brains. The old ones say every animal has just enough for its own hide. With me it did not work out. There was too much hide. That was a joke. I make one now and then. I will always warn you.'),
      T('Kafataslarını ben temizlerim. Önce Ama ateşe verir, sonra ben kumla ovarım, sonra duvarın dibine dizeriz. Rüyana giriyorlar mı, diye soruyorlar. Giriyorlar. Otluyorlar. Bana kızgın olanı görmedim.',
        'I am the one who cleans the skulls. First Ama gives them to the fire, then I rub them with sand, and then we set them along the foot of the wall. People ask if they come into my dreams. They do. They graze. I have never seen one that was angry with me.'),
      T('Yami\'nin çarıklarını ben yaparım, tabanı üç kat, ses çıkmasın diye. Bir gün gidecek, biliyorum. Her seferinde daha sağlam yapıyorum. İnsan gitmesini istemediği birine neden daha iyi çarık yapar? Bunu kimseye sormadım. Sana sordum galiba.',
        'I make Yami\'s footwear, with three layers in the sole, so that nobody hears her. One day she will leave. I know it. And every pair I make is stronger than the last. Why would you make better shoes for somebody you do not want to lose? I have never asked anyone that. It seems I have just asked you.'),
    ],
    barter: [
      T('Sen koy, ben bakarım. Dokunmadan bakarım.', 'You put it down and I will look. I will not touch it.'),
      T('Biraz... Neyse, söylemesi ayıp.', 'It is a little... Never mind, it would be rude to say.'),
      T('İyi. İkimiz de utanmadık.', 'Good. Neither of us had to blush.'),
      T('Bu çok. Kokuma mı acıdın?', 'That is too much. Are you sorry for me because of the smell?'),
      T('Kusura bakma, hayır demeyi beceremem. Hayır.', 'Forgive me, I am no good at saying no. No.'),
    ],
    thanks: T('Bana mı? Emin misin? Peki. Peki!', 'For me? Are you sure? All right. All right!'),
    season: [
      T('Baharda çiçekler bana yardım ediyor. Koku işinde yani.', 'In spring the flowers help me. With the smell.'),
      T('Yazın yanıma kimse gelmez. Sinekler hariç, onlar vefalı.', 'In summer nobody comes near me. Except the flies. They are loyal.'),
      T('Deri çok, gün kısa. Ellerim memnun.', 'Many hides, short days. My hands are content.'),
      T('Kışın herkes postlarımın altına girer. Kokuyu soran olmuyor.', 'In winter they all crawl under my hides. Nobody mentions the smell.'),
    ],
    hour: [
      T('Rüzgâr sabahları öbür yandan eser. En rahat vaktim.', 'In the morning the wind blows the other way. It is my easiest time.'),
      T('Kazıyorum. Ses rahatsız ediyorsa daha yavaş kazırım.', 'I am scraping. If the noise bothers you, I can scrape more slowly.'),
      T('Ateşin dumanı beni saklıyor. Akşamları ortada otururum.', 'The smoke hides me. In the evening I sit in the middle.'),
    ],
    site: [
      T('Kafataslı yapının girişinde eğil. Ben üç kere vurdum.', 'Duck when you go in to the skulls. I have hit my head three times.'),
      T('Burada çakmaktaşı bol, kazıyıcım hiç bitmez. İstersen yerini gösteririm.', 'There is plenty of flint here, so I never run out of scrapers. I can show you where, if you like.'),
    ],
  }),

  /* ---------------------------------------------------------------- Ama: politer to the skulls than to you. Her name means "but" in Turkish; English plays on something else */
  c10: person({
    desc: T('Kafataslarının yakıldığı ateşe bakar. Onlara sizden kibar davranır.', 'Tends the fire in which the skulls are burnt. She is politer to them than to you.'),
    greet: [
      [T('Adım Ama. Her lafın ortasına girerim, alış.', 'I am Ama. Short name, short patience.'),
        T('Uzat ellerini ateşe. Yabancı ol, ama burada elin soğuk olmasın.', 'Hold your hands to the fire. Stranger or not, I want no cold hands here.')],
      [T('Yine mi üşüdün? Sizin tepede ateş yok mu?', 'Cold again? Have they no fire on your hill?'),
        T('Geç otur. Şu boynuzlu konuktan sonra sıra sende.', 'Sit down. You come right after this guest with the horns.')],
      [T('Seni sordular. Kim mi? Duvarın dibindekiler.', 'They were asking after you. Who? The ones along the wall.')],
      [T('Şu külü sen karıştır. Herkese elletmem.', 'You may stir these ashes. I do not let just anyone.')],
      [T('Ölünce beni ateşe yakın koysunlar. Sen hatırlat, bunlar unutur.', 'When I die they are to put me near the fire. Remind them. This lot will forget.')],
    ],
    about: [
      T('Önce dışarıda yakarız, sonra içeri alırız. Eve duman sokmam. İri olanlar ağırbaşlı yanar. Ufaklar çıtırdar, laf dinlemez. Hepsine aynısını söylerim: Bizi doyurdun, sağ ol, gel otur.',
        'We burn them outside first and take them in afterwards. I will not have smoke indoors. The big ones burn with dignity. The little ones spit and crackle and will not listen. I say the same to each of them: you fed us, thank you, come and sit down.'),
      T('Baraq\'la aynı kış doğduk. O susmayı aldı, söylenmek bana kaldı. Bir keresinde üç gün avda kaldı, ben de üç gün ateşi büyük tuttum, görsün diye. Döndü, ateş fazla büyük, dedi. Külü kafasına atasım geldi. Attım.',
        'Baraq and I were born in the same winter. He took the silence, and I was left with the grumbling. Once he was out hunting for three days, and for three days I kept the fire high so that he could see it. He came back and said the fire was too big. I felt like throwing the ashes at his head. So I did.'),
      T('Gömdüğümüz yapının ateşini ben söndürdüm. Herkes toprağa bakıyordu, ben köze. Son közü aldım, buraya, bu ateşin içine koydum. Kimseye söylemedim. Yapı bitti, ateşi bitmedi. Şimdi onunla ısınıyorsun. Nasıl, sıcak mı?',
        'I put out the fire in the building we are burying. They were all looking at the earth, and I was looking at the ember. I took the last one and laid it in this fire here. I told nobody. The building is finished, and its fire is not. You are warming yourself at it now. Well, is it warm?'),
    ],
    barter: [
      T('Getir. Lafı dolandırma, ne isteyeceksen iste.', 'Let me see it. And no beating about the bush, say what you want.'),
      T('Bununla bir göz kırpımı ısınırız.', 'That would keep us warm for a blink.'),
      T('Tamam. Köz başında verilen söz tutulur.', 'Done. A word given over embers is kept.'),
      T('Deli misin sen? Neyse, deliyi ateşten kovmayız.', 'Are you mad? Never mind, we do not turn the mad away from the fire.'),
      T('Bunu alsam duvarın dibindekiler alınır.', 'If I took that, the ones along the wall would be offended.'),
    ],
    thanks: T('Ateşe söyledim, parladı. O da sağ ol diyor.', 'I told the fire, and it flared up. It thanks you too.'),
    season: [
      T('Odun ıslak, ateş öksürüyor. Kuruyunca geçer.', 'The wood is wet and the fire has a cough. It will pass when it dries.'),
      T('Yazın herkes ateşten kaçar. Sonbaharda adımı yine hatırlarlar.', 'In summer they all avoid the fire. In autumn they will remember my name again.'),
      T('Sürüler geçti, konuğum çok. Duvarın dibinde yer açıyorum.', 'The herds have come through, and I have many guests. I am making room along the wall.'),
      T('Bu kış kimse ölmeyecek. Öyle dedim, öyle olacak.', 'Nobody dies this winter. I have said so, and that is that.'),
    ],
    hour: [
      T('Köz uyandı. Siz uyanmadınız.', 'The embers are up. You lot are not.'),
      T('Gündüz ateşi küçük olur. Odunu karanlığa sakla.', 'A day fire should be small. Save the wood for the dark.'),
      T('Otur. Gece kimse ateşe sırtını dönmez, Baraq hariç.', 'Sit. Nobody turns their back on the fire at night, apart from Baraq.'),
    ],
    site: [
      T('Kafataslı yapıya girerken bir şey söyle. Ne olursa. Selamsız girilmez.', 'Say something when you go in to the skulls. Anything will do. One does not walk in without a greeting.'),
      T('O yapı dolunca üstünde oturacağız. Ev değişir, yer değişmez.', 'When that building is full we shall sit on top of it. The house changes. The place does not.'),
    ],
  }),

  /* ---------------------------------------------------------------- Isha: you did not see her */
  c11: person({
    desc: T('Hep saklanır. Nerede olduğunu sormazsan küser.', 'Always hiding. Sulks if you do not ask where she is.'),
    greet: [
      [T('Beni görmedin. Görmedin, değil mi?', 'You did not see me. You did not, did you?'),
        T('Şşt! Ben bir taşım.', 'Shh! I am a stone.')],
      [T('Arkandayım! Çoktandır. Üç kere kaşındın.', 'I am behind you! I have been for ages. You scratched yourself three times.'),
        T('Buldun beni. Bir daha say, bu sefer yavaş.', 'You found me. Count again, and slower this time.')],
      [T('Sana en iyi yerimi göstereceğim. Gözünü kapat. Şimdi bul.', 'I will show you my best place. Close your eyes. Now find it.')],
      [T('Bugün saklanmadım, seni bekledim. Fark ettin mi?', 'I did not hide today. I waited for you. Did you notice?')],
      [T('Sen gidince saklanmanın tadı yok. Kimse senin kadar yanlış yere bakmıyor.', 'Hiding is no fun when you are gone. Nobody looks in the wrong places as well as you do.')],
    ],
    about: [
      T('Dedem beni taşın arkasında unuttu, ben de kıpırdamadım. Kar yağdı, dilimle tuttum. Herkes ağlıyordu, oysa ben kazandım! Dedem o gün bana mızrağını verdi. Taşıyamıyorum ama benim.',
        'Grandfather forgot me behind a stone, and I did not move. It snowed, and I caught it on my tongue. Everybody was crying, but I had won! That day Grandfather gave me his spear. I cannot lift it, but it is mine.'),
      T('Bir kere kafataslarının arasına saklandım. Boynuz takınca kimse bulamıyor. Ateşe bakan nine geldi, hepsine tek tek hoş geldin dedi, bana da dedi. Beni ele vermedi. Sonra bir parça et uzattı. Ötekilere vermedi.',
        'I hid among the skulls once. If you put on horns nobody can find you. Old Ama came and welcomed them one after the other, and she welcomed me as well. She did not give me away. Then she held out a piece of meat. The others got none.'),
      T('Gömülen yapıda bir yerim vardı, en iyisi oydu. Şimdi toprak doluyor. Çakıllarım orada kaldı, yedi tane. Annem alalım mı, dedi. İstemedim. Biri onları bulana kadar ben kazanıyorum.',
        'I had a place in the building they are burying, and it was the best one. Now it is filling up with earth. My pebbles are still in there, seven of them. My mother asked if we should fetch them. I said no. Until somebody finds them, I am winning.'),
    ],
    barter: [
      T('Elini aç. Öbürünü de. Arkandakini de!', 'Open your hand. The other one as well. And what is behind you!'),
      T('Bu saklamaya bile değmez.', 'That is not even worth hiding.'),
      T('Tamam! Şimdi gözünü kapat, gidiyorum.', 'All right! Now close your eyes, I am off.'),
      T('Bunu öyle bir saklayacağım ki ben bile bulamayacağım!', 'I am going to hide this so well that I will never find it myself!'),
      T('Iıh. Bunu sen sakla.', 'Uh-uh. You can hide that one.'),
    ],
    thanks: T('Sağ ol! Nerede olduğumu sana söyleyeceğim. Bir kere.', 'Thank you! I will tell you where I am. Once.'),
    season: [
      T('Otlar uzadı! Çömelince yok oluyorum.', 'The grass is tall! When I crouch I am gone.'),
      T('Gölgeye saklanıyorum, gölge küçülüyor, ayağım dışarıda kalıyor.', 'I hide in the shade, and the shade shrinks, and then my feet stick out.'),
      T('Yaprakların altı güzel ama hapşırtıyor.', 'Under the leaves is good, but it makes you sneeze.'),
      T('Karda saklanılmıyor. İzim beni söylüyor.', 'You cannot hide in the snow. My tracks tell on me.'),
    ],
    hour: [
      T('Herkes uyurken saklandım. Kimse aramadı.', 'I hid while everyone was asleep. Nobody looked for me.'),
      T('Dedem yatıyor. Kulakları yatmıyor, dikkat et.', 'Grandfather is lying down. His ears are not. Be careful.'),
      T('Karanlıkta herkes saklanmış oluyor. Sayılmaz.', 'In the dark everybody is hidden. It does not count.'),
    ],
    site: [
      T('Yuvarlak yapıda taşların arkası dolu. Hepsi benim.', 'The places behind the stones in the round building are taken. They are all mine.'),
      T('Sizin tepede kocaman taşlar varmış. Birinin arkasına kaç kişi saklanır?', 'They say you have huge stones on your hill. How many people can hide behind one?'),
    ],
  }),
};

/* ------------------------------------------------------------------ the companion from home, by role */
export const AWAY_TEXT = {
  hunter: {
    road: [T('Önden ben yürürüm. Durursam sen de dur.', 'I walk in front. If I stop, you stop.'), T('Şu sırtın ardından su kokusu geliyor. Sürü de oradadır.', 'I smell water behind that ridge. There will be a herd as well.')],
    karahantepe: T('Burada herkes taşa bakıyor. Arkalarından sürü geçse görmezler.', 'They all look at stone here. A herd could walk past behind them.'),
    sayburc: T('Boğayı iyi yontmuşlar. Başını böyle eğdiyse kaçacak yer aramaya başla.', 'They have carved that bull well. When it holds its head like that, start looking for a way out.'),
    cakmaktepe: T('Bunlar benden sessiz yürüyor. Keyfim kaçtı.', 'These people walk more quietly than I do. It has spoiled my mood.'),
    back: T('Bizim dumanı gördüm. Adımım kendiliğinden hızlandı.', 'I can see our smoke. My feet sped up by themselves.'),
  },
  forager: {
    road: [T('Yol kenarında ne bittiğine bak. Dönerken toplarız.', 'Look what grows along the path. We can gather it on the way back.'), T('Yavaş. Yenecek bir şeyin üstüne basıyorsun.', 'Slowly. You are standing on something we could eat.')],
    karahantepe: T('Toprak ince, ama kaya dibinde iyi tane tutmuş. Bir avuç aldım. Sordum da aldım.', 'The earth is thin, but there is good grain at the foot of the rocks. I took a handful. I did ask.'),
    sayburc: T('Siyez burada bizimkinden uzun. Bütün gün nedenini düşündüm.', 'The einkorn stands taller here than ours. I have wondered why all day.'),
    cakmaktepe: T('Taneyi kayanın içinde dövüyorlar. Bakarken kolum ağrıdı.', 'They pound their grain inside the rock itself. My arm aches from watching.'),
    back: T('Sepetim giderkenkinden ağır. Olur öyle.', 'My basket is heavier than when we left. These things happen.'),
  },
  carver: {
    road: [T('Şu kayaya dokun. Damarı yok. Keşke eve taşıyabilsek.', 'Feel that rock. Not a seam in it. If only we could carry it home.'), T('Yoldaki taşlara vurup duruyorum. Sesi iyi olanın yerini aklımda tutarım.', 'I keep knocking on the rocks we pass. When one rings well, I remember the place.')],
    karahantepe: T('Oturan adama elimi sürdüm. Kaburgası var. Ben eve dönünce kazmayı nasıl elime alacağım?', 'I laid my hand on the seated man. He has ribs. How am I to pick up my tools again at home?'),
    sayburc: T('Parmağımla gezdim: Çizgi bir kere bile duraksamamış. Kıskandım, iyi geldi.', 'I followed the line with my finger, and it never hesitates, not once. I am envious. It does me good.'),
    cakmaktepe: T('Taşlarını düz bırakmışlar. Önce acıdım, sonra başından ayrılamadım.', 'They have left their stones plain. At first I was sorry for them. Then I could not walk away.'),
    back: T('Bizim taşlar bekliyor. Gördüklerimi onlara nasıl söylerim?', 'Our stones are waiting. How do I tell them what I have seen?'),
  },
  hideworker: {
    road: [T('Çarığının bağını gevşet, ayağın şişti. Bu yol ayak yer.', 'Loosen your laces, your feet have swollen. This road eats feet.'), T('Konuşarak yürüyelim. Susunca yol iki kat uzuyor.', 'Let us talk as we go. Silence makes a road twice as long.')],
    karahantepe: T('Hepsi toz içinde. Bir silkelesem altından üç kişi daha çıkar.', 'They are all covered in dust. Give them a shake and you would find three more people underneath.'),
    sayburc: T('Zina\'nın dikişine baktım. Bir kusur buldum, küçücük. İçim rahat etti.', 'I have looked at Zina\'s seams. I found one fault, a tiny one, and felt better.'),
    cakmaktepe: T('O iri adam deriyi benden iyi yumuşatıyor. Kokusu da ondanmış, hak etmiş.', 'That big man softens hides better than I do. So that is where the smell comes from. He has earned it.'),
    back: T('Kimse bir şey sormasın. Hepsini baştan sona ben anlatacağım.', 'Nobody is to ask anything. I am going to tell it all from the beginning.'),
  },
  grinder: {
    road: [T('Sağ elin boş mu? Al şu lokmayı.', 'Is your right hand empty? Then take this.'), T('Yolda yenmeyen yemek yük olur, canım. Ye de hafifleyelim.', 'Food you do not eat on the road is only weight, my dear. Eat, and we shall both be lighter.')],
    karahantepe: T('Lapada taş var. Bir şey demedim, Sarru zaten bana bakıyordu.', 'There is grit in the porridge. I said nothing. Sarru was watching me.'),
    sayburc: T('Burada anlatmaktan yemek soğuyor. Dayanamadım, kalkıp ben dağıttım.', 'Here the food goes cold while they talk. I could not bear it, so I got up and served.'),
    cakmaktepe: T('Kimse bir şey istemiyor, herkes aç. Olur mu öyle? Ben hallederim.', 'Nobody asks for anything, and everybody is hungry. That will not do. I will see to it.'),
    back: T('Taşım soğumuştur. Ben yokken ne yediklerini hiç sormayayım.', 'My stone will have gone cold. I would rather not ask what they have been eating.'),
  },
  storyteller: {
    road: [T('Yavaş yürü. Dizim her tepeye ayrı küsüyor.', 'Walk slowly. My knee has a separate quarrel with every hill.'), T('Bu yolu ninem de yürümüş. Ya da ben öyle anlattım. Hangisi, artık bilmiyorum.', 'My grandmother walked this road too. Or I told it that way. By now I cannot say which.')],
    karahantepe: T('Duvardaki başa bir şey sordum, cevap vermedi. Gözümde büyüdü.', 'I asked the head in the wall a question, and it did not answer. I think more of it now.'),
    sayburc: T('Tellu\'nun sesi gür, hikâyesi uzun. Yarısında uyumuşum. Güzel uyumuşum.', 'Tellu has a big voice and a long story. I slept through half of it. I slept very well.'),
    cakmaktepe: T('Öyle güzel susuyorlar ki bölmeye kıyamadım. Ben! Düşün.', 'They are silent so beautifully that I had not the heart to interrupt. Me! Imagine.'),
    back: T('Akşama anlatacak çok şeyim var. Bir kısmı gerçekten oldu.', 'I have a great deal to tell tonight. Some of it really happened.'),
  },
  firekeeper: {
    road: [T('Ateşe kim bakıyor şimdi? Söyleme. Yok, söyle.', 'Who is minding the fire now? Do not tell me. No, tell me.'), T('Közü yanımda taşıyorum, boynuzun içinde. Kimseye güvenmediğimden değil. Biraz ondan.', 'I am carrying an ember, in a horn. It is not that I trust nobody. Well, it is a little.')],
    karahantepe: T('Ateşleri fena değil. Dalları yanlış koymuşlar, ama fena değil.', 'Their fire is not bad. The branches are laid wrong, but it is not bad.'),
    sayburc: T('Herkes konuşuyor, ateşe bakan yok. İki dal attım, kimse görmedi.', 'They all talk and nobody minds the fire. I put on two branches, and no one noticed.'),
    cakmaktepe: T('Buranın ateşçisi bana, külü yanlış tutuyorsun, dedi. Haklıydı. Bir daha gelmem. Belki gelirim.', 'The woman who keeps their fire told me I was holding the ash wrongly. She was right. I am never coming back. Perhaps I am.'),
    back: T('Önce ocağa bakacağım, sonra size. Sırası bu.', 'I look at the hearth first and at the rest of you afterwards. That is the order.'),
  },
};
export const RESIDENT_TEXT = Object.fromEntries(RESIDENTS.map(({ id, role, site }) => [id, { role, ...PEOPLE[id], ...(AWAY_TEXT[role] ? { away: AWAY_TEXT[role][site] } : {}) }]));

/* ------------------------------------------------------------------ guests at home; the lines fit anybody from that place */
export const VISITOR_TEXT = {
  karahantepe: {
    come: T('Yol taşının yanında üstü başı beyaz toz biri duruyor. Kaya yontanların tepesinden.', 'Somebody white with dust is standing by the cairn. They have come from the hill where the rock is carved.'),
    gift: T('Eli boş gelinmez, dedi, avcuna bir şey bıraktı.', 'One does not come with empty hands, they said, and put something in yours.'),
    go: T('Konuk yola çıktı. Büyük taşlardan birinin dibinde bir avuç beyaz toz kaldı.', 'The guest has set out again. There is a handful of white dust at the foot of one of the great stones.'),
    lines: [
      T('Taşlarınız ne uzun! Boyunları ağrımıyor mu?', 'How tall your stones are! Do their necks not ache?'),
      T('Buranın kayasına elimi koydum, bizimkinden selam söyledim.', 'I laid my hand on the rock here and gave it greetings from ours.'),
      T('Bir günde üç kişi bana yemek verdi. Bizim tepede duyulmasın.', 'Three people have fed me in one day. Do not let them hear of it at home.'),
      T('Yol uzundu. Dönerken kısalır, hep öyle olur.', 'It was a long way. It will be shorter going back. It always is.'),
    ],
  },
  sayburc: {
    come: T('Hikâyesi bol tepeden bir konuk geldi. Oturmadan yolu anlatmaya başladı.', 'A guest has come from the hill of many stories, and began to describe the road before sitting down.'),
    gift: T('Yolda bunu görünce aklıma sen geldin, dedi, uzattı.', 'When I saw this on the road I thought of you, they said, and held it out.'),
    go: T('Konuk gitti. Yere senin bir resmini çizmiş, burnun biraz büyük.', 'The guest has gone, leaving a drawing of you on the ground. The nose is a little large.'),
    lines: [
      T('Taşlarınızda ne çok hayvan var! Hiçbiri ötekiyle konuşmuyor, yazık.', 'There are so many animals on your stones, and none of them talk to each other. What a pity.'),
      T('Şu tilki nereye gidiyor? Kimse bilmiyor mu? Ben buluncaya kadar buradayım.', 'Where is that fox going? Does nobody know? I shall stay until I find out.'),
      T('Bu akşam hikâye var mı? Yoksa bende var. Varsa yine var.', 'Is there a story tonight? If not, I have one. If there is, I still have one.'),
      T('Ateşin bu yanından her şey başka görünüyor. Yer değiştirelim mi?', 'Everything looks different from this side of the fire. Shall we change places?'),
    ],
  },
  cakmaktepe: {
    come: T('Eski usul avcıların tepesinden biri gelmiş. Ne zaman geldiğini gören yok.', 'Somebody is here from the hill of the older hunters. Nobody saw them arrive.'),
    gift: T('Bir şey demeden yanına bir şey koydu, sonra başka yana baktı.', 'They put something down beside you without a word and looked the other way.'),
    go: T('Konuk kalkmış. İzi yol taşına kadar var, sonrası yok.', 'The guest has left. There are tracks as far as the cairn, and none after it.'),
    lines: [
      T('Taşlarınızın elleri var. Bir şey mi istiyorlar?', 'Your stones have hands. Do they want something?'),
      T('Burada çok ses var. Kötü değil. Çok.', 'There is a lot of noise here. It is not bad. It is a lot.'),
      T('Kuzeyde bir sürü gördüm. Biliyorsunuzdur. Yine de söyledim.', 'I saw a herd in the north. You will know about it. I have said it all the same.'),
      T('Közü iyi saklıyorsunuz. Doğrusu bu.', 'You keep your embers well. That is how it should be done.'),
    ],
  },
};

/* ------------------------------------------------------------------ one shared act in every place */
export const RITE_TEXT = {
  procession: {
    title: T('Geçit töreni', 'Procession'),
    intro: T('Gün eğildi. Etti merdivenin başında, parmağı dudağında. Arkanda altı kişi var, soluklarını duyuyorsun. Bir merdivenden inilecek, dikmelerin arasından geçilecek, duvardaki başın önünde durulacak, öbür merdivenden çıkılacak. Bugün önde sen yürüyorsun. Yavaş.',
      'The day is drawing in. Etti stands at the top of the stair with a finger to his lips. There are six people behind you, close enough to hear them breathe. Down one stair, between the shafts, a halt before the head in the wall, up by the other stair. Today you walk in front. Slowly.'),
    how: T('Işığı izle, koşma, başın ve su teknesinin önünde biraz dur.', 'Follow the light, do not run, and pause before the head and the basin.'),
    start: T('Önce sol ayak. Arkandakiler de seninle iniyor.', 'Left foot first. The others are coming down with you.'),
    steps: [
      { id: 'stair', text: T('Basamak soğuk. Dışarının sesi omuz hizasında kaldı.', 'The step is cold. The sounds of the day have stopped at the height of your shoulders.') },
      { id: 'pillars', text: T('Dikmeler senin boyunda. Aralarından geçerken omzunu çekiyorsun, kalabalıkta yürür gibi.', 'The shafts are as tall as you. You draw in your shoulder as you pass between them, the way one does in a crowd.') },
      { id: 'head', text: T('Baş sana bakıyor. Ne diyeceğini kimse söylememişti.', 'The head is looking at you. Nobody told you what to say.') },
      { id: 'basin', text: T('Su, kanaldan tekneye iniyor. Elini ıslatıp alnına götürüyorsun, arkandakiler de.', 'Water runs down the channel into the basin. You wet your hand and touch your forehead, and so do those behind you.') },
      { id: 'out', text: T('Öbür merdiven, sonra hava. Etti başını sallıyor: İlk taşa kadar susulacak.', 'The other stair, and then air. Etti nods. Nobody speaks before the first stone.') },
    ],
    done: [
      T('İlk taşa varınca herkes birden konuşmaya başladı.', 'At the first stone everybody began to talk at once.'),
      T('Etti basamakları bir daha saydı. Eksik yokmuş.', 'Etti counted the steps once more. None was missing.'),
      T('Yukarıda herkes birbirinin yüzüne bir kez daha baktı.', 'Up in the open they all took a second look at each other\'s faces.'),
    ],
    learned: T('Nanu elini tuttu, bir yüzün taşa nasıl girdiğini gösterdi: Önce kaşın gölgesi, sonra burun.', 'Nanu guided your hand and showed you how a face goes into stone: first the shadow of the brow, then the nose.'),
    card: 'karahan_pillars', evidence: 'debated',
    note: T('Oda, dikmeler, baş, kanal ve iki merdiven gerçek. Kazı ekibi burada bir geçiş töreni yapılmış olabileceğini düşünüyor. Yürüyüşün sırası, susma kuralı ve alna götürülen su bizim kurgumuz; orada ne yapıldığını kimse bilmiyor.',
      'The room, the shafts, the head, the channel and the two stairs are real. The excavators think a rite of passage may have been held here. The order of the walk, the rule of silence and the water on the forehead are ours. Nobody knows what was done there.'),
  },
  relief: {
    title: T('Kabartmanın hikâyesi', 'Story of the relief'),
    intro: T('Kabartmalı odada hep birlikte sekinin karşısına oturdunuz. Tellu ayakta, meşaleyi alçakta tutuyor, gölgeler taşın üstünde kımıldıyor. Imru köşede, kollarını kavuşturmuş. Önce figürlere tek tek bakacaksın. Sonra Tellu anlatacak, Imru da dudağını ısıracak.',
      'You all sit down facing the bench in the relief room. Tellu stands, holding the torch low, and the shadows stir on the stone. Imru is in the corner with her arms folded. First you will look at the figures one by one. Then Tellu will tell the story, and Imru will bite her lip.'),
    how: T('Figürlere sırayla bak, sonra hikâyeyi dinle.', 'Look at the figures one after the other, then listen to the story.'),
    start: T('Boğadan başla. Herkes ondan başlar.', 'Begin with the bull. Everyone does.'),
    steps: [
      { id: 'bull', text: T('Boğa başını eğmiş. Gövdesini yandan, boynuzlarını yukarıdan görüyorsun. Yontan sanki iki yerde birden durmuş.', 'The bull has lowered its head. You see its body from the side and its horns from above, as if the carver had stood in two places at once.') },
      { id: 'snake_man', text: T('Çömelmiş bir adam. Bir eli havada, altı parmağı açık. Öbüründe tuttuğuna kimi yılan diyor, kimi çıngırak.', 'A man is squatting with one hand raised and six fingers spread. What he holds in the other is a snake to some and a rattle to others.') },
      { id: 'leopards', text: T('İki leopar. Ağızları açık, dişleri görünüyor, kuyrukları gövdelerine doğru kıvrık. İkisi de aynı adama dönmüş.', 'Two leopards. Their mouths are open, their teeth are showing, and their tails curl back towards the body. Both have turned to the same man.') },
      { id: 'man', text: T('Adam öne, yani sana bakıyor. Boynunda üç köşeli bir süs var. İki yanındakilere aldırmıyor, ya da öyle görünmek istiyor.', 'The man looks straight ahead, at you. There is a three-cornered ornament at his neck. He pays no attention to what stands on either side of him, or would like you to think so.') },
    ],
    done: [
      T('Tellu eğildi. Imru, altıncı parmağı unuttun, dedi.', 'Tellu bowed. You forgot the sixth finger, said Imru.'),
      T('Kimse kalkmadı. Herkes taşta bir de kendi hikâyesini aradı.', 'Nobody got up. They were all looking for a story of their own in the stone.'),
      T('Meşale söndü. Leoparlar gözünün önünde biraz daha kaldı.', 'The torch went out. The leopards stayed before your eyes a little longer.'),
    ],
    learned: T('Tellu, al götür, dedi, ama yolda sallama, sonu dökülür.', 'Take it with you, said Tellu, but do not shake it on the road, or the ending will fall out.'),
    card: 'saybuc_relief', evidence: 'debated',
    note: T('Beş figür ve duruşları gerçek, hikâye bizim. Anlamını kimse bilmiyor. Kazıyı yürüten Eylem Özdoğan, birbirine bağlı bir ya da birkaç hikâye olabileceğini düşünüyor. Kabartma MÖ 9. binyıldan, yani oyunun zamanından genç.',
      'The five figures and their poses are real, and the story is ours. Nobody knows what they mean. The excavator, Eylem Özdoğan, thinks they may belong to one or several connected stories. The relief dates to the 9th millennium BCE, so it is younger than the time of this game.'),
  },
  burial: {
    title: T('Yapıyı gömme', 'Burying the building'),
    intro: T('Bu yapı eskidi. Direkleri çıkarıldı, işe yarar taşları alındı, közünü Ama götürdü. Şimdi içi toprak ve çakılla dolacak. Sepetler sıra sıra duruyor. Baraq bir şey demeden ilk sepeti döküyor. Sonra herkes sana bakıyor, sıra sende.',
      'This building has grown old. The posts are out, the good stones have been taken, and Ama has carried off the ember. Now it will be filled with earth and rubble. The baskets stand in a row. Baraq tips out the first one without a word. Then everybody looks at you. It is your turn.'),
    how: T('Sepeti herkesle birlikte kaldır, birlikte boşalt.', 'Lift your basket together with the others and tip it out together.'),
    start: T('Suna her sepete eğilip bir şey söylüyor. Ne söylediği sorulmaz.', 'Suna bends over each basket and says something into it. One does not ask what.'),
    steps: [
      { id: 'first', text: T('İlk sepet boşaldı. Toprak tabana çarpınca yapı bir kez ses verdi.', 'The first basket is empty. When the earth struck the floor, the building answered once.') },
      { id: 'level', text: T('Son taşlar sıra sıra dizildi, çukur kalmadı. Isha üstünde zıplıyor, kimse kızmıyor.', 'The last stones have been laid in rows, and the hollow is gone. Isha is jumping up and down on it, and nobody scolds her.') },
    ],
    done: [
      T('Herkes ellerini toprağa sildi, olduğu yere oturdu.', 'They all wiped their hands on the earth and sat down where they were.'),
      T('Ateş yakıldı, yemek geldi. Yapı altınızda, siz üstünde.', 'A fire was lit and food came. The building is below you now, and you are above it.'),
      T('Baraq avcunu toprağa koydu, uzun süre kaldırmadı.', 'Baraq laid his palm on the ground and left it there for a long while.'),
    ],
    learned: T('Baraq seni yanına oturttu, ikiniz uzun süre hiçbir şey yapmadınız. Zormuş.', 'Baraq made you sit beside him, and for a long time the two of you did nothing. It was harder than it looks.'),
    card: 'cakmak_burial', evidence: 'debated',
    note: T('Çakmaktepe\'de bir ortak yapının duvar taşları alınmış, içi de bilerek doldurulmuş görünüyor. Kazı ekibi bunu bir veda olarak yorumluyor. Göbeklitepe\'de ise bilerek gömme görüşü artık reddediliyor. Sepetler, sözler ve yemek bizim.',
      'At Çakmaktepe the wall stones of one communal building had been removed, and its inside seems to have been filled on purpose. The excavators read this as a farewell. At Göbeklitepe the idea of deliberate burial is now rejected. The baskets, the words and the meal are ours.'),
  },
};

/* ------------------------------------------------------------------ the tale of the relief, as Tellu tells it (original, written for this game) */
export const STORY_LEOPARD_MAN = {
  id: 'leopard_man', card: 'saybuc_relief', site: 'sayburc',
  title: T('Leoparların Paylaşamadığı Adam', 'The Man the Leopards Could Not Share'),
  pages: [
    { scene: 'leopard', text: T('Leopar ağzını açtı. "Bu adam benim," dedi. Öbür yandaki leopar da ağzını açtı: "Hayır, benim." Adam ikisinin ortasında duruyordu. Bu konuda ona bir şey soran olmamıştı.',
      'The leopard opened its mouth. "This man is mine," it said. On the other side the second leopard opened its mouth. "No, he is mine." The man stood between them. So far nobody had asked what he thought about it.') },
    { scene: 'bull', text: T('Peki adam oraya nasıl düştü? Boğa yüzünden. Arkadaşı boğanın önünde çömelip çıngırak sallayacak, o da arkadan dolanacaktı. Güzel bir plandı. Yalnız leoparlara haber vermeyi unutmuşlardı.',
      'So how did he get there? Because of a bull. His friend was to crouch in front of it with a rattle while he crept round behind. It was a good plan. They had only forgotten to tell the leopards.') },
    { scene: 'leopard', text: T('Adam boynundaki süsü düzeltti. "Biriniz beni yerse öbürü bütün kış ona küser," dedi. "Önce kimin olduğuma karar verin. Beklerim." Leoparlar düşündü. Düşünen leopar açlığını biraz unutur. Sen olsan ne derdin?',
      'The man straightened the ornament at his neck. "If one of you eats me, the other will sulk all winter. Decide whose I am. I can wait." The leopards thought. A thinking leopard forgets its hunger a little. What would you have said?'),
      choices: [
        { text: T('Hiçbir şey. Kıpırdamazdım.', 'Nothing. I would keep still.'), reply: T('Tellu elini dizine vurur. "Taştaki de öyle yaptı! Bak, hâlâ kıpırdamıyor."', 'Tellu slaps his knee. "So did the one on the stone! Look, he still has not moved."') },
        { text: T('Arkadaşımı çağırırdım.', 'I would call my friend.'), reply: T('"Arkadaşın altı parmağıyla sayıyor," der Tellu. "Bir adam, iki leopar, bir boğa. Kendini hep unutuyor."', '"Your friend is counting on his six fingers," says Tellu. "One man, two leopards, one bull. He always forgets himself."') },
      ] },
    { scene: 'bull', text: T('Leoparlar gidip boğaya sordu. "Benim peşimden geldi," dedi boğa, "öyleyse benim." Çıngıraklı arkadaş saydı, her seferinde başka bir sayı buldu. Sabah oldu, akşam oldu. Hepsi haklıydı, iş de o yüzden uzuyordu.',
      'The leopards went and asked the bull. "He was following me," said the bull, "so he is mine." The friend with the rattle counted and got a different number every time. Morning came, then evening. All of them were right, and that was the trouble.') },
    { scene: 'fire', text: T('Sonu mu? Sonu yok. Karar verdikleri gün adamı yerler. O yüzden hepsini taşa yan yana koyduk, tartışmanın tam ortasında. Biz de her akşam anlatır, bitirmeden kalkarız. Adam hâlâ ayakta. Demek iyi anlatıyoruz.',
      'The ending? There is none. The day they decide, he is eaten. So we put them all on the stone in the middle of the argument, and every evening we stop before the end. The man is still standing. We must be telling it well.') },
  ],
};
