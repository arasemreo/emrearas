export function getNotifyConfig(settings) {
  const n = settings?.notifications && typeof settings.notifications === 'object'
    ? settings.notifications
    : {};
  const telegramBotToken = String(process.env.TELEGRAM_BOT_TOKEN || n.telegramBotToken || '').trim();
  const telegramChatId = String(process.env.TELEGRAM_CHAT_ID || n.telegramChatId || '').trim();
  const webhookUrl = String(process.env.NOTIFY_WEBHOOK_URL || n.webhookUrl || '').trim();
  const enabled = n.enabled !== false;
  const onContact = n.onContact !== false;
  const onBooking = n.onBooking !== false;
  const hasTelegram = Boolean(telegramBotToken && telegramChatId);
  const hasWebhook = isSafeHttpUrl(webhookUrl);
  return {
    enabled,
    telegramBotToken,
    telegramChatId,
    webhookUrl,
    onContact,
    onBooking,
    hasTelegram,
    hasWebhook,
    configured: hasTelegram || hasWebhook
  };
}

function isSafeHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function sendNotification(settings, {
  title,
  body,
  eventType = 'info',
  force = false
} = {}) {
  const cfg = getNotifyConfig(settings);
  if (!force && !cfg.enabled) {
    return { ok: false, sent: false, channels: [], errors: ['Bildirimler devre dışı.'] };
  }
  if (!cfg.configured) {
    return { ok: false, sent: false, channels: [], errors: ['Telegram veya Webhook bilgisi tanımlı değil.'] };
  }

  const text = `${title || 'Bildirim'}\n\n${body || ''}`.trim();
  const channels = [];
  const errors = [];

  if (cfg.hasTelegram) {
    try {
      const endpoint = `https://api.telegram.org/bot${encodeURIComponent(cfg.telegramBotToken)}/sendMessage`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.telegramChatId,
          text,
          disable_web_page_preview: true
        }),
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        errors.push(`Telegram HTTP ${res.status}: ${errText.slice(0, 120)}`);
      } else {
        channels.push('telegram');
      }
    } catch (err) {
      errors.push(`Telegram hatası: ${err?.message || 'bağlantı kurulamadı'}`);
    }
  }

  if (cfg.hasWebhook) {
    try {
      const res = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          title: title || 'Bildirim',
          body: body || '',
          text,
          timestamp: new Date().toISOString()
        }),
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) {
        errors.push(`Webhook HTTP ${res.status}`);
      } else {
        channels.push('webhook');
      }
    } catch (err) {
      errors.push(`Webhook hatası: ${err?.message || 'bağlantı kurulamadı'}`);
    }
  }

  return {
    ok: channels.length > 0,
    sent: channels.length > 0,
    channels,
    errors
  };
}
