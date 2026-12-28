# Ücretsiz Canlıya Alma Rehberi — `https://emrearas.onrender.com`

Bu rehberle **hiçbir ücret ödemeden** ve bilgisayarınız kapalıyken bile çalışan **`https://emrearas.onrender.com`** adresine birkaç dakika içinde yayın alabilirsiniz.

---

## Seçenek 1: Ücretsiz Render.com (`https://emrearas.onrender.com`) — Önerilen

1. **Hazır Paketi Açın:**
   - [emrearas-deploy.zip](file:///C:/Users/karta/.gemini/antigravity/scratch/emrearas-deploy.zip) dosyasını masaüstünde yeni bir klasöre çıkarın *(içinde yerel şifre/veritabanı yoktur, yayına tamamen hazırdır)*.
2. **GitHub Deposu Oluşturun:**
   - [github.com/new](https://github.com/new) adresinden `emrearas` adında yeni bir depo açın *(Public veya Private olabilir)*.
   - **Add file → Upload files** diyerek çıkardığınız klasörün **içindeki** tüm dosya ve klasörleri (`server.js`, `package.json`, `render.yaml`, `lib`, `public` vb.) sürükleyip bırakın ve **Commit changes** tıklayın.
3. **Render'da Ücretsiz Yayınlayın:**
   - [render.com](https://render.com) → GitHub ile ücretsiz giriş yapın.
   - **New → Blueprint** seçeneğini tıklayıp `emrearas` deponuzu seçin.
   - [render.yaml](file:///C:/Users/karta/.gemini/antigravity/scratch/portfoy-portal/render.yaml) otomatik algılanır (`name: emrearas`, `plan: free`).
   - İstediğinde **`ADMIN_PASSWORD`** alanına güçlü bir şifre yazın (kullanıcı adı: `emre`).
   - **Apply** butonuna basın. 1–2 dakika içinde siteniz **`https://emrearas.onrender.com`** adresinde canlıya çıkar!

> **Kalıcı Ücretsiz Veritabanı (Upstash Redis — 60 saniyelik kurulum):**
> Render'ın ücretsiz planında disk geçicidir; aşağıdaki 3 adımla tüm düzenlemelerinizi, gerçek analitik verilerinizi, mesajları ve yüklenen görselleri/PDF CV'yi **ücretsiz ve %100 kalıcı** hale getirebilirsiniz:
> 1. [console.upstash.com](https://console.upstash.com) adresinde ücretsiz hesap aç → **Create Database** → **Free** plan seç (bölge: Avrupa/Frankfurt).
> 2. Açılan ekrandaki **`UPSTASH_REDIS_REST_URL`** ve **`UPSTASH_REDIS_REST_TOKEN`** değerlerini kopyala.
> 3. Render Dashboard → **`emrearas-6y9q` → Environment** bölümüne bu iki değişkeni ekleyip **Save Changes** de.
>
> Doğrulama: Portal → **Yedekleme & Güvenlik** ekranında yeşil **“Bulut Veritabanı Aktif — Upstash Redis”** rozetini göreceksiniz (`GET /api/health` → `"storage": "upstash"`).

---

## Seçenek 2: Bilgisayarınızdan Anlık HTTPS Paylaşım (Cloudflare Tunnel)

```powershell
cloudflared tunnel --url http://localhost:3000
```

Bilgisayarınız açık olduğu sürece geçici bir `https://....trycloudflare.com` linki üretir *(özel isim seçilemez)*.

---

## Seçenek 3: Railway.app veya Kendi VPS Sunucunuz (Docker)

- **Railway:** GitHub deponuzu **New Project → Deploy from GitHub repo** ile bağlayın (`railway.json` ve `Dockerfile` hazır).
- **Docker VPS:**
  ```bash
  docker build -t emrearas .
  docker run -d --name emrearas --restart unless-stopped -p 3000:3000 \
    -v $(pwd)/prod-data:/data -v $(pwd)/prod-uploads:/uploads \
    -e COOKIE_SECURE=1 -e ADMIN_USERNAME=emre -e ADMIN_PASSWORD="GucluSifreniz123!" emrearas
  ```

## Güvenlik Kontrol Listesi
- [ ] `ADMIN_PASSWORD` değerini güçlü bir şifreyle ayarlayın.
- [ ] `COOKIE_SECURE=1` açık olduğundan emin olun.
- [ ] Yayın sonrası `https://emrearas.onrender.com/api/health` adresinin `{"ok":true}` döndürdüğünü kontrol edin.
