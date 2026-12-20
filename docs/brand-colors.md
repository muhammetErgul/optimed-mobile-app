# Marka renkleri – optimed.com.tr (Canlı DOM + CSS Doğrulaması)

Kaynak: `https://optimed.com.tr/` canlı DOM (`getComputedStyle`, masaüstü ve 390px mobil görünüm) + `style.css` (`:root` ve bileşen seçicileri).

| Değer | Token | Kaynak Seçici / Değişken | Doğrulanan Kullanım |
| --- | --- | --- | --- |
| `#00158A` | `primary`, `headerBackground`, `textBrand` | `--anarenk`, `header section`, `#hastaneler .baslik`, `.btn-ana` | Üst bar (header) zemini, bölüm/kart ana başlıkları, ana butonlar |
| `#FE5100` | `accent` | `--turuncu`, `.btn-turuncu`, logo vurgu öğeleri | `OPTİMED` logosundaki `İ` noktası ve sağ turuncu blok, vurgu ikon/butonları |
| `#EBF0F4` | `background` | `#hastaneler { background: #EBF0F4 }` | Beyaz kartların üzerinde durduğu açık klinik bölüm/sayfa zemini |
| `#FFFFFF` | `surface`, `textOnPrimary` | `body`, `#acilanmenu .alan .wid1`, `.hastaneitem` | Yükseltilmiş kart yüzeyleri, girdi alanları ve lacivert üzerindeki metinler |
| `#E8EAF5` | `primaryLight`, `skeleton` | `#acilanmenu .alan .wid1 a` (`border-right`) | İnce ayırıcılar ve açık lacivert ikon/rozet zemini |
| `#DEE1EB` | `border` | `#footer .alt { border-top: 1px solid #DEE1EB }` | Kart ve bölüm kenarlıkları |
| `#1F1F1F` | `textPrimary` | `--siyah` (`body` üzerinde `#212529`) | Ana gövde metni |
| `#61667F` | `textSecondary` | `.aciklama li`, `#footer .alt .copy` | İkincil/açıklama metinleri ("Anında randevu al", "Laboratuvar sonuçları") |
| `#EA0005` | `error` | `--kirmizi` | Hata/uyarı rengi |

## Doğrulanan Diğer Görsel Kurallar & Canlı Varlıklar (`optimed.com.tr`)
- **Logo (koyu zemin):** `https://optimed.com.tr/app/Images/logolight-1765893911-1_1769434096.png` (`1280×237` şeffaf PNG) — `#00158A` üst bar üzerinde beyaz `OPTİMED` harfleri + `#FE5100` turuncu vurgu.
- **Logo (açık zemin SVG):** `https://optimed.com.tr/app/Images/logodark_1750592843.svg` (`209×34`).
- **Marka Sloganı:** `Sağlığınız Güvende`
- **Ortak Çağrı Merkezi:** `+90 (282) 726 05 55` · E-posta: `info@optimed.com.tr`
- **Resmi Google Maps Bağlantıları:**
  - Çerkezköy (17.000 m², 179 yatak): `https://maps.app.goo.gl/UwG5L7KZEftKMBRq7`
  - Çorlu (8.000 m², 75 yatak, TÜSKA Altın Akreditasyon · AACI): `https://maps.app.goo.gl/fXtEygJgNgVvmcA89`
  - Kapaklı (9.000 m², 75 yatak): `https://maps.app.goo.gl/oG8iwWGaPue3XFnQ9`
- **Sosyal Medya Kanalları:**
  - Instagram: `https://www.instagram.com/optimedsaglik/`
  - Facebook: `https://www.facebook.com/optimed`
  - YouTube: `https://www.youtube.com/user/OptimedSH`
  - LinkedIn: `https://tr.linkedin.com/company/optimed-saglik-hizmetleri`
  - X: `https://x.com/optimedsh`
- **Köşe yarıçapları:** Kartlar `16px` (`.wid1`) ve `20px` (`.item`), butonlar `30px` (`.btn`).
- **Yazı tipi:** `Poppins, sans-serif` (doğrulandı; paket onayı alınana kadar sistem fontu kullanılıyor).
- **Koyu tema:** Sitede koyu tema bulunmadığından `darkColors` değerleri `TODO: verify` olarak korunmuştur.
