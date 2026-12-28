export function renderIntegrationsAdmin(el, ctx) {
  const { state, api, toast, escapeHtml } = ctx;
  const s = state.data.settings || {};
  const wa = s.whatsapp || {};
  const nt = s.notifications || {};
  const calc = s.calculator || {};
  const ann = s.announcement || {};
  const maint = s.maintenance || {};
  const appUrl = `${window.location.origin}/app`;

  el.innerHTML = `
    <div class="settings-grid">
      <!-- iPhone 11 Companion App Card -->
      <div class="panel-card settings-span-2" style="border-color:rgba(99,102,241,0.35);background:linear-gradient(135deg, rgba(99,102,241,0.08), rgba(16,185,129,0.04));">
        <div class="panel-card-header">
          <div>
            <h3>iPhone 11 Mobil Yönetim Uygulaması</h3>
            <p style="font-size:0.86rem;color:var(--text-secondary);margin-top:4px;">
              App Store veya Mac gerekmeden iPhone’unuzda tam ekran, simgeli ve gerçek zamanlı kontrol uygulaması.
            </p>
          </div>
          <a href="/app" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Uygulamayı Aç (/app)</a>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:14px;margin-bottom:14px;">
          <div style="padding:14px;border-radius:12px;background:var(--bg-hover);border:1px solid var(--border);">
            <strong style="font-size:0.88rem;display:block;margin-bottom:4px;">1. Safari ile Açın</strong>
            <span style="font-size:0.82rem;color:var(--text-secondary);">iPhone 11’inizde Safari tarayıcısından aşağıdaki adrese gidin.</span>
          </div>
          <div style="padding:14px;border-radius:12px;background:var(--bg-hover);border:1px solid var(--border);">
            <strong style="font-size:0.88rem;display:block;margin-bottom:4px;">2. Paylaş Butonu</strong>
            <span style="font-size:0.82rem;color:var(--text-secondary);">Alt ortadaki <strong>Paylaş (kare + ok)</strong> simgesine dokunun.</span>
          </div>
          <div style="padding:14px;border-radius:12px;background:var(--bg-hover);border:1px solid var(--border);">
            <strong style="font-size:0.88rem;display:block;margin-bottom:4px;">3. Ana Ekrana Ekle</strong>
            <span style="font-size:0.82rem;color:var(--text-secondary);"><strong>Ana Ekrana Ekle</strong> seçeneğine basın; EA logolu iOS uygulaması hazır!</span>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <input class="input" id="iphone-app-url" readonly value="${escapeHtml(appUrl)}" style="flex:1;min-width:220px;">
          <button type="button" class="btn btn-secondary btn-sm" id="copy-app-url-btn">Adresi Kopyala</button>
        </div>
      </div>
    </div>

    <form id="integrations-form" style="margin-top:20px;">
      <div class="settings-grid">
        <!-- Telegram & Webhook Notifications -->
        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <div>
              <h3>Anlık Bildirimler (Telegram Bot &amp; Webhook)</h3>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin-top:3px;">
                Yeni mesaj veya randevu geldiğinde iPhone’unuza anında bildirim gönderir.
              </p>
            </div>
            <span class="status-badge ${state.data.notifyConfigured ? 'active' : 'draft'}">
              ${state.data.notifyConfigured ? 'Bağlı' : 'Ayarlanmadı'}
            </span>
          </div>

          <label class="checkbox-row" style="margin-bottom:14px;">
            <input type="checkbox" id="int-nt-enabled" ${nt.enabled !== false ? 'checked' : ''}>
            Anlık bildirim gönderimini aktif et
          </label>

          <div class="form-row">
            <div class="field">
              <label for="int-tg-token">Telegram Bot Token</label>
              <div style="display:flex;gap:8px;">
                <input id="int-tg-token" type="password" value="${escapeHtml(nt.telegramBotToken || '')}" placeholder="123456789:ABCdef...">
                <button type="button" class="btn btn-secondary btn-sm" id="toggle-tg-token">Göster</button>
              </div>
            </div>
            <div class="field">
              <label for="int-tg-chat">Telegram Chat ID</label>
              <input id="int-tg-chat" value="${escapeHtml(nt.telegramChatId || '')}" placeholder="Örn: 987654321">
            </div>
          </div>

          <div class="field">
            <label for="int-webhook">Webhook URL (İsteğe Bağlı — Discord / Make / Zapier)</label>
            <input id="int-webhook" value="${escapeHtml(nt.webhookUrl || '')}" placeholder="https://...">
          </div>

          <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:14px;">
            <label class="checkbox-row">
              <input type="checkbox" id="int-nt-contact" ${nt.onContact !== false ? 'checked' : ''}>
              Yeni iletişim mesajında bildir
            </label>
            <label class="checkbox-row">
              <input type="checkbox" id="int-nt-booking" ${nt.onBooking !== false ? 'checked' : ''}>
              Yeni randevu talebinde bildir
            </label>
          </div>

          <div style="padding:12px 14px;border-radius:10px;background:var(--bg-hover);font-size:0.82rem;color:var(--text-secondary);margin-bottom:14px;line-height:1.55;">
            <strong>Telegram Kurulumu (2 dk):</strong>
            1) Telegram’da <code>@BotFather</code> → <code>/newbot</code> yazıp token alın.
            2) Oluşturduğunuz bota <code>/start</code> gönderin.
            3) <code>@userinfobot</code> üzerinden kendi Chat ID numaranızı öğrenip yukarı yapıştırın.
          </div>

          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="test-notify-btn">Test Bildirimi Gönder</button>
            <span id="test-notify-result" style="font-size:0.83rem;color:var(--text-muted);"></span>
          </div>
        </div>

        <!-- WhatsApp & Calculator -->
        <div class="panel-card">
          <div class="panel-card-header"><h3>WhatsApp Hızlı İletişim</h3></div>
          <label class="checkbox-row" style="margin-bottom:14px;">
            <input type="checkbox" id="int-wa-enabled" ${wa.enabled !== false ? 'checked' : ''}>
            Sitenin sol altında WhatsApp butonunu göster
          </label>
          <div class="field">
            <label for="int-wa-phone">WhatsApp Numarası (Ülke kodu ile, boşluksuz)</label>
            <input id="int-wa-phone" value="${escapeHtml(wa.phone || '')}" placeholder="Örn: 905551234567">
          </div>
          <div class="field">
            <label for="int-wa-label">Buton Etiketi</label>
            <input id="int-wa-label" value="${escapeHtml(wa.label || 'WhatsApp')}">
          </div>
          <div class="field">
            <label for="int-wa-msg">Hazır Karşılama Mesajı</label>
            <textarea id="int-wa-msg" style="min-height:70px;">${escapeHtml(wa.message || '')}</textarea>
          </div>
          <p style="font-size:0.8rem;color:var(--text-muted);">Numara boşsa buton sitede gizli kalır (sahte numara gösterilmez).</p>
        </div>

        <div class="panel-card">
          <div class="panel-card-header"><h3>Duyuru Bandı &amp; Acil Bakım Modu</h3></div>
          <label class="checkbox-row" style="margin-bottom:12px;">
            <input type="checkbox" id="int-calc-enabled" ${calc.enabled !== false ? 'checked' : ''}>
            İletişim bölümünde Proje Kapsam Hesaplayıcı göster
          </label>
          <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;">
          <label class="checkbox-row" style="margin-bottom:10px;">
            <input type="checkbox" id="int-ann-enabled" ${ann.enabled ? 'checked' : ''}>
            Üst Duyuru Bandını Göster
          </label>
          <div class="field">
            <label for="int-ann-text">Duyuru Metni (TR)</label>
            <input id="int-ann-text" value="${escapeHtml(ann.text || '')}" placeholder="Örn: Yeni projeler için takvimim açık!">
          </div>
          <div class="field">
            <label for="int-ann-url">Duyuru Bağlantısı (isteğe bağlı)</label>
            <input id="int-ann-url" value="${escapeHtml(ann.url || '')}" placeholder="#randevu veya https://...">
          </div>
          <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;">
          <label class="checkbox-row" style="margin-bottom:10px;">
            <input type="checkbox" id="int-maint-enabled" ${maint.enabled ? 'checked' : ''}>
            <strong style="color:var(--danger);">Acil Bakım Modunu Aç</strong>
          </label>
          <div class="field">
            <label for="int-maint-title">Bakım Başlığı</label>
            <input id="int-maint-title" value="${escapeHtml(maint.title || 'Kısa Bakım Çalışması')}">
          </div>
          <div class="field">
            <label for="int-maint-msg">Bakım Açıklaması</label>
            <textarea id="int-maint-msg" style="min-height:60px;">${escapeHtml(maint.message || '')}</textarea>
          </div>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="color:var(--text-secondary);font-size:0.88rem;">Tüm bildirim, WhatsApp, duyuru ve bakım ayarları anında geçerli olur.</span>
        <button type="submit" class="btn btn-primary">Ayarları Kaydet</button>
      </div>
    </form>
  `;

  document.getElementById('copy-app-url-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      toast('iPhone uygulama adresi kopyalandı.');
    } catch {
      document.getElementById('iphone-app-url').select();
      toast('Adresi manuel kopyalayabilirsiniz.', 'error');
    }
  });

  document.getElementById('toggle-tg-token').addEventListener('click', (e) => {
    const inp = document.getElementById('int-tg-token');
    const isPwd = inp.type === 'password';
    inp.type = isPwd ? 'text' : 'password';
    e.currentTarget.textContent = isPwd ? 'Gizle' : 'Göster';
  });

  document.getElementById('test-notify-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = document.getElementById('test-notify-result');
    btn.disabled = true;
    out.textContent = 'Gönderiliyor…';
    try {
      const res = await api('/api/admin/notifications/test', {
        method: 'POST',
        body: {
          telegramBotToken: document.getElementById('int-tg-token').value.trim(),
          telegramChatId: document.getElementById('int-tg-chat').value.trim(),
          webhookUrl: document.getElementById('int-webhook').value.trim()
        }
      });
      if (res.sent) {
        out.style.color = 'var(--success, #10b981)';
        out.textContent = `Başarılı (${res.channels.join(', ')})`;
        toast('Test bildirimi gönderildi!');
      } else {
        out.style.color = 'var(--danger, #f43f5e)';
        out.textContent = (res.errors || ['Gönderilemedi.']).join(' · ');
        toast('Bildirim gönderilemedi.', 'error');
      }
    } catch (err) {
      out.style.color = 'var(--danger, #f43f5e)';
      out.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('integrations-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      notifications: {
        enabled: document.getElementById('int-nt-enabled').checked,
        telegramBotToken: document.getElementById('int-tg-token').value.trim(),
        telegramChatId: document.getElementById('int-tg-chat').value.trim(),
        webhookUrl: document.getElementById('int-webhook').value.trim(),
        onContact: document.getElementById('int-nt-contact').checked,
        onBooking: document.getElementById('int-nt-booking').checked
      },
      whatsapp: {
        enabled: document.getElementById('int-wa-enabled').checked,
        phone: document.getElementById('int-wa-phone').value.trim(),
        label: document.getElementById('int-wa-label').value.trim() || 'WhatsApp',
        message: document.getElementById('int-wa-msg').value.trim()
      },
      calculator: {
        enabled: document.getElementById('int-calc-enabled').checked
      },
      announcement: {
        enabled: document.getElementById('int-ann-enabled').checked,
        text: document.getElementById('int-ann-text').value.trim(),
        textEn: state.data.settings.announcement?.textEn || '',
        url: document.getElementById('int-ann-url').value.trim()
      },
      maintenance: {
        enabled: document.getElementById('int-maint-enabled').checked,
        title: document.getElementById('int-maint-title').value.trim() || 'Kısa Bakım Çalışması',
        message: document.getElementById('int-maint-msg').value.trim()
      }
    };
    try {
      const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
      state.data.settings = updated;
      state.data.notifyConfigured = Boolean(
        (updated.notifications?.telegramBotToken && updated.notifications?.telegramChatId) ||
        updated.notifications?.webhookUrl
      );
      toast('Bildirim ve entegrasyon ayarları kaydedildi.');
      renderIntegrationsAdmin(el, ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
