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
