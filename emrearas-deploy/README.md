# Emre Aras — Portföy & Yönetim Portalı v2.0

Sıfır dış bağımlılıkla çalışan (yalnızca Node.js yerleşik modülleri) kişisel portföy sitesi, blog, randevu takvimi, çift dil (TR/EN), CV oluşturucu, analitik paneli ve tam yetkili içerik yönetim portalı.

## Hızlı Başlangıç

```powershell
cd C:\Users\karta\.gemini\antigravity\scratch\portfoy-portal
npm start
```

- **Yayınlanan Site:** http://localhost:3000
- **Yönetim Portalı:** http://localhost:3000/portal
- **Yazdırılabilir / PDF CV:** http://localhost:3000/cv
- **Sağlık Kontrolü:** http://localhost:3000/api/health

## Varsayılan Giriş

- **Kullanıcı adı:** `admin`
- **Şifre:** `admin123`

*(İlk kurulumda `ADMIN_USERNAME` ve `ADMIN_PASSWORD` ortam değişkenleri verilebilir.)*

## Portal Modülleri

- **Genel Bakış & Analitik:** Günlük ziyaret grafiği (7/14/30 gün), en çok tıklanan projeler ve okunan yazılar, cihaz dağılımı, dönüşüm oranı ve aktivite günlüğü.
- **Site Kimliği & Gelişmiş Tasarım:** Koyu/Açık tema, 6 hazır vurgu rengi + **Özel HEX renk seçici**, 4 yazı tipi çifti, köşe yuvarlaklığı, kart stili (Dolgulu/Cam/Çerçeveli), arka plan deseni (Glow/Grid/Dots/Minimal).
- **Sayfa Bölümleri (Sürükle-Bırak):** Yerleşik ve özel bölümleri sürükle-bırak veya ↑/↓ ile sıralama, gizle/göster ve yeni özel bölüm (Metin+Görsel, Kart Izgarası, SSS, CTA) ekleme.
- **Blog Yazıları:** Markdown destekli makale editörü, TR/EN içerik, kapak görseli yükleme, kategori filtreleme, okuma süresi ve `/yazi/<slug>` paylaşım bağlantısı.
- **Online Randevu Takvimi:** Çalışma günleri, saat dilimleri, görüşme türleri ayarlama; gelen randevu taleplerini onaylama, tamamlama, iptal etme ve not ekleme.
- **CV / Özgeçmiş:** Otomatik A4 yazdırılabilir/PDF CV (`/cv`) veya kendi PDF dosyanızı yükleme; eğitim, dil ve sertifika yönetimi.
- **Dil & Çeviri (TR/EN):** Tek tıkla dil değiştirici ve İngilizce içerik editörü.
- **Menü & Bağlantılar, Projeler, Hizmetler, Yetenek & Deneyim, Referanslar, Medya Kütüphanesi, Gelen Mesajlar, Yedekleme & Güvenlik.**

## Canlıya Alma

Tüm yayınlama seçenekleri (Cloudflare Tunnel, Render, Railway, Docker VPS) için [DEPLOY.md](DEPLOY.md) dosyasına bakın.

## Testler

```powershell
npm test
```
