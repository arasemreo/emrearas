let activeStudioTab = 'guestbook';

export function renderStudioAdmin(el, ctx) {
  const { state } = ctx;
  const pendingGb = (state.data.guestbook || []).filter((g) => g.status === 'pending').length;

  el.innerHTML = `
    <div class="section-toolbar" style="margin-bottom:18px;">
      <div class="theme-toggle-group" id="studio-subtabs" style="flex-wrap:wrap;">
        <button type="button" class="theme-option ${activeStudioTab === 'guestbook' ? 'active' : ''}" data-stab="guestbook">Ziyaretçi Defteri${pendingGb ? ` (${pendingGb})` : ''}</button>
        <button type="button" class="theme-option ${activeStudioTab === 'now' ? 'active' : ''}" data-stab="now">Şu An (Now)</button>
        <button type="button" class="theme-option ${activeStudioTab === 'milestones' ? 'active' : ''}" data-stab="milestones">Kilometre Taşları</button>
        <button type="button" class="theme-option ${activeStudioTab === 'beforeAfter' ? 'active' : ''}" data-stab="beforeAfter">Önce / Sonra</button>
        <button type="button" class="theme-option ${activeStudioTab === 'assistant' ? 'active' : ''}" data-stab="assistant">Asistan &amp; Açılış</button>
      </div>
    </div>
    <div id="studio-tab-body"></div>
  `;

  el.querySelectorAll('#studio-subtabs .theme-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStudioTab = btn.dataset.stab;
      renderStudioAdmin(el, ctx);
    });
  });

  const body = document.getElementById('studio-tab-body');
  if (activeStudioTab === 'guestbook') renderGuestbookTab(body, el, ctx);
  else if (activeStudioTab === 'now') renderNowTab(body, el, ctx);
  else if (activeStudioTab === 'milestones') renderMilestonesTab(body, el, ctx);
  else if (activeStudioTab === 'beforeAfter') renderBeforeAfterTab(body, el, ctx);
  else renderAssistantTab(body, el, ctx);
}

function renderGuestbookTab(body, rootEl, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, formatDate, updateUnreadBadge } = ctx;
  const list = state.data.guestbook || [];
  const STATUS_TR = { pending: 'Onay Bekliyor', approved: 'Yayında', rejected: 'Gizli' };

  body.innerHTML = `
    <div class="panel-card">
      <div class="panel-card-header">
        <h3>Ziyaretçi Defteri Moderasyonu</h3>
        <span style="font-size:0.84rem;color:var(--text-secondary);">Toplam ${list.length} not</span>
      </div>
      <div class="item-list">
        ${list.length ? list.map((g) => `
          <div class="list-row" style="align-items:flex-start;">
            <div class="list-row-main">
              <div class="list-row-title">
                ${escapeHtml(g.name)} ${g.role ? `<span style="color:var(--text-muted);font-weight:400;">· ${escapeHtml(g.role)}</span>` : ''}
                <span class="status-badge ${g.status === 'approved' ? 'active' : (g.status === 'pending' ? 'new' : 'draft')}" style="margin-left:8px;">
                  ${escapeHtml(STATUS_TR[g.status] || g.status)}
                </span>
              </div>
              <div style="font-size:0.9rem;color:var(--text-secondary);margin:6px 0;">“${escapeHtml(g.message)}”</div>
              <div class="list-row-sub">${escapeHtml(formatDate(g.createdAt))}</div>
            </div>
            <div class="list-row-actions" style="flex-wrap:wrap;">
              ${g.status !== 'approved' ? `<button type="button" class="btn btn-primary btn-sm" data-gb-act="approved:${escapeHtml(g.id)}">Onayla</button>` : ''}
              ${g.status === 'approved' ? `<button type="button" class="btn btn-secondary btn-sm" data-gb-act="pending:${escapeHtml(g.id)}">Gizle</button>` : ''}
              <button type="button" class="icon-btn danger" data-gb-del="${escapeHtml(g.id)}" title="Sil">✕</button>
            </div>
          </div>
        `).join('') : '<div style="padding:24px;text-align:center;color:var(--text-muted);">Henüz ziyaretçi notu yok. Onaylanan notlar sitede görünür.</div>'}
      </div>
    </div>
  `;

  body.querySelectorAll('[data-gb-act]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [status, id] = btn.dataset.gbAct.split(':');
      try {
        const upd = await api(`/api/admin/guestbook/${encodeURIComponent(id)}`, { method: 'PUT', body: { status } });
        const item = state.data.guestbook.find((x) => x.id === id);
        if (item) Object.assign(item, upd);
        updateUnreadBadge();
        toast(status === 'approved' ? 'Not onaylandı ve yayınlandı.' : 'Not gizlendi.');
        renderStudioAdmin(rootEl, ctx);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  body.querySelectorAll('[data-gb-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await askConfirm('Notu Sil', 'Bu ziyaretçi notunu kalıcı olarak silmek istiyor musunuz?', 'Sil');
      if (!ok) return;
      try {
        const id = btn.dataset.gbDel;
        await api(`/api/admin/guestbook/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.data.guestbook = state.data.guestbook.filter((x) => x.id !== id);
        updateUnreadBadge();
        toast('Not silindi.');
        renderStudioAdmin(rootEl, ctx);
      } catch (err) { toast(err.message, 'error'); }
    });
  });
}

function renderNowTab(body, rootEl, ctx) {
  const { state, api, toast, escapeHtml, tempId } = ctx;
  const now = state.data.settings.now || { focus: '', focusEn: '', updatedAt: '', items: [] };
  let draftItems = (now.items || []).map((x) => ({ ...x }));

  body.innerHTML = `
    <form id="now-form" class="panel-card">
      <div class="panel-card-header">
        <h3>Şu An Ne Üzerinde Çalışıyorum?</h3>
        <button type="button" class="btn btn-secondary btn-sm" id="add-now-btn">+ Öğe Ekle</button>
      </div>
      <div class="form-row">
        <div class="field"><label for="now-focus">Güncel Odak (TR)</label><input id="now-focus" value="${escapeHtml(now.focus || '')}"></div>
        <div class="field"><label for="now-focus-en">Güncel Odak (EN)</label><input id="now-focus-en" value="${escapeHtml(now.focusEn || '')}"></div>
      </div>
      <div id="now-items-editor" class="repeater-list" style="margin-bottom:16px;"></div>
      <button type="submit" class="btn btn-primary">Kaydet</button>
    </form>
  `;

  function drawItems() {
    const holder = document.getElementById('now-items-editor');
    holder.innerHTML = draftItems.map((it, idx) => `
      <div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px;">
        <div class="form-row-3" style="margin:0;">
          <input class="input" data-nw="${idx}:title" value="${escapeHtml(it.title || '')}" placeholder="Başlık">
          <input class="input" data-nw="${idx}:status" value="${escapeHtml(it.status || 'Aktif')}" placeholder="Aktif / Sırada / Tamam">
          <div style="display:flex;gap:8px;align-items:center;">
            <input class="input" type="number" min="0" max="100" data-nw="${idx}:progress" value="${Number(it.progress) || 0}" style="width:90px;">
            <span style="font-size:0.84rem;color:var(--text-muted);">%</span>
            <button type="button" class="icon-btn danger" data-nw-del="${idx}" style="margin-left:auto;">✕</button>
          </div>
        </div>
        <input class="input" data-nw="${idx}:note" value="${escapeHtml(it.note || '')}" placeholder="Kısa açıklama">
      </div>
    `).join('');
    holder.querySelectorAll('[data-nw]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const [i, f] = inp.dataset.nw.split(':');
        draftItems[Number(i)][f] = f === 'progress' ? Number(inp.value) : inp.value;
      });
    });
    holder.querySelectorAll('[data-nw-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftItems.splice(Number(btn.dataset.nwDel), 1);
        drawItems();
      });
    });
  }
  drawItems();
  document.getElementById('add-now-btn').addEventListener('click', () => {
    draftItems.push({ id: tempId('now'), title: '', status: 'Aktif', progress: 50, note: '' });
    drawItems();
  });
  document.getElementById('now-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      now: {
        focus: document.getElementById('now-focus').value.trim(),
        focusEn: document.getElementById('now-focus-en').value.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
        items: draftItems.filter((x) => x.title.trim())
      }
    };
    try {
      state.data.settings = await api('/api/admin/settings', { method: 'PUT', body: payload });
      toast('Canlı stüdyo paneli kaydedildi.');
      renderStudioAdmin(rootEl, ctx);
    } catch (err) { toast(err.message, 'error'); }
  });
}

function renderMilestonesTab(body, rootEl, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, openEditorModal, closeEditorModal } = ctx;
  const list = state.data.milestones || [];

  body.innerHTML = `
    <div class="panel-card">
      <div class="panel-card-header">
        <h3>Kilometre Taşları</h3>
        <button type="button" class="btn btn-primary btn-sm" id="add-ms-btn">+ Yeni Adım</button>
      </div>
      <div class="item-list">
        ${list.length ? list.map((m) => `
          <div class="list-row">
            <div class="list-row-main">
              <div class="list-row-title">${escapeHtml(m.title)} <span style="color:var(--accent);font-size:0.8rem;margin-left:8px;">${escapeHtml(m.date)}</span></div>
              <div class="list-row-sub">${escapeHtml(m.tag || '')} · ${escapeHtml((m.description || '').slice(0, 90))}</div>
            </div>
            <div class="list-row-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-ms-edit="${escapeHtml(m.id)}">Düzenle</button>
              <button type="button" class="icon-btn danger" data-ms-del="${escapeHtml(m.id)}">✕</button>
            </div>
          </div>
        `).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Kayıt yok.</div>'}
      </div>
    </div>
  `;

  const openModal = (ms) => {
    const item = ms || { date: String(new Date().getFullYear()), tag: '', title: '', description: '' };
    openEditorModal(ms ? 'Kilometre Taşını Düzenle' : 'Yeni Kilometre Taşı', `
      <div class="form-row">
        <div class="field"><label for="ms-f-date">Tarih / Dönem</label><input id="ms-f-date" value="${escapeHtml(item.date)}"></div>
        <div class="field"><label for="ms-f-tag">Etiket</label><input id="ms-f-tag" value="${escapeHtml(item.tag)}" placeholder="Örn: Canlı Yayın"></div>
      </div>
      <div class="field"><label for="ms-f-title">Başlık *</label><input id="ms-f-title" required value="${escapeHtml(item.title)}"></div>
      <div class="field"><label for="ms-f-desc">Açıklama</label><textarea id="ms-f-desc" style="min-height:90px;">${escapeHtml(item.description)}</textarea></div>
    `, async () => {
      const payload = {
        date: document.getElementById('ms-f-date').value.trim(),
        tag: document.getElementById('ms-f-tag').value.trim(),
        title: document.getElementById('ms-f-title').value.trim(),
        description: document.getElementById('ms-f-desc').value.trim()
      };
      if (ms) {
        const upd = await api(`/api/admin/milestones/${encodeURIComponent(ms.id)}`, { method: 'PUT', body: payload });
        Object.assign(ms, upd);
      } else {
        const created = await api('/api/admin/milestones', { method: 'POST', body: payload });
        state.data.milestones.push(created);
      }
      closeEditorModal();
      toast('Kaydedildi.');
      renderStudioAdmin(rootEl, ctx);
    });
  };

  document.getElementById('add-ms-btn').addEventListener('click', () => openModal(null));
  body.querySelectorAll('[data-ms-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = list.find((x) => x.id === btn.dataset.msEdit);
      if (m) openModal(m);
    });
  });
  body.querySelectorAll('[data-ms-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await askConfirm('Sil', 'Bu kilometre taşını silmek istiyor musunuz?', 'Sil');
      if (!ok) return;
      const id = btn.dataset.msDel;
      await api(`/api/admin/milestones/${encodeURIComponent(id)}`, { method: 'DELETE' });
      state.data.milestones = state.data.milestones.filter((x) => x.id !== id);
      toast('Silindi.');
      renderStudioAdmin(rootEl, ctx);
    });
  });
}

function renderBeforeAfterTab(body, rootEl, ctx) {
  const { state, api, toast, escapeHtml, uploadImageFile } = ctx;
  const ba = state.data.settings.beforeAfter || {};

  body.innerHTML = `
    <form id="ba-form" class="panel-card">
      <div class="panel-card-header"><h3>Önce / Sonra Karşılaştırma Kaydırıcısı</h3></div>
      <div class="form-row">
        <div class="field"><label>Önce Başlığı</label><input id="ba-b-lbl" value="${escapeHtml(ba.beforeLabel || '')}"></div>
        <div class="field"><label>Sonra Başlığı</label><input id="ba-a-lbl" value="${escapeHtml(ba.afterLabel || '')}"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Önce Açıklaması</label><textarea id="ba-b-sum" style="min-height:70px;">${escapeHtml(ba.beforeSummary || '')}</textarea></div>
        <div class="field"><label>Sonra Açıklaması</label><textarea id="ba-a-sum" style="min-height:70px;">${escapeHtml(ba.afterSummary || '')}</textarea></div>
      </div>
      <div class="form-row">
        <div class="field">
          <label>Önce Görseli (isteğe bağlı)</label>
          <input id="ba-b-img" value="${escapeHtml(ba.beforeImage || '')}" placeholder="Boş bırakılırsa otomatik grafik gösterilir" style="margin-bottom:6px;">
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Görsel Yükle<input type="file" id="ba-b-file" accept="image/*" hidden></label>
        </div>
        <div class="field">
          <label>Sonra Görseli (isteğe bağlı)</label>
          <input id="ba-a-img" value="${escapeHtml(ba.afterImage || '')}" placeholder="Boş bırakılırsa otomatik grafik gösterilir" style="margin-bottom:6px;">
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Görsel Yükle<input type="file" id="ba-a-file" accept="image/*" hidden></label>
        </div>
      </div>
      <button type="submit" class="btn btn-primary">Kaydet</button>
    </form>
  `;

  document.getElementById('ba-b-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { document.getElementById('ba-b-img').value = await uploadImageFile(f); toast('Önce görseli yüklendi.'); }
    catch (err) { toast(err.message, 'error'); }
  });
  document.getElementById('ba-a-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { document.getElementById('ba-a-img').value = await uploadImageFile(f); toast('Sonra görseli yüklendi.'); }
    catch (err) { toast(err.message, 'error'); }
  });
  document.getElementById('ba-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      beforeAfter: {
        ...ba,
        beforeLabel: document.getElementById('ba-b-lbl').value.trim(),
        afterLabel: document.getElementById('ba-a-lbl').value.trim(),
        beforeSummary: document.getElementById('ba-b-sum').value.trim(),
        afterSummary: document.getElementById('ba-a-sum').value.trim(),
        beforeImage: document.getElementById('ba-b-img').value.trim(),
        afterImage: document.getElementById('ba-a-img').value.trim()
      }
    };
    try {
      state.data.settings = await api('/api/admin/settings', { method: 'PUT', body: payload });
      toast('Önce / Sonra bölümü kaydedildi.');
      renderStudioAdmin(rootEl, ctx);
    } catch (err) { toast(err.message, 'error'); }
  });
}

function renderAssistantTab(body, rootEl, ctx) {
  const { state, api, toast, escapeHtml, tempId } = ctx;
  const intro = state.data.settings.intro || {};
  const ast = state.data.settings.assistant || {};
  let draftQa = (ast.customQa || []).map((x) => ({ ...x }));

  body.innerHTML = `
    <form id="ast-settings-form" class="panel-card">
      <div class="panel-card-header"><h3>Sinematik Açılış &amp; Emre Asistan</h3></div>
      <label class="checkbox-row" style="margin-bottom:10px;">
        <input type="checkbox" id="in-enabled" ${intro.enabled !== false ? 'checked' : ''}>
        Sinematik Atölye Mührü açılış sahnesini göster (oturumda 1 kez)
      </label>
      <div class="field"><label>Açılış Alt Yazısı</label><input id="in-tagline" value="${escapeHtml(intro.tagline || 'EMRE ARAS · STUDIO')}"></div>
      <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;">
      <label class="checkbox-row" style="margin-bottom:10px;">
        <input type="checkbox" id="ast-enabled" ${ast.enabled !== false ? 'checked' : ''}>
        Sağ altta “Emre Asistan” sohbet balonunu göster
      </label>
      <div class="form-row">
        <div class="field"><label>Asistan Adı</label><input id="ast-name" value="${escapeHtml(ast.name || 'Emre Asistan')}"></div>
        <div class="field"><label>Karşılama Mesajı (TR)</label><input id="ast-greet" value="${escapeHtml(ast.greeting || '')}"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 8px;">
        <strong style="font-size:0.9rem;">Özel Soru-Cevap Kuralları</strong>
        <button type="button" class="btn btn-secondary btn-sm" id="add-qa-btn">+ Kural Ekle</button>
      </div>
      <div id="qa-editor-list" class="repeater-list" style="margin-bottom:16px;"></div>
      <button type="submit" class="btn btn-primary">Kaydet</button>
    </form>
  `;

  function drawQa() {
    const holder = document.getElementById('qa-editor-list');
    holder.innerHTML = draftQa.length
      ? draftQa.map((q, idx) => `
          <div class="list-row">
            <div class="form-row" style="flex:1;margin:0;">
              <input class="input" data-qa="${idx}:question" value="${escapeHtml(q.question)}" placeholder="Anahtar kelime / soru">
              <input class="input" data-qa="${idx}:answer" value="${escapeHtml(q.answer)}" placeholder="Asistanın vereceği yanıt">
            </div>
            <button type="button" class="icon-btn danger" data-qa-del="${idx}">✕</button>
          </div>
        `).join('')
      : '<div style="font-size:0.84rem;color:var(--text-muted);">Asistan zaten projelerini, NOS’u, hizmetleri ve iletişimi canlı okuyor. İstersen ekstra özel yanıt ekleyebilirsin.</div>';
    holder.querySelectorAll('[data-qa]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const [i, f] = inp.dataset.qa.split(':');
        draftQa[Number(i)][f] = inp.value;
      });
    });
    holder.querySelectorAll('[data-qa-del]').forEach((btn) => {
      btn.addEventListener('click', () => { draftQa.splice(Number(btn.dataset.qaDel), 1); drawQa(); });
    });
  }
  drawQa();
  document.getElementById('add-qa-btn').addEventListener('click', () => {
    draftQa.push({ id: tempId('qa'), question: '', answer: '' });
    drawQa();
  });
  document.getElementById('ast-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      intro: {
        enabled: document.getElementById('in-enabled').checked,
        tagline: document.getElementById('in-tagline').value.trim() || 'EMRE ARAS · STUDIO'
      },
      assistant: {
        ...ast,
        enabled: document.getElementById('ast-enabled').checked,
        name: document.getElementById('ast-name').value.trim() || 'Emre Asistan',
        greeting: document.getElementById('ast-greet').value.trim(),
        customQa: draftQa.filter((x) => x.question.trim() && x.answer.trim())
      }
    };
    try {
      state.data.settings = await api('/api/admin/settings', { method: 'PUT', body: payload });
      toast('Asistan ve açılış ayarları kaydedildi.');
      renderStudioAdmin(rootEl, ctx);
    } catch (err) { toast(err.message, 'error'); }
  });
}
