# Gobeklitepe - Anadolu: sürüm geçmişi ve geliştirme planı

Şu anki sürüm: **v0.4.1 Açık lisans** (27 Aralık 2026). Sıradaki: **v0.5 Yılın çarkı**.

Bu dosya oyunun nereden gelip nereye gittiğini anlatır. Her yeni sürümde güncellenir: biten iş plandan geçmişe taşınır. Kurulum ve tuşlar için [README.md](README.md), arkeolojik kaynaklar için [docs/ARASTIRMA.md](docs/ARASTIRMA.md). An English version follows [below](#english).

| Sürüm | Tarih | Konu | Durum |
|---|---|---|---|
| v0.1 | 26.12.2026 | İlk oynanabilir sürüm | bitti |
| v0.2 | 26.12.2026 | Topluluk | bitti |
| v0.3 | 26.12.2026 | Usta eller | bitti |
| v0.4 | 27.12.2026 | Taş Tepeler ağı | bitti |
| v0.4.1 | 27.12.2026 | Açık lisans | bitti |
| v0.5 | | Yılın çarkı | planlandı |
| v1.0 | | Cila | planlandı |

## Değişmeyen ilkeler

Oyun, Taş Tepeler'de günlük hayat üzerine bir makaleden yola çıkar ve MÖ 9500 dolaylarında geçer. Çanak çömlek, metal, tekerlek, yazı, para, kral ya da rahip sınıfı yoktur. Müzik de yoktur; yalnızca doğanın, taşın, ahşabın, ateşin ve bedenin sesi duyulur. Bütün görüntü ve sesler kodla üretilir, sonuç ağ bağlantısı istemeyen tek bir HTML dosyasıdır. Bilgi taşları neyin kesin, neyin tartışmalı, neyin canlandırma olduğunu söyler. Oyun ticari değildir, ama içine yalnızca açık lisanslı kod girer.

## Sürüm geçmişi

### v0.1 İlk oynanabilir sürüm (26.12.2026)

Her şeyin başladığı gün: bir tepe, bir dere, bir ocak ve taşların çevresinde bir köy. Oyuncu mevsimini seçerek başlar ve mevsim zorluğun ta kendisidir. İlkbahar bereketlidir, sonbahar daha sıkı, yaz kurak, kış sert. Açlık, susuzluk, yorgunluk, soluk, vücut ısısı ve aidiyet izlenir; gün şafaktan geceye altı bölüme ayrılır.

Toplayıcılık, yay ve mızrakla av, hayvan parçalama, yemek pişirme, alet ve giysi yapımı bu sürümde geldi. Köyün büyük işi bir T biçimli dikilitaştır: taş ocağında sökülür, biçimlendirilir, kabartması işlenir, birlikte taşınır ve törenle dikilir. Hikâye gecesi, ata töreni, su dökme, şölen ve dikme törenleri de buradadır. Arazi, su, sis, gökyüzü, bitkiler, hayvanlar ve sesler kodla üretildi; arayüz Türkçe ve İngilizce hazırlandı.

### v0.2 Topluluk (26.12.2026)

Köy, kalabalık olmaktan çıkıp tanıdık yüzlere dönüştü. On iki köylünün her biriyle beş basamaklı ayrı bir ilişki kurulur; kendi hikâyelerini anlatır, bir şey ister, parasız değiş tokuş yapar, işe yardıma gelirler. Lilu ile Beno'ya üç ders öğretilebilir. İki yeni mini oyun ve bir Topluluk sayfası eklendi.

Doğa da zenginleşti: küçük kuşlar, keklik, tavşan, kelebek. Toplanacak bitkiler uzaktan seçilir oldu, sonbahar zorlaştırıldı. Açılış hızlandı, bitki örtüsünün yükü yarıya indi, görüntü kalitesi ilk açılışta ekran kartına göre seçilmeye başladı.

### v0.3 Usta eller (26.12.2026)

Bu sürüm el emeğini anlatır. Taş alet artık tek hamlede çıkmaz: çekirdek açılır, yonga koparılır, kenar rötuşlanır, sap bağlanır. Çıkan alet kaba, sağlam ya da usta işi olur ve altı el becerisi zamanla gelişir. Oyuncu kendi kabartmasını çizebilir; çizim dikilitaşa ve ev duvarındaki levhaya gerçek kabartma olarak işlenir.

Kendi evini kurma da burada geldi: dört yer, üç plan, dört yapı aşaması ve yedi döşeme parçası. Tavşan ve keklik için ilmik tuzak, ceylan için köylülerle birlikte sürek avı eklendi. Kışın saklanan yiyecek nem ve fareden eksilebilir, ev deposu bunu önler.

**Düzeltilen hata:** v0.1 ve v0.2'de ata töreni normal oyunda başlatılınca oyuncu yürüyemiyor, dikilitaşlara gidemiyordu.

### v0.4 Taş Tepeler ağı (27.12.2026)

Oyuncu ilk kez köyün dışına çıkar. Azık, su ve yol arkadaşı hazırlanır, yol bölge haritasında yürünür, on beş yol olayında karar verilir, ufuktaki tepelere bakarak yön bulunur. Yolun sonunda her biri kendi arazisi, yapıları, altı sakini ve ortak töreni olan üç yerleşim vardır:

- **Karahantepe:** dikmeli oda, oturan adam heykeli, insan yüzlü dikilitaş ve geçit töreni. Taşa yüz işlemek burada öğrenilir.
- **Sayburç:** boğa, leopar ve insan kabartması, yedi taş. Öğrenilen hikâye köyde anlatılabilir.
- **Çakmaktepe:** kayaya oyulmuş eski yapılar, hayvan kafatasları, yapıyı gömme töreni. Tuzak ve sürek avında ustalaştırır.

Obsidyen, deniz kabuğu ve boncuk el değiştirir; obsidyen bıçak ve kabuk kolye yapılabilir. Bağ güçlendikçe konuk sofrası kurulur, o yerlerden köye konuk gelir ve dikilitaş dikilirken yardım edilir. On sekiz sakinin her birinin kendi görünüşü ve konuşması vardır.

**Düzeltilen hata:** dünya her yeniden kurulduğunda ekran kartı belleğinde birkaç doku kalıyordu, artık boşaltılıyor. Bu sürümde 235 otomatik testin hepsi geçti. Eski sürümlerin kayıtları açılır.

### v0.4.1 Açık lisans (27.12.2026)

Oyunun kuralları ve dengesi değişmedi, kayıtlar olduğu gibi açılır. Bu sürüm depoyu GitHub'a hazırlar: ticari kullanıma kapalı lisanslı kod kalmadı.

- **Su dibindeki ışık ağı** yeniden yazıldı. Işık dalgalı yüzeyden kırılıp dibe düşürülerek hesaplanıyor. Eskiden dağınık lekeler görünürdü, şimdi birbirine bağlı ince çizgiler var. Açılışa eklediği hesap, denemelerin yapıldığı makinede saniyenin yirmide biri kadar.
- **Yağmur halkaları** hem dere ve göl hem de su birikintileri için yeniden yazıldı.
- **Leopar benekleri** kendi hücre aramamızla çiziliyor.
- **Buz deseni ve zemin çatlakları** aynı kaldı. Kaynaklarının MIT lisanslı olduğu anlaşıldı, yanlış lisans notları düzeltildi.
- **Lisans metinleri** `THIRD_PARTY_NOTICES.md` dosyasında toplandı ve oyunun Kaynaklar sayfasına eklendi. Eksik kalan "Hash without Sine" kaydı da girdi. Yeni testler lisans kayıtlarını denetliyor.
- **Depo sadeleşti:** modül sözleşmeleri tek bir [modül kılavuzunda](docs/MODULLER.md) birleşti, tek seferlik deneme betikleri çıkarıldı, deneme araçları her makinede çalışır hâle geldi.

242 otomatik testin hepsi geçti. v0.4 ve öncesinin kodu bu değişiklikleri içermez, yayımlarken bu sürümü kullan.

## Bilinen eksikler

- [ ] Oyun gerçek bir ekran kartında ve gerçek bir telefonda denenmedi. Bugüne kadarki denemeler ekran kartı olmayan bir makinede yapıldı.
- [ ] Sesler kodla üretildi ve ölçüldü, ama kimse kulakla dinleyip dengelemedi.
- [ ] Mini oyunların, sürek avının ve yolculuğun zorluğu yalnızca otomatik denemelerle ayarlandı.
- [ ] Sayburç'ta bazı duvar uçlarında ince koyu çizgiler görünebiliyor.
- [ ] Köyde, Karahantepe odasının ve Sayburç kabartmasının birer benzeri hâlâ duruyor. v0.4'te bu yerler asıl hâliyle geldiği için ikisi tekrar gibi kalıyor.
- [ ] Öğle vakti suya tepeden dik bakınca güneşin yansıması düz beyaz bir leke gibi görünüyor.
- [ ] Yıldız tablosunun ticari kullanımı kesin değil (bkz. README, Lisans).

## Geliştirme planı

Aşağıdaki maddeler taslaktır. Bir sürüme başlarken kapsam kesinleşir, oynarken çıkan geri bildirim öne alınır.

### v0.5 Yılın çarkı

Şimdiye kadar her yaşam tek bir mevsimde geçiyor. Bu sürümde mevsimler birbirine bağlanacak ve hayat bir kuşaktan ötekine sürecek.

- [ ] Mevsimler aynı yaşamda birbirini izler. Seçilen mevsim başlangıcı ve zorluğu belirler.
- [ ] Ev, depo, beceriler ve kurulan bağlar bir sonraki mevsime taşınır.
- [ ] Mevsim geçişlerinde geride kalanı ve yaklaşan zorluğu gösteren bir özet ekranı.
- [ ] Kışa hazırlık: kurutma, saklama, yakacak ve giysi gerçekten önem kazanır.
- [ ] Kuşak geçişi: çocuklar büyür, oyuncu bildiğini aktarır ve yaşam bir gençle sürer.
- [ ] Yabani tahıldan ekime giden ilk denemeler: tohum ayırma, küçük bir deneme yeri. Gerçekte bu değişim çok uzun sürdü, oyun bunu tek kuşakta olmuş gibi göstermeyecek.
- [ ] Köydeki iki tekrar odanın yerine Göbeklitepe'ye özgü yapılar.
- [ ] v0.1 ile v0.4 arasındaki kayıtlar açılmaya devam eder.

### v1.0 Cila

- [ ] Farklı ekran kartlarında ve telefonlarda başarım ölçümü ve iyileştirme.
- [ ] Seslerin dinlenerek dengelenmesi.
- [ ] Gerçek oyuncularla zorluk ve denge ayarı.
- [ ] Erişilebilirlik: yazı boyutu, karşıtlık, tuş değiştirme, zamanlama yardımı.
- [ ] Kişisel site için açılış sayfası.
- [ ] Projenin kendi kodu için lisans seçimi ve `LICENSE` dosyası.

---

## English

Current version: **v0.4.1 Open licences** (27 December 2026). Next: **v0.5 The wheel of the year**. Progress is tracked with the check boxes in the Turkish part above.

**Principles.** The game grew out of an article on daily life in Taş Tepeler and is set around 9500 BCE: no pottery, metal, wheel, writing, money, kings or priestly class. There is no music, only the sounds of nature, stone, wood, fire and bodies. All images and sounds are made in code, and the result is one HTML file that needs no network. Knowledge cards say what is certain, what is debated and what is reconstruction. The game is non-commercial, but only openly licensed code goes in.

### History

**v0.1 First playable version (26.12.2026).** A hill, a stream, a hearth and a village among the stones. The chosen season is the difficulty: generous spring, tighter autumn, dry summer, harsh winter. Gathering, hunting, cooking, tool and clothes making, and the long shared work of carving and raising a T-shaped pillar. Five rites, a day in six parts, vital needs, procedural land, water, sky, plants, animals and sounds, Turkish and English.

**v0.2 Community (26.12.2026).** Twelve villagers with their own relationship, stories, wishes, moneyless exchange and shared jobs; lessons for the two children; two new mini-games. Small birds, partridges, hares and butterflies. Faster start, half the plant load, graphics quality picked by graphics card.

**v0.3 Skilled hands (26.12.2026).** Knapping in several steps with rough, sound and masterly tools, six hand skills, drawing your own relief, building and furnishing a house, snares and the communal drive hunt. Fixed: in v0.1 and v0.2 the player could not walk during the rite of the ancestors.

**v0.4 The network of stone hills (27.12.2026).** Journeys on a regional map with preparation, a companion, fifteen events and finding the way by the horizon. Three settlements with their own land, buildings, six residents and shared rite: Karahantepe, Sayburç and Çakmaktepe. Obsidian, shells and beads change hands, ties grow, guests visit and help to raise the pillar. Fixed: textures left in graphics memory whenever the world was rebuilt. All 235 automated tests pass and older saves load.

**v0.4.1 Open licences (27.12.2026).** Rules and balance are unchanged and saves load as before. No code under a licence that forbids commercial use is left. Rewritten: the web of light under water (now light refracted through the waves), the rain rings on water and puddles, and the cell search of the leopard's spots. The frost pattern and the ground cracks stay; their source turned out to be MIT and the notes were wrong. Licence texts are gathered in `THIRD_PARTY_NOTICES.md` and shown on the Sources page, and new tests check the records. The module contracts became one [module guide](docs/MODULLER.md), one-off scripts are gone, and the browser tools run on any machine. All 242 automated tests pass. Code of v0.4 and earlier does not have these changes, so publish this version.

### Known gaps

Not yet tried on a real graphics card or phone; sounds never balanced by ear; difficulty tuned by automated runs only; thin dark lines at some wall ends in Sayburç; the home village still holds lookalikes of the Karahantepe room and the Sayburç relief; looking straight down at water at noon, the sun's reflection is a flat white patch; commercial use of the star table is not certain.

### Plan

Drafts; the scope is settled when work on a version begins.

**v0.5 The wheel of the year.** Seasons follow one another within one life, and house, stores, skills and ties carry over. A summary between seasons, real preparation for winter, children who grow up and carry on, first trials with sowing wild grain (in reality a very long process, and the game will not pretend otherwise), and buildings of Göbeklitepe's own in place of the two lookalike rooms. Older saves keep loading.

**v1.0 Polish.** Performance on real devices, sound balanced by ear, difficulty tuned with real players, accessibility, a landing page for the personal site, and a licence for the project's own code.
