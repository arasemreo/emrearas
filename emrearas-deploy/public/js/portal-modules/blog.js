export function renderBlogAdmin(el, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, safeUrl, openEditorModal, closeEditorModal, uploadImageFile, moveButtonsHtml, bindMoveButtons, bindDragReorder } = ctx;
  const q = (state.postSearch || '').trim().toLowerCase();
  const statusFilter = state.postStatusFilter || 'all';
  const posts = state.data.posts || [];
  const filtered = posts.filter((p) => {
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchText = !q || `${p.title} ${p.category} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q);
    return matchStatus && matchText;
  });
  const canReorder = !q && statusFilter === 'all';

  el.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-filters">
        <input class="input" id="post-search" placeholder="Yazı ara…" value="${escapeHtml(state.postSearch || '')}" style="width:230px;">
        <select class="select" id="post-filter" style="width:155px;">
          <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Tüm durumlar</option>
          <option value="published" ${statusFilter === 'published' ? 'selected' : ''}>Yayında</option>
          <option value="draft" ${statusFilter === 'draft' ? 'selected' : ''}>Taslak</option>
        </select>
      </div>
      <button type="button" class="btn btn-primary" id="new-post-btn">+ Yeni Yazı</button>
    </div>

    <div class="item-list" id="posts-drag-list">
      ${filtered.length ? filtered.map((p, idx) => `
        <div class="list-row ${canReorder ? 'draggable-row' : ''}" ${canReorder ? `draggable="true" data-drag-id="${escapeHtml(p.id)}"` : ''}>
          ${canReorder ? `<span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span><div style="display:flex;gap:4px;">${moveButtonsHtml('posts', idx, filtered.length)}</div>` : ''}
          <img src="${escapeHtml(safeUrl(p.coverImage) || '/assets/project-1.svg')}" alt="" style="width:68px;height:44px;border-radius:8px;object-fit:cover;flex-shrink:0;">
          <div class="list-row-main">
            <div class="list-row-title">
              ${escapeHtml(p.title)}
              <span class="status-badge ${escapeHtml(p.status)}" style="margin-left:8px;">${p.status === 'published' ? 'Yayında' : 'Taslak'}</span>
            </div>
            <div class="list-row-sub">
              ${escapeHtml(p.category || 'Genel')} · ${Number(p.readingTime) || 1} dk · ${Number(p.views) || 0} okuma · <code>/yazi/${escapeHtml(p.slug)}</code>
            </div>
          </div>
          <div class="list-row-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-toggle-post="${escapeHtml(p.id)}">${p.status === 'published' ? 'Taslak' : 'Yayınla'}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-edit-post="${escapeHtml(p.id)}">Düzenle</button>
            <button type="button" class="icon-btn danger" data-del-post="${escapeHtml(p.id)}" title="Sil">✕</button>
          </div>
        </div>
      `).join('') : '<div class="panel-card" style="text-align:center;color:var(--text-muted);">Henüz blog yazısı yok.</div>'}
    </div>
  `;

  if (canReorder) {
    bindMoveButtons(el);
    bindDragReorder(document.getElementById('posts-drag-list'), 'posts');
  }

  document.getElementById('post-search').addEventListener('input', (e) => {
    state.postSearch = e.target.value;
    renderBlogAdmin(el, ctx);
  });
  document.getElementById('post-filter').addEventListener('change', (e) => {
    state.postStatusFilter = e.target.value;
    renderBlogAdmin(el, ctx);
  });

  function openPostModal(post) {
    const p = post || {
      title: '', titleEn: '', slug: '', category: 'Tasarım', tags: [],
      coverImage: '/assets/project-1.svg', excerpt: '', excerptEn: '',
      content: '', contentEn: '', status: 'published', featured: false
    };

    openEditorModal(
      post ? 'Yazıyı Düzenle' : 'Yeni Blog Yazısı',
      `
        <div class="form-row">
          <div class="field"><label>Başlık (TR) *</label><input id="mp-title" required value="${escapeHtml(p.title)}"></div>
          <div class="field"><label>Başlık (EN)</label><input id="mp-title-en" value="${escapeHtml(p.titleEn || '')}"></div>
        </div>
        <div class="form-row-3">
          <div class="field"><label>Kategori</label><input id="mp-cat" value="${escapeHtml(p.category || 'Genel')}"></div>
          <div class="field"><label>URL Slug (otomatik)</label><input id="mp-slug" value="${escapeHtml(p.slug || '')}" placeholder="yazi-adresi"></div>
          <div class="field"><label>Durum</label>
            <select id="mp-status">
              <option value="published" ${p.status === 'published' ? 'selected' : ''}>Yayında</option>
              <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Taslak</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>Kapak Görseli</label>
          <div class="upload-box">
            <img src="${escapeHtml(safeUrl(p.coverImage) || '/assets/project-1.svg')}" class="upload-preview" id="mp-prev" alt="">
            <div style="flex:1;min-width:0;">
              <input id="mp-cover" value="${escapeHtml(p.coverImage || '')}" style="margin-bottom:8px;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Görsel Yükle<input type="file" id="mp-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label>
            </div>
          </div>
        </div>
        <div class="form-row">
          <div class="field"><label>Kısa Özet (TR)</label><textarea id="mp-excerpt" style="min-height:64px;">${escapeHtml(p.excerpt || '')}</textarea></div>
          <div class="field"><label>Kısa Özet (EN)</label><textarea id="mp-excerpt-en" style="min-height:64px;">${escapeHtml(p.excerptEn || '')}</textarea></div>
        </div>
        <div class="field">
          <label>İçerik (TR — Markdown destekler: ## Başlık, **kalın**, *italik*, - madde, > alıntı, \`kod\`)</label>
          <textarea id="mp-content" style="min-height:170px;">${escapeHtml(p.content || '')}</textarea>
        </div>
        <div class="field">
          <label>İçerik (EN — isteğe bağlı)</label>
          <textarea id="mp-content-en" style="min-height:120px;">${escapeHtml(p.contentEn || '')}</textarea>
        </div>
        <div class="form-row">
          <div class="field"><label>Etiketler (virgülle)</label><input id="mp-tags" value="${escapeHtml((p.tags || []).join(', '))}"></div>
          <div class="field" style="justify-content:center;"><label class="checkbox-row"><input type="checkbox" id="mp-featured" ${p.featured ? 'checked' : ''}>Öne çıkan yazı</label></div>
        </div>
      `,
      async () => {
        const payload = {
          title: document.getElementById('mp-title').value.trim(),
          titleEn: document.getElementById('mp-title-en').value.trim(),
          category: document.getElementById('mp-cat').value.trim(),
          slug: document.getElementById('mp-slug').value.trim(),
          status: document.getElementById('mp-status').value,
          coverImage: document.getElementById('mp-cover').value.trim(),
          excerpt: document.getElementById('mp-excerpt').value.trim(),
          excerptEn: document.getElementById('mp-excerpt-en').value.trim(),
          content: document.getElementById('mp-content').value,
          contentEn: document.getElementById('mp-content-en').value,
          tags: document.getElementById('mp-tags').value,
          featured: document.getElementById('mp-featured').checked
        };
        if (post) {
          const updated = await api(`/api/admin/posts/${encodeURIComponent(post.id)}`, { method: 'PUT', body: payload });
          const idx = state.data.posts.findIndex((x) => x.id === post.id);
          if (idx !== -1) state.data.posts[idx] = updated;
          toast('Yazı güncellendi.');
        } else {
          const created = await api('/api/admin/posts', { method: 'POST', body: payload });
          state.data.posts.unshift(created);
          toast('Yeni yazı eklendi.');
        }
        closeEditorModal();
        renderBlogAdmin(el, ctx);
      },
      'Kaydet',
      true
    );

    document.getElementById('mp-cover').addEventListener('input', (e) => {
      const u = safeUrl(e.target.value);
      if (u) document.getElementById('mp-prev').src = u;
    });
    document.getElementById('mp-file').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const url = await uploadImageFile(f);
        document.getElementById('mp-cover').value = url;
        document.getElementById('mp-prev').src = url;
        toast('Kapak yüklendi.');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  document.getElementById('new-post-btn').addEventListener('click', () => openPostModal(null));
  el.querySelectorAll('[data-edit-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.data.posts.find((x) => x.id === btn.dataset.editPost);
      if (p) openPostModal(p);
    });
  });
  el.querySelectorAll('[data-toggle-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.data.posts.find((x) => x.id === btn.dataset.togglePost);
      if (!p) return;
      try {
        const updated = await api(`/api/admin/posts/${encodeURIComponent(p.id)}`, {
          method: 'PUT',
          body: { ...p, status: p.status === 'published' ? 'draft' : 'published' }
        });
        Object.assign(p, updated);
        toast(updated.status === 'published' ? 'Yazı yayınlandı.' : 'Yazı taslağa alındı.');
        renderBlogAdmin(el, ctx);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
  el.querySelectorAll('[data-del-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.data.posts.find((x) => x.id === btn.dataset.delPost);
      if (!p) return;
      const ok = await askConfirm('Yazıyı Sil', `“${p.title}” yazısını silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/posts/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        state.data.posts = state.data.posts.filter((x) => x.id !== p.id);
        toast('Yazı silindi.');
        renderBlogAdmin(el, ctx);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}
