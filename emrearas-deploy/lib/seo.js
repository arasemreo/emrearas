// Zero-dependency Technical SEO, JSON-LD Structured Data, SSR, Sitemap, RSS 2.0 & llms.txt

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function slugifyTr(value, fallback = 'item') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .toLowerCase()
    .trim()
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g')
    .replaceAll('ı', 'i')
    .replaceAll('İ', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ş', 's')
    .replaceAll('ü', 'u')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

export function projectSlug(project) {
  return slugifyTr(project?.title || project?.id || 'proje', project?.id || 'proje');
}

export function findProjectBySlugOrId(projects, key) {
  if (!key || !Array.isArray(projects)) return null;
  return projects.find(
    (p) => p.status === 'published' && (p.id === key || projectSlug(p) === key)
  ) || null;
}

export function renderMarkdownToHtml(md) {
  const escaped = escapeHtml(md || '');
  const lines = escaped.split(/\r?\n/);
  let html = '';
  let inList = false;

  const formatInline = (txt) => txt
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) { html += '</ul>'; inList = false; }
      continue;
    }
    if (line.startsWith('### ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h3>${formatInline(line.slice(4))}</h3>`;
    } else if (line.startsWith('## ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h2>${formatInline(line.slice(3))}</h2>`;
    } else if (line.startsWith('# ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h2>${formatInline(line.slice(2))}</h2>`;
    } else if (line.startsWith('&gt; ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<blockquote>${formatInline(line.slice(5))}</blockquote>`;
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${formatInline(line.slice(2))}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p>${formatInline(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html;
}

function resolveRasterImage(origin, rawUrl) {
  const cover = String(rawUrl || '').trim();
  if (cover && /\.(png|jpe?g|webp)$/i.test(cover)) {
    return cover.startsWith('http')
      ? cover
      : `${origin}${cover.startsWith('/') ? '' : '/'}${cover}`;
  }
  return `${origin}/assets/og-card.png`;
}

function buildFaqItems(sections = []) {
  const items = [];
  for (const sec of sections) {
    if (sec?.visible === false || sec?.type !== 'custom_faq') continue;
    for (const q of sec.items || []) {
      const question = String(q?.question || '').trim();
      const answer = String(q?.answer || '').trim();
      if (question && answer) items.push({ question, answer });
    }
  }
  return items;
}

function safeHref(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:'].includes(parsed.protocol)) return trimmed;
  } catch {
    return '';
  }
  return '';
}

function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function buildSeoMetaAndJsonLd({ db, origin, post = null, project = null, pageType = 'home' }) {
  const settings = db?.settings || {};
  const seo = settings.seo || {};
  const ownerName = settings.ownerName || 'Emre Aras';
  const baseTitle = seo.title || `${ownerName} — Full-Stack Yazılım Geliştirici | Web Uygulamaları & Otomasyon`;
  const baseDesc = seo.description || 'Full-Stack yazılım geliştirici Emre Aras: Node.js & React web uygulamaları, özel yönetim portalları (CMS), NOS nöbet otomasyon sistemi ve modern arayüz tasarımı.';
  const baseKeywords = String(seo.keywords || '').trim();

  let title = baseTitle;
  let description = baseDesc;
  let keywords = baseKeywords;
  let ogImage = `${origin}/assets/og-card.png`;
  let ogType = 'website';
  let pageUrl = `${origin}/`;

  if (pageType === 'post' && post) {
    title = `${post.title} — ${ownerName}`;
    description = post.excerpt || baseDesc;
    const tagList = Array.isArray(post.tags) ? post.tags.filter(Boolean) : [];
    keywords = [...tagList, ...(baseKeywords ? baseKeywords.split(',').map((k) => k.trim()).filter(Boolean) : [])]
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(', ');
    ogType = 'article';
    pageUrl = `${origin}/yazi/${encodeURIComponent(post.slug)}`;
    ogImage = resolveRasterImage(origin, post.coverImage);
  } else if (pageType === 'project' && project) {
    title = `${project.title} — ${ownerName}`;
    description = project.summary || project.description || baseDesc;
    const tagList = Array.isArray(project.tags) ? project.tags.filter(Boolean) : [];
    keywords = [...tagList, ...(baseKeywords ? baseKeywords.split(',').map((k) => k.trim()).filter(Boolean) : [])]
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(', ');
    ogType = 'article';
    pageUrl = `${origin}/proje/${encodeURIComponent(projectSlug(project))}`;
    ogImage = resolveRasterImage(origin, project.coverImage);
  } else if (pageType === 'cv') {
    title = `${ownerName} — Özgeçmiş / CV | Full-Stack Yazılım Geliştirici`;
    description = settings.cv?.summary || baseDesc;
    ogType = 'profile';
    pageUrl = `${origin}/cv`;
  } else if (pageType === 'tool_nos') {
    title = 'Ücretsiz Nöbet Oluşturucu (NOS Mini) — Adil & Çakışmasız Çizelge | Emre Aras';
    description = 'Ekip ve eczane nöbet çizelgelerini saniyeler içinde adil, hafta sonu dengeli ve çakışmasız oluşturan ücretsiz çevrimiçi NOS Mini nöbet planlama simülatörü.';
    keywords = 'ücretsiz nöbet oluşturucu, nöbet çizelgesi programı, eczane nöbet listesi, adil nöbet dağıtımı, çakışmasız nöbet planlama, NOS, Emre Aras, otomasyon yazılımı';
    ogType = 'website';
    pageUrl = `${origin}/araclar/nobet-olusturucu`;
  }

  const googleVer = String(seo.googleVerification || '').trim() || 'Hg3wlmztZR-CMVxNHbmPGpMNEevXFvlbZlKgNtqRGUg';
  const metaTags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    ...(keywords ? [`<meta name="keywords" content="${escapeHtml(keywords)}">`] : []),
    `<meta name="author" content="${escapeHtml(ownerName)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">`,
    `<link rel="canonical" href="${escapeHtml(pageUrl)}">`,
    `<link rel="alternate" hreflang="tr" href="${escapeHtml(pageUrl)}">`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(pageUrl)}">`,
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(`${ownerName} — Yazılım Blogu`)}" href="${escapeHtml(`${origin}/rss.xml`)}">`,
    ...(googleVer ? [`<meta name="google-site-verification" content="${escapeHtml(googleVer)}">`] : []),
    ...(seo.bingVerification ? [`<meta name="msvalidate.01" content="${escapeHtml(seo.bingVerification)}">`] : []),
    ...(seo.yandexVerification ? [`<meta name="yandex-verification" content="${escapeHtml(seo.yandexVerification)}">`] : []),
    `<meta property="og:type" content="${ogType}">`,
    `<meta property="og:locale" content="tr_TR">`,
    `<meta property="og:locale:alternate" content="en_US">`,
    `<meta property="og:site_name" content="${escapeHtml(ownerName)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}">`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escapeHtml(title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`
  ];

  if (pageType === 'post' && post) {
    if (post.publishedAt) metaTags.push(`<meta property="article:published_time" content="${escapeHtml(post.publishedAt)}">`);
    if (post.updatedAt || post.publishedAt) metaTags.push(`<meta property="article:modified_time" content="${escapeHtml(post.updatedAt || post.publishedAt)}">`);
    if (post.category) metaTags.push(`<meta property="article:section" content="${escapeHtml(post.category)}">`);
    for (const tag of post.tags || []) {
      metaTags.push(`<meta property="article:tag" content="${escapeHtml(tag)}">`);
    }
  }

  // Structured data graph (Schema.org JSON-LD)
  const sameAs = (settings.socialLinks || [])
    .map((s) => String(s?.url || '').trim())
    .filter((u) => u.startsWith('https://'));

  const defaultKnows = [
    'Full-Stack Yazılım Geliştirme',
    'Web Uygulamaları',
    'Node.js',
    'JavaScript',
    'React',
    'Otomasyon Sistemleri',
    'Nöbet Oluşturma Sistemi',
    'Özel Yönetim Portalı (CMS)',
    'UI/UX Tasarım'
  ];
  const skillNames = (db?.skills || []).map((s) => String(s?.name || '').trim()).filter(Boolean);
  const knowsAbout = [...new Set([...skillNames, ...defaultKnows])];

  const personNode = {
    '@type': 'Person',
    '@id': `${origin}/#person`,
    name: ownerName,
    jobTitle: settings.role || 'Full-Stack Yazılım Geliştirici',
    url: `${origin}/`,
    image: `${origin}/assets/logo-ea.png`,
    ...(settings.contact?.email ? { email: `mailto:${settings.contact.email}` } : {}),
    ...(settings.contact?.location
      ? {
          address: {
            '@type': 'PostalAddress',
            addressLocality: settings.contact.location,
            addressCountry: 'TR'
          }
        }
      : {}),
    ...(sameAs.length ? { sameAs } : {}),
    knowsAbout
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: `${origin}/`,
    name: ownerName,
    description: baseDesc,
    inLanguage: ['tr-TR', 'en-US'],
    publisher: { '@id': `${origin}/#person` }
  };

  const activeServices = (db?.services || []).filter((s) => s.active !== false);
  const serviceNode = {
    '@type': 'ProfessionalService',
    '@id': `${origin}/#service`,
    name: `${ownerName} — Yazılım & Dijital Ürün Stüdyosu`,
    url: `${origin}/`,
    image: `${origin}/assets/og-card.png`,
    description: baseDesc,
    provider: { '@id': `${origin}/#person` },
    areaServed: { '@type': 'Country', name: 'Turkey' },
    ...(activeServices.length
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Yazılım & Tasarım Hizmetleri',
            itemListElement: activeServices.map((s) => ({
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: s.title,
                description: s.description || s.title
              }
            }))
          }
        }
      : {})
  };

  const graph = [personNode, websiteNode, serviceNode];

  if (pageType === 'home') {
    const publishedProjects = (db?.projects || []).filter((p) => p.status === 'published');
    if (publishedProjects.length) {
      graph.push({
        '@type': 'ItemList',
        name: `${ownerName} — Yazılım Projeleri`,
        itemListElement: publishedProjects.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'SoftwareApplication',
            name: p.title,
            description: p.summary || p.description || p.title,
            url: `${origin}/proje/${encodeURIComponent(projectSlug(p))}`,
            applicationCategory: p.category || 'WebApplication',
            operatingSystem: 'Web',
            author: { '@id': `${origin}/#person` },
            ...(Array.isArray(p.tags) && p.tags.length ? { keywords: p.tags.join(', ') } : {})
          }
        }))
      });
    }

    const faqItems = buildFaqItems(db?.sections || []);
    if (faqItems.length) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqItems.map((q) => ({
          '@type': 'Question',
          name: q.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: q.answer
          }
        }))
      });
    }
  } else if (pageType === 'post' && post) {
    graph.push({
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      datePublished: post.publishedAt || post.createdAt || new Date().toISOString(),
      dateModified: post.updatedAt || post.publishedAt || post.createdAt || new Date().toISOString(),
      inLanguage: 'tr-TR',
      articleSection: post.category || 'Yazılım',
      ...(Array.isArray(post.tags) && post.tags.length ? { keywords: post.tags.join(', ') } : {}),
      image: [ogImage],
      mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
      author: { '@id': `${origin}/#person` },
      publisher: { '@id': `${origin}/#person` },
      wordCount: countWords(post.content)
    });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/#blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: pageUrl }
      ]
    });
  } else if (pageType === 'project' && project) {
    graph.push({
      '@type': 'SoftwareApplication',
      name: project.title,
      description,
      url: pageUrl,
      applicationCategory: project.category || 'WebApplication',
      operatingSystem: 'Web',
      author: { '@id': `${origin}/#person` },
      ...(Array.isArray(project.tags) && project.tags.length ? { keywords: project.tags.join(', ') } : {}),
      ...(project.year ? { dateCreated: String(project.year) } : {})
    });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Projeler', item: `${origin}/#projeler` },
        { '@type': 'ListItem', position: 3, name: project.title, item: pageUrl }
      ]
    });
  } else if (pageType === 'cv') {
    graph.push({
      '@type': 'ProfilePage',
      name: title,
      url: pageUrl,
      mainEntity: { '@id': `${origin}/#person` }
    });
  } else if (pageType === 'tool_nos') {
    graph.push({
      '@type': 'WebApplication',
      name: 'NOS Mini — Ücretsiz Nöbet Oluşturucu',
      description,
      url: pageUrl,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
      author: { '@id': `${origin}/#person` }
    });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Araçlar', item: `${origin}/araclar/nobet-olusturucu` },
        { '@type': 'ListItem', position: 3, name: 'NOS Mini Nöbet Oluşturucu', item: pageUrl }
      ]
    });
  }

  metaTags.push(`<script type="application/ld+json">${safeJsonLd({ '@context': 'https://schema.org', '@graph': graph })}</script>`);
  return metaTags.join('\n  ');
}

export function renderSsrMainHtml({ db, origin, post = null, project = null }) {
  const settings = db?.settings || {};
  const ownerName = settings.ownerName || 'Emre Aras';
  const publishedProjects = (db?.projects || []).filter((p) => p.status === 'published');
  const publishedPosts = (db?.posts || []).filter((p) => p.status === 'published');
  const activeServices = (db?.services || []).filter((s) => s.active !== false);
  const faqItems = buildFaqItems(db?.sections || []);

  if (post) {
    const others = publishedPosts.filter((p) => p.id !== post.id).slice(0, 4);
    const pubDate = String(post.publishedAt || '').slice(0, 10);
    return `<article class="container ssr-content">
      <nav aria-label="Konum"><a href="/">Ana Sayfa</a> / <a href="/#blog">Blog</a> / <span>${escapeHtml(post.title)}</span></nav>
      <h1>${escapeHtml(post.title)}</h1>
      <p>${escapeHtml(post.category || 'Yazılım')}${pubDate ? ` · ${escapeHtml(pubDate)}` : ''} · ${Number(post.readingTime) || 2} dk okuma</p>
      ${post.excerpt ? `<p><strong>${escapeHtml(post.excerpt)}</strong></p>` : ''}
      <div class="article-body">${renderMarkdownToHtml(post.content || '')}</div>
      ${(post.tags || []).length ? `<p>Etiketler: ${post.tags.map((t) => escapeHtml(t)).join(', ')}</p>` : ''}
      ${others.length ? `<section><h2>Diğer Yazılar</h2><ul>${others.map((o) => `<li><a href="/yazi/${encodeURIComponent(o.slug)}">${escapeHtml(o.title)}</a></li>`).join('')}</ul></section>` : ''}
    </article>`;
  }

  if (project) {
    const others = publishedProjects.filter((p) => p.id !== project.id).slice(0, 4);
    const liveUrl = safeHref(project.liveUrl);
    const repoUrl = safeHref(project.repoUrl);
    return `<article class="container ssr-content">
      <nav aria-label="Konum"><a href="/">Ana Sayfa</a> / <a href="/#projeler">Projeler</a> / <span>${escapeHtml(project.title)}</span></nav>
      <h1>${escapeHtml(project.title)}</h1>
      <p>${escapeHtml(project.category || '')}${project.year ? ` · ${escapeHtml(project.year)}` : ''}${project.client ? ` · ${escapeHtml(project.client)}` : ''}</p>
      ${project.summary ? `<p><strong>${escapeHtml(project.summary)}</strong></p>` : ''}
      ${project.description ? `<p>${escapeHtml(project.description)}</p>` : ''}
      ${project.challenge ? `<section><h2>Sorun / İhtiyaç</h2><p>${escapeHtml(project.challenge)}</p></section>` : ''}
      ${project.solution ? `<section><h2>Çözüm Yaklaşımı</h2><p>${escapeHtml(project.solution)}</p></section>` : ''}
      ${project.outcome ? `<section><h2>Sonuç / Kazanım</h2><p>${escapeHtml(project.outcome)}</p></section>` : ''}
      ${(project.tags || []).length ? `<p>Teknolojiler: ${project.tags.map((t) => escapeHtml(t)).join(', ')}</p>` : ''}
      ${liveUrl ? `<p><a href="${escapeHtml(liveUrl)}" rel="noopener noreferrer">Canlı İncele</a></p>` : ''}
      ${repoUrl ? `<p><a href="${escapeHtml(repoUrl)}" rel="noopener noreferrer">Kaynak Kod</a></p>` : ''}
      ${others.length ? `<section><h2>Diğer Projeler</h2><ul>${others.map((o) => `<li><a href="/proje/${encodeURIComponent(projectSlug(o))}">${escapeHtml(o.title)}</a></li>`).join('')}</ul></section>` : ''}
    </article>`;
  }

  const socialHtml = (settings.socialLinks || [])
    .map((s) => {
      const href = safeHref(s.url);
      return href ? `<li><a href="${escapeHtml(href)}" rel="noopener noreferrer">${escapeHtml(s.label || s.platform)}</a></li>` : '';
    })
    .filter(Boolean)
    .join('');

  return `<div class="container ssr-content">
    <section>
      <p>${escapeHtml(settings.role || 'Full-Stack Yazılım Geliştirici')}${settings.contact?.location ? ` · ${escapeHtml(settings.contact.location)}` : ''}</p>
      <h1>${escapeHtml(settings.hero?.headline || `${ownerName} — Full-Stack Yazılım Geliştirici`)}</h1>
      <p>${escapeHtml(settings.hero?.subtitle || '')}</p>
      <p><a href="#projeler">Projeleri İncele</a> · <a href="/araclar/nobet-olusturucu">Ücretsiz NOS Mini Demo</a> · <a href="/cv">Özgeçmiş / CV</a> · <a href="#iletisim">İletişim</a></p>
    </section>
    <section id="garantiler">
      <h2>4 Net Çalışma Garantisi</h2>
      <ul>
        <li>Ücretsiz 15 dk Ön Görüşme</li>
        <li>Kodlamadan Önce Tasarım Onayı</li>
        <li>Kod Bilmeden Yönetim Portalı</li>
        <li>Teslim Sonrası Teknik Destek</li>
      </ul>
    </section>
    ${publishedProjects.length ? `<section id="projeler">
      <h2>Öne Çıkan Projeler</h2>
      ${publishedProjects.map((p) => `<article>
        <h3><a href="/proje/${encodeURIComponent(projectSlug(p))}">${escapeHtml(p.title)}</a></h3>
        <p>${escapeHtml(p.summary || '')}</p>
        ${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}
        ${(p.tags || []).length ? `<p>${p.tags.map((t) => escapeHtml(t)).join(' · ')}</p>` : ''}
      </article>`).join('')}
    </section>` : ''}
    ${activeServices.length ? `<section id="hizmetler">
      <h2>Hizmetler</h2>
      ${activeServices.map((s) => `<article>
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.description || '')}</p>
        ${(s.features || []).length ? `<ul>${s.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>` : ''}
      </article>`).join('')}
    </section>` : ''}
    ${publishedPosts.length ? `<section id="blog">
      <h2>Yazılım Blogu &amp; Teknik Notlar</h2>
      ${publishedPosts.map((p) => `<article>
        <h3><a href="/yazi/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></h3>
        <p>${escapeHtml(p.excerpt || '')}</p>
      </article>`).join('')}
    </section>` : ''}
    <section id="hakkimda">
      <h2>Hakkımda — ${escapeHtml(ownerName)}</h2>
      <p>${escapeHtml(settings.about?.bio || '')}</p>
      ${(db?.skills || []).length ? `<h3>Yetenekler</h3><ul>${db.skills.map((s) => `<li>${escapeHtml(s.name)} (${escapeHtml(s.category || '')})</li>`).join('')}</ul>` : ''}
      ${(db?.experience || []).length ? `<h3>Deneyim</h3><ul>${db.experience.map((e) => `<li>${escapeHtml(e.period || '')} — ${escapeHtml(e.role || '')}${e.company ? `, ${escapeHtml(e.company)}` : ''}: ${escapeHtml(e.description || '')}</li>`).join('')}</ul>` : ''}
      ${(db?.milestones || []).length ? `<h3>Kilometre Taşları</h3><ul>${db.milestones.map((m) => `<li>${escapeHtml(m.date || '')} — ${escapeHtml(m.title || '')}: ${escapeHtml(m.description || '')}</li>`).join('')}</ul>` : ''}
    </section>
    ${faqItems.length ? `<section id="sss">
      <h2>Sıkça Sorulan Sorular</h2>
      ${faqItems.map((q) => `<details><summary>${escapeHtml(q.question)}</summary><p>${escapeHtml(q.answer)}</p></details>`).join('')}
    </section>` : ''}
    <section id="iletisim">
      <h2>İletişim</h2>
      ${settings.contact?.email ? `<p>E-posta: <a href="mailto:${escapeHtml(settings.contact.email)}">${escapeHtml(settings.contact.email)}</a></p>` : ''}
      ${settings.contact?.location ? `<p>Konum: ${escapeHtml(settings.contact.location)}</p>` : ''}
      <p><a href="${escapeHtml(`${origin}/cv`)}">CV / Özgeçmiş</a></p>
      ${socialHtml ? `<ul>${socialHtml}</ul>` : ''}
    </section>
  </div>`;
}

export function renderSsrCvHtml(db) {
  const s = db?.settings || {};
  const ownerName = s.ownerName || 'Emre Aras';
  const cv = s.cv || {};
  const publishedProjects = (db?.projects || []).filter((p) => p.status === 'published');
  return `<header class="cv-header">
    <div>
      <h1 class="cv-name">${escapeHtml(ownerName)}</h1>
      <p class="cv-role">${escapeHtml(s.role || 'Full-Stack Yazılım Geliştirici')}</p>
    </div>
    <div class="cv-contact">
      ${s.contact?.email ? `<div>${escapeHtml(s.contact.email)}</div>` : ''}
      ${s.contact?.location ? `<div>${escapeHtml(s.contact.location)}</div>` : ''}
    </div>
  </header>
  ${cv.summary ? `<section class="cv-section"><h2>Özet</h2><p class="cv-desc">${escapeHtml(cv.summary)}</p></section>` : ''}
  ${(db?.experience || []).length ? `<section class="cv-section"><h2>Deneyim</h2>${db.experience.map((e) => `<div class="cv-item"><strong>${escapeHtml(e.role)}</strong> — ${escapeHtml(e.company || '')} (${escapeHtml(e.period || '')})<p class="cv-desc">${escapeHtml(e.description || '')}</p></div>`).join('')}</section>` : ''}
  ${publishedProjects.length ? `<section class="cv-section"><h2>Projeler</h2>${publishedProjects.map((p) => `<div class="cv-item"><strong>${escapeHtml(p.title)}</strong> (${escapeHtml(p.year || '')})<p class="cv-desc">${escapeHtml(p.summary || '')}</p></div>`).join('')}</section>` : ''}
  ${(db?.skills || []).length ? `<section class="cv-section"><h2>Yetenekler</h2><div class="skill-tags">${db.skills.map((k) => `<span class="skill-tag">${escapeHtml(k.name)}</span>`).join('')}</div></section>` : ''}
  ${(cv.languages || []).length ? `<section class="cv-section"><h2>Diller</h2><ul>${cv.languages.map((l) => `<li>${escapeHtml(l.name)} — ${escapeHtml(l.level || '')}</li>`).join('')}</ul></section>` : ''}`;
}

export function buildSitemapXml(db, origin) {
  const today = new Date().toISOString().slice(0, 10);
  const publishedProjects = (db?.projects || []).filter((p) => p.status === 'published');
  const publishedPosts = (db?.posts || []).filter((p) => p.status === 'published');
  const urls = [
    { loc: `${origin}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
    { loc: `${origin}/araclar/nobet-olusturucu`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${origin}/cv`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    ...publishedProjects.map((p) => ({
      loc: `${origin}/proje/${encodeURIComponent(projectSlug(p))}`,
      lastmod: String(p.createdAt || today).slice(0, 10),
      changefreq: 'monthly',
      priority: '0.85'
    })),
    ...publishedPosts.map((p) => ({
      loc: `${origin}/yazi/${encodeURIComponent(p.slug)}`,
      lastmod: String(p.updatedAt || p.publishedAt || today).slice(0, 10),
      changefreq: 'monthly',
      priority: '0.8'
    }))
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc><lastmod>${escapeHtml(u.lastmod)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`;
}

export function buildRssXml(db, origin) {
  const settings = db?.settings || {};
  const ownerName = settings.ownerName || 'Emre Aras';
  const desc = settings.seo?.description || 'Yazılım geliştirme, otomasyon ve web uygulamaları üzerine teknik notlar.';
  const publishedPosts = (db?.posts || []).filter((p) => p.status === 'published');
  const selfUrl = `${origin}/rss.xml`;
  const items = publishedPosts.map((p) => {
    const link = `${origin}/yazi/${encodeURIComponent(p.slug)}`;
    const pubDate = p.publishedAt ? new Date(p.publishedAt).toUTCString() : new Date().toUTCString();
    return `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${escapeHtml(link)}</link>
      <guid isPermaLink="true">${escapeHtml(link)}</guid>
      <description>${escapeHtml(p.excerpt || '')}</description>
      <category>${escapeHtml(p.category || 'Yazılım')}</category>
      <pubDate>${escapeHtml(pubDate)}</pubDate>
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(`${ownerName} — Yazılım Blogu`)}</title>
    <link>${escapeHtml(`${origin}/`)}</link>
    <description>${escapeHtml(desc)}</description>
    <language>tr-tr</language>
    <atom:link href="${escapeHtml(selfUrl)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export function buildLlmsTxt(db, origin) {
  const s = db?.settings || {};
  const ownerName = s.ownerName || 'Emre Aras';
  const publishedProjects = (db?.projects || []).filter((p) => p.status === 'published');
  const publishedPosts = (db?.posts || []).filter((p) => p.status === 'published');
  const activeServices = (db?.services || []).filter((sv) => sv.active !== false);
  const skills = (db?.skills || []).map((sk) => sk.name).filter(Boolean).join(', ');
  const lines = [
    `# ${ownerName} — Full-Stack Yazılım Geliştirici`,
    '',
    `> ${s.seo?.description || s.about?.bio || 'Web uygulamaları, otomasyon sistemleri ve özel yönetim portalları.'}`,
    '',
    `- Konum: ${s.contact?.location || 'Erzurum, Türkiye'}`,
    `- E-posta: ${s.contact?.email || 'arase992@gmail.com'}`,
    `- Web Sitesi: ${origin}/`,
    `- Özgeçmiş / CV: ${origin}/cv`,
    `- RSS Beslemesi: ${origin}/rss.xml`,
    `- Sitemap: ${origin}/sitemap.xml`,
    ...(skills ? [`- Yetenekler: ${skills}`] : []),
    '',
    '## Ücretsiz Araçlar',
    `- [Ücretsiz Nöbet Oluşturucu (NOS Mini)](${origin}/araclar/nobet-olusturucu): Ekip ve eczane nöbet çizelgelerini saniyeler içinde adil, hafta sonu dengeli ve çakışmasız oluşturan ücretsiz simülatör.`,
    '',
    '## Hizmetler',
    ...activeServices.map((sv) => `- **${sv.title}**: ${sv.description || ''}`),
    '',
    '## Projeler',
    ...publishedProjects.map((p) => `- [${p.title}](${origin}/proje/${encodeURIComponent(projectSlug(p))}): ${p.summary || ''}`),
    '',
    '## Teknik Yazılar',
    ...publishedPosts.map((p) => `- [${p.title}](${origin}/yazi/${encodeURIComponent(p.slug)}): ${p.excerpt || ''}`),
    '',
    '## Sosyal Bağlantılar',
    ...(s.socialLinks || []).map((sl) => `- ${sl.label || sl.platform}: ${sl.url}`)
  ];
  return `${lines.join('\n')}\n`;
}
