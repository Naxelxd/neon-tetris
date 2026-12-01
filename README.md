# Neon Tetris Arena — Cloudflare Pages sürümü

Statik site (derleme adımı yalnızca `config.js` üretir). Veritabanı ve giriş **Supabase'te kalır**; Cloudflare sadece barındırır. Worker gerekmez.

## Klasörler
- `public/` → site (index.html, css/, js/, `_headers`). Radyo dosyalarını **`public/m/<klasör>/1.mp3, 2.mp3, 3.mp3`** olarak buraya koy (rock, metal, pop, hiphop, edm, synth, lofi, jazz, klasik, turkce). Cloudflare tek dosya sınırı 25 MiB.
- `public/favicon.svg`, `public/manifest.webmanifest` → site ikonu ve "ana ekrana ekle" bilgisi.
- `build.mjs` → `public/` → `dist/` kopyalar, ortam değişkenlerinden `dist/js/config.js` üretir.
- `supabase/schema.sql` → değişmedi; daha önce çalıştırdıysan tekrar gerekmez.

## Cloudflare Pages ayarları
| Alan | Değer |
|---|---|
| Yöntem | Pages → **Connect to Git** (GitHub/GitLab'a bu klasörü yükle) |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | (boş) |

**Environment variables** (Settings → Variables and Secrets, Production ve Preview'a ekle):
- `SUPABASE_URL` = `https://PROJE-KODUN.supabase.co`
- `SUPABASE_ANON_KEY` = Supabase → Project Settings → API → **anon / publishable** anahtar (service_role/secret asla)
- `SITE_URL` (isteğe bağlı) = özel alan adın, örn. `https://oyunum.com`

Değişkenleri girmeden build alırsan build bilerek hata verir (yanlış yapılandırılmış site yayına çıkmasın diye).

## Supabase'te yapılacaklar (giriş için zorunlu)
Authentication → URL Configuration:
- **Site URL**: yayın adresin (örn. `https://proje.pages.dev` veya özel alan adın)
- **Redirect URLs**: `https://proje.pages.dev/**` ve varsa `https://oyunum.com/**`
Bu adresler eksikse Google/e-posta girişi sonrası Supabase seni Site URL'de yazan **eski adrese** (eski sürüme) gönderir.
Google Cloud Console'daki yönlendirme adresi (`https://PROJE.supabase.co/auth/v1/callback`) değişmez.

## Sayfa yenileme / 404
`public/` içinde `404.html` yok; bu durumda Cloudflare Pages siteyi SPA sayar ve `/modes`, `/game/zen` gibi adresleri yenilemede `index.html`'e düşürür. `_redirects` dosyasına gerek yok (eski `/* /index.html 200` kuralını kaldırdım).

## Yerelde deneme
`.env.example` → `.env` yap, doldur, sonra `npm run dev` (SPA yönlendirmeli yerel sunucu).

## Oyun hissi (sabit)
Yan kayma gecikmesi 150 ms, yan kayma hızı 33 ms, hızlı düşme = yer çekiminin 20 katı, kilit süresi 500 ms (15 hamleye kadar sıfırlanır). Kullanıcı değiştiremez; değerler `public/js/game.js` içinde `TIMING` sabitindedir.

## Atmosfer sistemi (video + müzik + oyun)
Tek bir ses/görüntü analizi hattı kullanılır; ikinci bir AudioContext veya örnekleyici yoktur.
- **Ses** (`js/game.js` → `analyse`): her medya öğesi için tek `AnalyserNode` (`wire()` ile bağlanır). Bas (30–200 Hz), mid (200–1600 Hz), tiz (1,6–6 kHz) seviyeleri her bant kendi tepesine göre normalize edilir (`EN.b/m/t/a`). Bas vuruşu, mid vuruşu ve tiz vuruşu ayrı tetiklenir; BPM ve tür tahmini mevcut sistemden gelir.
- **Video** (`js/app.js` → `VA`): mevcut 8 Hz / 32×18 örnekleyici artık baskın 3 renk kümesi ve 4 kenar rengini (sol, sağ, üst, alt) de çıkarır.
- **Atmosfer katmanı** (`js/app.js` → `Atmo`): düşük çözünürlüklü tek canvas; medya penceresinden dışarı sönümlenen ışık, bas ile yayılan ve mid ile kıvrılan dalgalar, mid ışık lekeleri, tiz kıvılcımları. Kaynak (video/radyo/harici ses) yoksa hiç çizilmez. Ayarlar → «Atmosfer» anahtarı ve şiddet çubuğu.
- **Blok renkleri** (`retint`): video paleti rengin temelini (ton), müzik türü karakterini (doygunluk, açıklık, kontrast, parlama, tepki) belirler. Tür; radyo kategorisinden, yoksa ses analizinden gelir. Parçalar ayırt edilebilir kalsın diye komşu parçalar farklı açıklıktadır.
- Tüm efektler yalnızca görsel katmandadır; parça konumu, çarpışma ve zamanlama koduna dokunulmaz. `prefers-reduced-motion` açıksa sarsıntı ve dalga üretimi kapanır.

## Efekt ayarları ve performans
- **Ayarlar → ✨ Görsel efektler**: profil (Performans / Dengeli / Kalite / Özel) ve beş basit ayar (Genel yoğunluk, Bass tepkisi, Ekran titreşimi, Video renk efektleri, Parçacık). «↓ Gelişmiş Efekt Ayarları» açılır bölümü başlangıçta kapalıdır.
- **Tek kaynak** (`js/fxset.js`): ayarların gerçek değeri gelişmiş sayısal parametrelerdir. Basit seviyeler ve profiller bu parametreleri yazar; hangi seviyenin/profilin seçili görüneceği parametrelerden türetilir. Gelişmiş bir değer elle değişince ilgili basit ayar ve profil **Özel** olur. Çelişen ikinci bir ayar sistemi yoktur.
- **Çalışma değerleri**: `fxApply()` parametreleri `Q` nesnesine (ve eski `FX.bass/shake/glow/atmo` bayraklarına) derler; sıcak yollar yalnızca `Q`'yu okur.
- **Kayıt**: parametreler `prof.th` içinde saklanır → misafir: localStorage, hesap: mevcut `profiles.theme` (jsonb). **Veritabanı değişikliği yok.** Eski sürüm ayarları ilk açılışta otomatik taşınır. Dokunmatik cihazlarda ilk varsayılan «Performans», masaüstünde «Dengeli».
- **Otomatik kalite** (Gelişmiş → Performans): kare süresi uzun süre yüksek kalırsa efektleri geçici olarak hafifletir, düzelince geri yükseltir; kayıtlı ayarlar değişmez.
- Optimizasyonlar: hücre sprite önbelleği ve yığın önbelleği (hücre başına `shadowBlur` yok), parçacıklarda `shadowBlur` yerine önbellekli halo, sarsıntı/ölçek CSS dönüşümüyle, bas parlaması nicemlenmiş, kök CSS değişkeni yazımı yok, atmosfer ışığı bir kez çizilen maske + önbellekli boyama, analiz ve video örnekleme hızı ayarlı, oyun görünmüyorken/efekt kapalıyken analiz-çizim-örnekleme durur.
