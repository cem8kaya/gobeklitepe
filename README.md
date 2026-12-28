# Gobeklitepe - Anadolu

MÖ 9500 dolaylarında, Göbeklitepe benzeri bir yerleşimde geçen üç boyutlu hayatta kalma ve günlük yaşam oyunu. Tarayıcıda çalışır, Türkçe ve İngilizcedir. Müzik yoktur, yalnızca doğanın ve el işinin sesi duyulur.

Sürüm: **v0.9.0**. [English below](#english).

Bir mevsim seçerek başlarsın; altı günde bir mevsim döner. Yaz, sonbahar, kış ve ilkbahar aynı yaşamda birbirini izler, yıl tamamlanınca yaşam öğrettiğin çocuklardan biriyle sürebilir.

İlk kez oynuyorsan yaşam başlarken **Bana yolu göster** seçeneğine bas: rehber yürümeyi, ateşi, suyu, toplamayı ve alet yapmayı oyunun içinde adım adım gösterir. Yardım sayfasından (H) yeniden açılır.

Yazı boyutu, karşıtlık, az hareket, zamanlama yardımı ve tuş değiştirme **Erişilebilirlik** sayfasındadır (başlıkta ve molada). Moladaki **Akıcılığı ölç** oyunun cihazında ne kadar akıcı çalıştığını söyler.

## Çalıştırma

`dist/index.html` tek dosyadır. Ağ bağlantısı, kütüphane ya da sunucu istemez; tarayıcıda açman ya da sitene olduğu gibi koyman yeter. Derleme yanına `dist/tanitim/` tanıtım sayfasını da koyar; istersen o klasörü de sitene ekle. WebGL 2 gerekir.

Kaynaktan derlemek için Node.js 20.11 ya da üstü gerekir:

```
npm ci            # three.js ve esbuild
npm test          # kural, arazi, su, hayvan, arayüz, içerik ve lisans testleri
npm run build     # dist/index.html dosyasını yeniden üretir (--dev: küçültmeden)
```

Oyunu başsız bir tarayıcıda deneyen araçlar Playwright ister. Oyun için gerekli değildir:

```
npm install --no-save playwright && npx playwright install chromium
npm run play      # kısa deneme: başlat, yürü, topla, avlan, kaydet
```

## Tuşlar

| Tuş | İş |
|---|---|
| WASD, Shift, C | yürü, koş, sessiz yürü |
| E | etkileşim, işlerde basılı tut |
| Sağ fare, sol fare | nişan al, at ya da dürt |
| 1, 2, 3, 4 | yay, mızrak, meşale, boş el |
| F | ye, iç |
| I, U, J, K, M | eşya, yapım, hafıza, topluluk, harita |
| V, P | kamera, kare hızı |
| G | rehberde adımı atla |
| H, Esc | yardım, mola |

Telefonda ve tablette ekrandaki denetimler kullanılır. Geri kaydırmak önce açık sayfayı kapatır, sonra molayı açar.

## Klasörler

| Klasör | İçinde |
|---|---|
| `src/core` | girdi, oyuncu, kamera, etkileşim, törenler |
| `src/game` | oyun kuralları: saf JavaScript, node ile test edilir |
| `src/world`, `src/sky`, `src/fx` | arazi, su, gökyüzü, sis, yağış, son işlem |
| `src/flora`, `src/fauna`, `src/people`, `src/arch`, `src/props` | bitkiler, hayvanlar, insanlar, yapılar, eşyalar; hepsi kodla üretilir |
| `src/audio` | kodla üretilen doğal sesler |
| `src/ui`, `src/data` | arayüz, mini oyunlar, eşya ve tarif listeleri, metinler |
| `docs` | [modül kılavuzu](docs/MODULLER.md), [araştırma notu](docs/ARASTIRMA.md), `credits` kaynak kayıtları |
| `site` | tanıtım sayfası ve görüntüleri |
| `tests`, `tools` | testler, derleme ve deneme araçları |

Sürüm geçmişi, bilinen eksikler ve plan: [GELISTIRME.md](GELISTIRME.md)

## Lisans

**Bu projenin kendi kodu ve metinleri** için henüz bir lisans seçilmedi. Bir `LICENSE` dosyası eklenene kadar bütün hakları proje sahibindedir.

**Uyarlanan çalışmalar** açık lisanslıdır (MIT, BSD, Apache 2.0, SIL OFL). Tam metinler [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) dosyasındadır ve oyunun Kaynaklar sayfasında da görünür. Bu dosya ve Kaynaklar sayfası her kopyada kalmalıdır.

**Yıldız tablosu** (`src/sky/skydata.js`) HYG kataloğundan uyarlandı ve CC BY-SA 4.0 altında kalır: kaynağı gösterilir, değiştirilmiş hâli aynı lisansla paylaşılır. HYG'nin kaynaklarından Hipparcos verisini ESA ticari olmayan kullanım için dağıtıyor. Bu yüzden tablonun ticari bir üründe kullanılıp kullanılamayacağı kesin değildir; ticari kullanımdan önce kaynaklarına sorulmalı ya da tablo değiştirilmelidir.

---

## English

A 3D survival and daily-life game set at a Göbeklitepe-like settlement around 9500 BCE. Runs in the browser, in Turkish and English. No music, only the sounds of nature and handwork. You choose the season you begin in; every six days it turns, and once the year is complete the life can go on with one of the children you taught. New here? Choose **Show me the way** when a life begins; the help page (H) opens the guide again. **Accessibility** (title and pause) sets the size of the words, contrast, motion, help with timing and the keys; the pause screen can measure the frame rate.

**Run it.** `dist/index.html` is one self-contained file: open it, or put it on any static host. The build also writes `dist/tanitim/`, a page that introduces the game. Needs WebGL 2. To build from source (Node.js 20.11 or later): `npm ci`, `npm test`, `npm run build`. The browser tools also need Playwright: `npm install --no-save playwright && npx playwright install chromium`, then `npm run play`.

**Controls.** WASD walk, Shift run, C sneak, E interact (hold), right mouse aim, left mouse shoot or thrust, 1 bow, 2 spear, 3 torch, 4 empty hand, F eat and drink, I items, U craft, J memory, K community, M map, V camera, P frame rate, G skip a step of the guide, H help, Esc pause. On phones, use the controls on the screen.

**Source.** Rules in `src/game` are plain JavaScript and tested in node; everything you see and hear is made in code. Start with the [module guide](docs/MODULLER.md). History, known gaps and plan: [GELISTIRME.md](GELISTIRME.md#english).

**Licence.** No licence has been chosen yet for the project's own code and texts; until a `LICENSE` file is added, all rights stay with the owner. Adapted works are openly licensed (MIT, BSD, Apache 2.0, SIL OFL), full texts in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Keep that file and the Sources page of the game with every copy. The star table in `src/sky/skydata.js` is adapted from the HYG database and stays under CC BY-SA 4.0. HYG includes Hipparcos data, which ESA distributes for non-commercial use, so commercial use of this one table is not certain: ask the sources first or replace the table.
