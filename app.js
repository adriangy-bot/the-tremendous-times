// ============================================================================
// THE TREMENDOUS TIMES — Interactive Frontend Controller
// ============================================================================

(function () {
  let categories = window.TREMENDOUS_CATEGORIES || [];
  let articles = window.TREMENDOUS_ARTICLES || [];
  let tickerItems = window.TREMENDOUS_TICKER || [];
  let generatorParts = window.TREMENDOUS_GENERATOR_PARTS;
  let edition = window.TREMENDOUS_EDITION || null;
  let archiveEditions = [];

  const state = {
    activeCategory: 'tremendous-news',
    searchQuery: '',
    currentArticleId: null,
    activeDateKey: (edition && edition.dateKey) || null,
    latestDateKey: (edition && edition.dateKey) || null,
    selectedTier: 'BIGLY VIP FREE',
    pollVoted: false,
    reactions: loadReactions()
  };

  // DOM Elements
  const datelineBar = document.getElementById('datelineBar');
  const tickerTrack = document.getElementById('tickerTrack');
  const categoryTabs = document.getElementById('categoryTabs');
  const sectionHeading = document.getElementById('sectionHeading');
  const sectionCountPill = document.getElementById('sectionCountPill');
  const specialBannerHost = document.getElementById('specialBannerHost');
  const articlesGrid = document.getElementById('articlesGrid');
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');
  const mastheadHomeBtn = document.getElementById('mastheadHomeBtn');
  const satireBadgeBtn = document.getElementById('satireBadgeBtn');
  const toastEl = document.getElementById('toast');

  // Archive switcher elements
  const editionSelect = document.getElementById('editionSelect');
  const prevEditionBtn = document.getElementById('prevEditionBtn');
  const nextEditionBtn = document.getElementById('nextEditionBtn');
  const archiveNoticeHost = document.getElementById('archiveNoticeHost');
  const archiveListEl = document.getElementById('archiveList');

  // Reader modal elements
  const articleModal = document.getElementById('articleModal');
  const readerBadge = document.getElementById('readerBadge');
  const readerCategory = document.getElementById('readerCategory');
  const readerHeadline = document.getElementById('readerHeadline');
  const readerByline = document.getElementById('readerByline');
  const readerContent = document.getElementById('readerContent');
  const readerReactions = document.getElementById('readerReactions');
  const prevArticleBtn = document.getElementById('prevArticleBtn');
  const nextArticleBtn = document.getElementById('nextArticleBtn');
  const shareArticleBtn = document.getElementById('shareArticleBtn');

  // Poll & Generator elements
  const pollBox = document.getElementById('pollBox');
  const pollOptionsEl = document.getElementById('pollOptions');
  const pollFootnote = document.getElementById('pollFootnote');
  const generatedHeadlineEl = document.getElementById('generatedHeadline');
  const generateHeadlineBtn = document.getElementById('generateHeadlineBtn');
  const copyHeadlineBtn = document.getElementById('copyHeadlineBtn');

  // Subscribe elements
  const tierGrid = document.getElementById('tierGrid');
  const subscribeForm = document.getElementById('subscribeForm');
  const subscribeEmail = document.getElementById('subscribeEmail');
  const subscribeSuccess = document.getElementById('subscribeSuccess');

  const pollChoices = [
    { id: 'opt1', label: '1. Tremendous', pct: 26 },
    { id: 'opt2', label: '2. The Most Tremendous In History', pct: 34 },
    { id: 'opt3', label: '3. Frankly Unbelievable (Everyone Says So)', pct: 25 },
    { id: 'opt4', label: '4. Better Than Lincoln\'s Newspaper', pct: 19 }
  ];

  function loadReactions() {
    try {
      const raw = localStorage.getItem('tremendous_times_reactions');
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveReactions() {
    try {
      localStorage.setItem('tremendous_times_reactions', JSON.stringify(state.reactions));
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function getArticleReactionState(articleId) {
    if (!state.reactions[articleId]) {
      // Deterministic baseline counts so stories look lively out of the box
      const seed = articleId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      state.reactions[articleId] = {
        tremendous: 140 + (seed % 280),
        bigly: 85 + ((seed * 3) % 190),
        fakenews: 12 + (seed % 44),
        userVoted: {}
      };
    }
    return state.reactions[articleId];
  }

  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('visible');
    }, 2600);
  }

  function renderDateline() {
    const formatted =
      (edition && edition.dateLabel) ||
      new Date()
        .toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        })
        .toUpperCase();

    let updatedTag = 'THE BEST VOLUME';
    if (edition && edition.generatedAt) {
      const updatedDate = new Date(edition.generatedAt);
      if (!Number.isNaN(updatedDate.getTime())) {
        const timeStr = updatedDate
          .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
          .toUpperCase();
        updatedTag = `REFRESHED ${timeStr}`;
      }
    }

    datelineBar.innerHTML =
      formatted +
      ' <span class="dateline-sep">|</span> VOL. 1, NO. 1' +
      ` <span class="dateline-sep">|</span> ${updatedTag}` +
      ' <span class="dateline-sep">|</span> PRICE: FREE (VERY GENEROUS)';
  }

  function renderTicker() {
    const buildSequence = () =>
      tickerItems
        .map(
          (item) =>
            `<span class="ticker-item" data-article-id="${item.articleId}">${escapeHtml(item.text)}</span>` +
            `<span class="ticker-star" aria-hidden="true">★</span>`
        )
        .join('');

    // Duplicate sequence for seamless 50% CSS marquee loop
    tickerTrack.innerHTML = buildSequence() + buildSequence();
  }

  function getCountForCategory(categoryId) {
    return articles.filter((a) => a.category === categoryId).length;
  }

  function formatCategoryTabParts(rawLabel) {
    const match = String(rawLabel || '').match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
    if (!match) {
      return { main: rawLabel, sub: '' };
    }
    return { main: match[1].trim(), sub: match[2].trim() };
  }

  function renderCategoryTabs() {
    categoryTabs.innerHTML = categories
      .map((cat) => {
        const count = getCountForCategory(cat.id);
        const isActive = cat.id === state.activeCategory && !state.searchQuery;
        const { main, sub } = formatCategoryTabParts(cat.label);
        return `
          <button
            type="button"
            class="category-tab ${isActive ? 'active' : ''}"
            data-category-id="${cat.id}"
            aria-pressed="${isActive}"
            title="${escapeHtml(cat.label)}"
          >
            <span class="category-tab-text">
              <span class="category-tab-main">
                <span class="category-tab-label">${escapeHtml(main)}</span>
                <span class="category-count">${count}</span>
              </span>
              ${sub ? `<span class="category-tab-sub">${escapeHtml(sub)}</span>` : ''}
            </span>
          </button>
        `;
      })
      .join('');

    // Sync primary top nav active highlight
    document.querySelectorAll('[data-nav-category]').forEach((btn) => {
      const matches = btn.getAttribute('data-nav-category') === state.activeCategory && !state.searchQuery;
      btn.classList.toggle('active', matches);
    });
  }

  function renderSpecialBanner() {
    if (state.searchQuery) {
      specialBannerHost.innerHTML = '';
      return;
    }

    const bannerDate = escapeHtml((edition && edition.dateShort) || 'TODAY');

    if (state.activeCategory === 'covfefe-watch') {
      specialBannerHost.innerHTML = `
        <div class="special-banner special-banner--covfefe">
          <div>
            <h3 class="special-banner-title">☕ OFFICIAL COVFEFE ALERT LEVEL: CODE-GOLD OVERNIGHT WATCH</h3>
            <p class="special-banner-desc">Night-shift copy editors and emergency espresso machines on full standby for historic 2:14 AM dispatches and bold Silicon Valley fever dreams.</p>
          </div>
          <div class="special-banner-meter">
            <span class="alert-pill">STATUS: ELEVATED</span>
            <span class="weather-stat">EDITION: <strong>${bannerDate}</strong></span>
          </div>
        </div>
      `;
    } else if (state.activeCategory === 'weather') {
      specialBannerHost.innerHTML = `
        <div class="special-banner special-banner--weather">
          <div>
            <h3 class="special-banner-title">☀️ OFFICIAL TREMENDOUS NATIONAL FORECAST (${bannerDate})</h3>
            <p class="special-banner-desc">Heroically ignoring barometers, wind advisories, and atmospheric science to report 100% championship sunshine from sea to shining sea.</p>
          </div>
          <div class="special-banner-meter">
            <span class="weather-stat">OUTLOOK: <strong>104% SUNNY</strong></span>
            <span class="weather-stat">WIND: <strong>FREE BLOW-DRY</strong></span>
            <span class="weather-stat">DENIAL: <strong>MAXIMUM</strong></span>
          </div>
        </div>
      `;
    } else {
      specialBannerHost.innerHTML = '';
    }
  }

  function getVisibleArticles() {
    const query = state.searchQuery.trim().toLowerCase();
    if (query) {
      return articles.filter((a) => {
        const hay = `${a.headline} ${a.excerpt} ${a.badge} ${a.byline} ${a.newsPeg || ''} ${a.body.join(' ')}`.toLowerCase();
        return hay.includes(query);
      });
    }
    return articles.filter((a) => a.category === state.activeCategory);
  }

  function badgeClass(tone) {
    if (tone === 'navy') return 'card-badge card-badge--navy';
    if (tone === 'gold') return 'card-badge card-badge--gold';
    return 'card-badge';
  }

  function renderArticles() {
    const list = getVisibleArticles();
    const catObj = categories.find((c) => c.id === state.activeCategory);

    if (state.searchQuery.trim()) {
      sectionHeading.textContent = `SEARCH RESULTS: "${state.searchQuery.trim().toUpperCase()}"`;
    } else {
      sectionHeading.textContent = catObj ? catObj.label : 'TREMENDOUS NEWS';
    }

    sectionCountPill.textContent = `${list.length} ${list.length === 1 ? 'STORY' : 'STORIES'}`;
    renderSpecialBanner();

    if (list.length === 0) {
      articlesGrid.innerHTML = `
        <div class="empty-state">
          <h3>ZERO STORIES FOUND — VERY SAD!</h3>
          <p>Even our best investigative sources couldn't find a match for "${escapeHtml(state.searchQuery)}".</p>
          <button type="button" class="btn-primary" id="resetSearchBtn">RETURN TO FRONT PAGE</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetSearchBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.searchQuery = '';
          searchInput.value = '';
          searchClearBtn.classList.remove('visible');
          renderCategoryTabs();
          renderArticles();
        });
      }
      return;
    }

    articlesGrid.innerHTML = list
      .map((article) => {
        const imgSrc = article.image || '';
        const creditLabel =
          article.imageSource ||
          (article.sourceName ? `Photo: ${article.sourceName}` : 'Open-Licensed Photo');
        const licenseHref = article.imagePageUrl || article.imageLicenseUrl || article.sourceUrl || '';
        const licensePillHtml = article.imageLicense
          ? `<a class="card-photo-license-pill" href="${escapeHtml(licenseHref || '#')}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Verify photo license on Wikimedia Commons">✓ ${escapeHtml(article.imageLicense)} ↗</a>`
          : article.sourceUrl
            ? `<a class="card-photo-credit-link" href="${escapeHtml(article.sourceUrl)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Source ↗</a>`
            : '';
        return `
          <article
            class="article-card ${article.featured ? 'is-featured' : ''}"
            data-article-id="${article.id}"
            tabindex="0"
            role="button"
            aria-label="Read article: ${escapeHtml(article.headline)}"
          >
            <div class="card-image-wrap">
              <img
                class="card-image"
                src="${escapeHtml(imgSrc)}"
                alt="${escapeHtml(article.imageCaption || article.headline)}"
                loading="lazy"
                onerror="this.onerror=null;this.style.display='none';this.parentElement.classList.add('img-failed');"
              />
              <div class="img-failed-placeholder" aria-hidden="true">📰 PHOTO UNAVAILABLE — CLICK LICENSE ↗</div>
              <span class="${badgeClass(article.badgeTone)} card-image-badge">${escapeHtml(article.badge)}</span>
            </div>
            <div class="card-photo-credit">
              <span class="card-photo-credit-text" title="${escapeHtml(creditLabel)}">📷 ${escapeHtml(creditLabel)}</span>
              ${licensePillHtml}
            </div>
            <div class="card-body">
              <h3 class="card-headline">${escapeHtml(article.headline)}</h3>
              <p class="card-excerpt">${escapeHtml(article.excerpt)}</p>
              <div class="card-footer">
                <span class="card-date">${escapeHtml(article.date)} &bull; ${escapeHtml(article.readTime || '5 MIN READ')}</span>
                <span class="card-read-more">READ MORE →</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function openArticleModal(articleId) {
    const article = articles.find((a) => a.id === articleId);
    if (!article) return;

    state.currentArticleId = articleId;
    const catObj = categories.find((c) => c.id === article.category);

    readerBadge.className = badgeClass(article.badgeTone);
    readerBadge.style.marginBottom = '0';
    readerBadge.textContent = article.badge;
    readerCategory.textContent = catObj ? catObj.label : 'TREMENDOUS NEWS';
    readerHeadline.textContent = article.headline;
    const cleanByline = String(article.byline || 'Staff Correspondent').replace(/^By\s+/i, '').trim();
    readerByline.innerHTML = `By <strong>${escapeHtml(cleanByline)}</strong> &nbsp;|&nbsp; ${escapeHtml(article.date)} &nbsp;|&nbsp; ${escapeHtml(article.readTime)}`;

    const imgSrc = article.image || '';
    const captionText =
      article.imageCaption ||
      article.imageSource ||
      'Open-licensed photograph via Wikimedia Commons.';
    const licenseBadgeHtml = article.imageLicense
      ? ` <a class="reader-license-pill" href="${escapeHtml(article.imageLicenseUrl || article.imagePageUrl || '#')}" target="_blank" rel="noopener noreferrer">✓ ${escapeHtml(article.imageLicense)}</a>`
      : '';
    const captionSourceLink = article.imagePageUrl
      ? ` &mdash; <a class="reader-source-link" href="${escapeHtml(article.imagePageUrl)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons File ↗</a>`
      : article.sourceUrl
        ? ` &mdash; <a class="reader-source-link" href="${escapeHtml(article.sourceUrl)}" target="_blank" rel="noopener noreferrer">Original Source (${escapeHtml(article.sourceName || 'Publisher')}) ↗</a>`
        : '';
    const figureHtml = `
      <figure class="reader-figure">
        <img
          class="reader-hero-img"
          src="${escapeHtml(imgSrc)}"
          alt="${escapeHtml(captionText)}"
          onerror="this.onerror=null;this.style.display='none';this.parentElement.classList.add('img-failed');"
        />
        <figcaption class="reader-caption">📷 ${escapeHtml(captionText)}${licenseBadgeHtml}${captionSourceLink}</figcaption>
      </figure>
    `;

    const pegSourceLink = article.sourceUrl
      ? ` (<a class="reader-source-link" href="${escapeHtml(article.sourceUrl)}" target="_blank" rel="noopener noreferrer">Read Original Report ↗</a>)`
      : '';
    const pegHtml = article.newsPeg
      ? `<div style="margin:0 0 18px;padding:10px 14px;background:#f4f6fb;border:1px solid #d5ddf0;border-left:4px solid var(--navy);font-size:12.5px;color:#334155;"><strong style="color:var(--navy);letter-spacing:0.04em;text-transform:uppercase;">🗞️ Satirizing Today's Real U.S. News:</strong> ${escapeHtml(article.newsPeg)}${pegSourceLink}</div>`
      : '';

    const blocks = [];
    const bodyList = Array.isArray(article.body) ? article.body : [];
    const subheadingIdx = bodyList.length >= 5 ? 3 : -1;
    const factboxIdx = bodyList.length >= 6 ? 5 : bodyList.length - 1;

    bodyList.forEach((p, idx) => {
      if (idx === subheadingIdx && article.subheading) {
        blocks.push(`<h3 class="reader-subheading">${escapeHtml(article.subheading)}</h3>`);
      }
      blocks.push(`<p class="${idx === 0 ? 'reader-lead' : ''}">${escapeHtml(p)}</p>`);
      if (idx === 1 && article.quote) {
        blocks.push(`<blockquote class="reader-quote">${escapeHtml(article.quote)}</blockquote>`);
      }
      if (idx === factboxIdx && Array.isArray(article.facts) && article.facts.length > 0) {
        blocks.push(`
          <aside class="reader-factbox">
            <h4 class="reader-factbox-title">★ BY THE NUMBERS (104% VERIFIED) ★</h4>
            <ul>${article.facts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
          </aside>
        `);
      }
    });

    readerContent.innerHTML = figureHtml + pegHtml + blocks.join('');

    updateArticleShareLinks(article);
    syncArticleUrl(article.id);
    document.title = `${article.headline} | The Tremendous Times`;

    renderReaderReactions(articleId);
    openModal('articleModal');
  }

  function getArticleShareUrl(article) {
    const base =
      window.location.protocol === 'file:'
        ? 'https://adriangy-bot.github.io/the-tremendous-times/'
        : `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    const dateKey = state.activeDateKey || (edition && edition.dateKey);
    if (dateKey) params.set('edition', dateKey);
    if (article && article.id) params.set('article', article.id);
    return `${base}?${params.toString()}`;
  }

  function syncArticleUrl(articleId) {
    if (window.location.protocol === 'file:' || !window.history || !window.history.replaceState) return;
    try {
      const url = new URL(window.location.href);
      if (articleId) {
        const dateKey = state.activeDateKey || (edition && edition.dateKey);
        if (dateKey) url.searchParams.set('edition', dateKey);
        url.searchParams.set('article', articleId);
      } else {
        url.searchParams.delete('article');
      }
      window.history.replaceState(null, '', url.toString());
    } catch (_) {
      // Ignore URL update errors
    }
  }

  function updateArticleShareLinks(article) {
    const shareUrl = getArticleShareUrl(article);
    const shareText = `${article.headline} (The Tremendous Times — 100% Satire)`;
    const shareXBtn = document.getElementById('shareXBtn');
    const shareWaBtn = document.getElementById('shareWaBtn');
    const shareRedditBtn = document.getElementById('shareRedditBtn');
    if (shareXBtn) {
      shareXBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    }
    if (shareWaBtn) {
      shareWaBtn.href = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
    }
    if (shareRedditBtn) {
      shareRedditBtn.href = `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareText)}`;
    }
  }

  function renderReaderReactions(articleId) {
    const data = getArticleReactionState(articleId);
    const buttons = [
      { key: 'tremendous', label: '👍 TREMENDOUS!', count: data.tremendous },
      { key: 'bigly', label: '🔥 BIGLY!', count: data.bigly },
      { key: 'fakenews', label: '😤 FAKE NEWS!', count: data.fakenews }
    ];

    readerReactions.innerHTML = buttons
      .map(
        (b) => `
          <button
            type="button"
            class="reaction-btn ${data.userVoted[b.key] ? 'reacted' : ''}"
            data-reaction-key="${b.key}"
          >
            <span>${b.label}</span>
            <span>(${b.count})</span>
          </button>
        `
      )
      .join('');
  }

  function navigateArticle(direction) {
    const visible = getVisibleArticles();
    const list = visible.length > 0 ? visible : articles;
    const idx = list.findIndex((a) => a.id === state.currentArticleId);
    const nextIdx = idx === -1 ? 0 : (idx + direction + list.length) % list.length;
    openArticleModal(list[nextIdx].id);
  }

  function openModal(modalId) {
    closeAllModals(modalId === 'articleModal');
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      const dialog = modal.querySelector('.modal-dialog');
      if (dialog) dialog.scrollTop = 0;
    }
  }

  function closeAllModals(keepArticleUrl) {
    document.querySelectorAll('.modal-backdrop.open').forEach((el) => {
      el.classList.remove('open');
    });
    document.body.style.overflow = '';
    if (keepArticleUrl !== true) {
      syncArticleUrl(null);
      document.title = 'The Tremendous Times — The Best Newspaper. Everyone Says So.';
    }
  }

  function renderPoll() {
    pollBox.classList.toggle('poll-voted', state.pollVoted);
    pollOptionsEl.innerHTML = pollChoices
      .map(
        (opt) => `
          <button type="button" class="poll-option-btn" data-poll-id="${opt.id}">
            <span class="poll-option-top">
              <span>${escapeHtml(opt.label)}</span>
              <span class="poll-pct">${state.pollVoted ? opt.pct + '%' : 'VOTE →'}</span>
            </span>
            <span class="poll-bar-track">
              <span class="poll-bar-fill" style="width:${state.pollVoted ? Math.min(opt.pct * 2.5, 100) : 0}%"></span>
            </span>
          </button>
        `
      )
      .join('');

    if (state.pollVoted) {
      pollFootnote.textContent = 'TOTAL APPROVAL: 104% — Thank you for participating in democracy (the best democracy).';
    }
  }

  function generateHeadline() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const headline = `${pick(generatorParts.subjects)} ${pick(generatorParts.actions)} ${pick(generatorParts.tags)}`;
    generatedHeadlineEl.textContent = headline;
  }

  function switchCategory(categoryId, shouldScroll) {
    state.activeCategory = categoryId;
    state.searchQuery = '';
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');
    renderCategoryTabs();
    renderArticles();
    if (shouldScroll) {
      const bar = document.querySelector('.category-bar');
      if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ========================================================================
  // Event Listeners
  // ========================================================================

  categoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category-id]');
    if (!btn) return;
    switchCategory(btn.getAttribute('data-category-id'), false);
  });

  document.querySelectorAll('[data-nav-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchCategory(btn.getAttribute('data-nav-category'), true);
    });
  });

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal(btn.getAttribute('data-open-modal'));
    });
  });

  mastheadHomeBtn.addEventListener('click', () => {
    switchCategory('tremendous-news', false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  satireBadgeBtn.addEventListener('click', () => openModal('satireModal'));

  tickerTrack.addEventListener('click', (e) => {
    const item = e.target.closest('[data-article-id]');
    if (item) {
      openArticleModal(item.getAttribute('data-article-id'));
    }
  });

  articlesGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.article-card');
    if (card) {
      openArticleModal(card.getAttribute('data-article-id'));
    }
  });

  articlesGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.article-card');
      if (card) {
        e.preventDefault();
        openArticleModal(card.getAttribute('data-article-id'));
      }
    }
  });

  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    searchClearBtn.classList.toggle('visible', state.searchQuery.length > 0);
    renderCategoryTabs();
    renderArticles();
  });

  searchClearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');
    renderCategoryTabs();
    renderArticles();
    searchInput.focus();
  });

  readerReactions.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-reaction-key]');
    if (!btn || !state.currentArticleId) return;
    const key = btn.getAttribute('data-reaction-key');
    const data = getArticleReactionState(state.currentArticleId);
    if (data.userVoted[key]) {
      data.userVoted[key] = false;
      data[key] = Math.max(0, data[key] - 1);
    } else {
      data.userVoted[key] = true;
      data[key] += 1;
    }
    saveReactions();
    renderReaderReactions(state.currentArticleId);
  });

  prevArticleBtn.addEventListener('click', () => navigateArticle(-1));
  nextArticleBtn.addEventListener('click', () => navigateArticle(1));

  shareArticleBtn.addEventListener('click', () => {
    const article = articles.find((a) => a.id === state.currentArticleId);
    if (!article) return;
    const shareUrl = getArticleShareUrl(article);
    const shareText = `${article.headline} — ${shareUrl}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        () => showToast('🔗 DIRECT STORY LINK COPIED — SHARE IT BIGLY!'),
        () => showToast('🔗 LINK READY: ' + shareUrl)
      );
    } else {
      showToast('🔗 LINK READY: ' + shareText.slice(0, 60));
    }
  });

  pollOptionsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-poll-id]');
    if (!btn) return;
    const chosenId = btn.getAttribute('data-poll-id');
    if (!state.pollVoted) {
      const target = pollChoices.find((c) => c.id === chosenId);
      if (target) target.pct += 1;
      state.pollVoted = true;
      renderPoll();
      showToast('VOTE COUNTED! TOTAL APPROVAL NOW 105%!');
    } else {
      showToast('YOU ALREADY VOTED TREMENDOUSLY!');
    }
  });

  generateHeadlineBtn.addEventListener('click', generateHeadline);

  copyHeadlineBtn.addEventListener('click', () => {
    const text = generatedHeadlineEl.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('GENERATED HEADLINE COPIED!'),
        () => showToast('HEADLINE COPIED!')
      );
    } else {
      showToast('HEADLINE COPIED!');
    }
  });

  // Optional real donation checkout URLs (add your Buy Me a Coffee / Ko-fi / Stripe / PayPal URLs here)
  const DONATION_LINKS = {
    '5': '',
    '25': '',
    '100': ''
  };

  const subscribeSubmitBtn = document.getElementById('subscribeSubmitBtn');
  const donateAckRow = document.getElementById('donateAckRow');
  const donateAckCheck = document.getElementById('donateAckCheck');

  state.selectedTier = 'BIGLY VIP TYCOON';
  state.selectedPrice = '25';

  function syncDonateFormUI() {
    const price = Number(state.selectedPrice || 0);
    if (donateAckRow) {
      donateAckRow.style.display = price > 0 ? 'flex' : 'none';
    }
    if (subscribeSubmitBtn) {
      subscribeSubmitBtn.textContent =
        price > 0
          ? `💛 DONATE $${price} — I ACCEPT I GET NOTHING`
          : '★ SUBSCRIBE FOR $0 (FREE FOREVER)';
    }
  }

  tierGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.tier-card');
    if (!card) return;
    tierGrid.querySelectorAll('.tier-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    state.selectedTier = card.getAttribute('data-tier') || 'TREMENDOUS READER';
    state.selectedPrice = card.getAttribute('data-price') || '0';
    subscribeSuccess.classList.remove('visible');
    syncDonateFormUI();
  });

  subscribeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = subscribeEmail.value.trim();
    if (!email) return;
    const price = Number(state.selectedPrice || 0);

    if (price > 0 && donateAckCheck && !donateAckCheck.checked) {
      showToast('PLEASE CHECK THE DISCLAIMER BOX FIRST!');
      return;
    }

    const checkoutUrl = DONATION_LINKS[String(price)];
    if (price > 0 && checkoutUrl) {
      window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
    }

    if (price === 0) {
      subscribeSuccess.textContent = `★ WELCOME ABOARD, ${email.toUpperCase()}! You are enrolled in ${state.selectedTier} ($0 forever). You get all 42 daily satire stories—and zero yachts!`;
      showToast('SUBSCRIBED FOR $0 — VERY GENEROUS!');
    } else if (checkoutUrl) {
      subscribeSuccess.textContent = `💛 THANK YOU, ${email.toUpperCase()}! Opening your $${price} ${state.selectedTier} donation link. Reminder: 100% voluntary tip—zero golden escalators or yachts will be shipped!`;
      showToast(`OPENING $${price} DONATION LINK!`);
    } else {
      subscribeSuccess.textContent = `💛 THANK YOU, ${email.toUpperCase()}! Your $${price} ${state.selectedTier} pledge is logged in our imaginary solid-gold ledger—and NO money was charged yet (our real payment link isn't hooked up yet). As promised in the disclaimer, you will receive 0 yachts, 0 moon rights, and 104% of our eternal gratitude!`;
      showToast(`$${price} PLEDGE LOGGED — $0 CHARGED!`);
    }

    subscribeSuccess.classList.add('visible');
    subscribeEmail.value = '';
  });

  syncDonateFormUI();

  // Modal close handlers
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  function applyEditionPayload(payload, dateKeyOverride) {
    if (!payload || !Array.isArray(payload.articles) || payload.articles.length === 0) return;
    if (payload.edition) edition = payload.edition;
    if (Array.isArray(payload.categories) && payload.categories.length) categories = payload.categories;
    if (Array.isArray(payload.ticker) && payload.ticker.length) tickerItems = payload.ticker;
    articles = payload.articles;
    if (payload.generatorParts) generatorParts = payload.generatorParts;

    state.activeDateKey = dateKeyOverride || (edition && edition.dateKey) || state.activeDateKey;
    state.searchQuery = '';
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');

    renderDateline();
    renderTicker();
    renderCategoryTabs();
    renderArticles();
    renderArchiveControls();
    generateHeadline();
  }

  function renderArchiveControls() {
    if (!editionSelect) return;

    const list =
      archiveEditions.length > 0
        ? archiveEditions
        : [
            {
              dateKey: state.activeDateKey || 'latest',
              dateLabel: (edition && edition.dateLabel) || 'TODAY\'S EDITION',
              dateShort: (edition && edition.dateShort) || 'TODAY',
              totalArticles: articles.length,
              leadHeadline: (articles[0] && articles[0].headline) || '',
              file: './articles.json'
            }
          ];

    const currentIdx = Math.max(
      0,
      list.findIndex((e) => e.dateKey === state.activeDateKey)
    );
    const activeEntry = list[currentIdx] || list[0];

    editionSelect.innerHTML = list
      .map((entry, idx) => {
        const tag = idx === 0 ? '★ LATEST — ' : 'ARCHIVE — ';
        const selected = entry.dateKey === activeEntry.dateKey ? 'selected' : '';
        return `<option value="${escapeHtml(entry.dateKey)}" ${selected}>${tag}${escapeHtml(entry.dateLabel)} (${entry.totalArticles})</option>`;
      })
      .join('');

    if (prevEditionBtn) prevEditionBtn.disabled = currentIdx >= list.length - 1;
    if (nextEditionBtn) nextEditionBtn.disabled = currentIdx <= 0;

    // Show notice banner when viewing an older archived day
    if (archiveNoticeHost) {
      if (currentIdx > 0 && list.length > 1) {
        archiveNoticeHost.innerHTML = `
          <div class="archive-notice">
            <div>
              <strong>📜 VIEWING PAST EDITION: ${escapeHtml(activeEntry.dateLabel)}</strong>
              &nbsp;— Showing all ${activeEntry.totalArticles} archived stories from this day.
            </div>
            <button type="button" class="btn-primary" id="returnTodayBtn">RETURN TO TODAY'S EDITION →</button>
          </div>
        `;
        const returnBtn = document.getElementById('returnTodayBtn');
        if (returnBtn) {
          returnBtn.addEventListener('click', () => loadEditionByDateKey(list[0].dateKey));
        }
      } else {
        archiveNoticeHost.innerHTML = '';
      }
    }

    // Render Past Editions modal list
    if (archiveListEl) {
      archiveListEl.innerHTML = list
        .map((entry, idx) => {
          const isCurrent = entry.dateKey === activeEntry.dateKey;
          const badge = idx === 0 ? '<span class="archive-item-badge archive-item-badge--latest">LATEST EDITION</span>' : `<span class="archive-item-badge">${entry.totalArticles} STORIES</span>`;
          return `
            <button type="button" class="archive-item ${isCurrent ? 'active' : ''}" data-edition-key="${escapeHtml(entry.dateKey)}">
              <span class="archive-item-top">
                <span class="archive-item-date">${escapeHtml(entry.dateLabel)}</span>
                ${badge}
              </span>
              ${entry.leadHeadline ? `<span class="archive-item-lead">${escapeHtml(entry.leadHeadline)}</span>` : ''}
            </button>
          `;
        })
        .join('');
    }
  }

  async function loadEditionByDateKey(dateKey) {
    if (!dateKey || window.location.protocol === 'file:') return;
    const entry = archiveEditions.find((e) => e.dateKey === dateKey);
    const targetUrl = entry ? `${entry.file}?t=${Date.now()}` : `./editions/${encodeURIComponent(dateKey)}.json?t=${Date.now()}`;

    try {
      const res = await fetch(targetUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      applyEditionPayload(payload, dateKey);

      // Update shareable URL query parameter cleanly without reloading page
      try {
        const url = new URL(window.location.href);
        if (archiveEditions[0] && dateKey === archiveEditions[0].dateKey) {
          url.searchParams.delete('edition');
        } else {
          url.searchParams.set('edition', dateKey);
        }
        window.history.replaceState({}, '', url.toString());
      } catch (_) {
        // Ignore history API restrictions
      }

      closeAllModals();
      showToast(`LOADED EDITION: ${payload.edition?.dateShort || dateKey}`);
    } catch (_) {
      showToast('COULD NOT LOAD THAT ARCHIVED EDITION');
    }
  }

  async function loadArchiveAndLatestEdition() {
    if (window.location.protocol === 'file:') {
      renderArchiveControls();
      return;
    }

    // 1. Load editions/index.json manifest
    try {
      const idxRes = await fetch(`./editions/index.json?t=${Date.now()}`, { cache: 'no-store' });
      if (idxRes.ok) {
        const parsed = await idxRes.json();
        if (Array.isArray(parsed) && parsed.length > 0) {
          archiveEditions = parsed;
          state.latestDateKey = parsed[0].dateKey;
        }
      }
    } catch (_) {
      // Fall back to single current edition
    }

    const urlParams = new URLSearchParams(window.location.search);
    const requestedKey = urlParams.get('edition');
    const requestedArticleId = urlParams.get('article');

    const maybeOpenDeepLinkedArticle = () => {
      if (!requestedArticleId) return;
      const target = articles.find((a) => a.id === requestedArticleId);
      if (target) {
        if (target.category && state.activeCategory !== target.category) {
          state.activeCategory = target.category;
          renderCategoryTabs();
          renderArticles();
        }
        openArticleModal(target.id);
      }
    };

    if (requestedKey && archiveEditions.some((e) => e.dateKey === requestedKey)) {
      await loadEditionByDateKey(requestedKey);
      maybeOpenDeepLinkedArticle();
      return;
    }

    // 2. Fetch cache-busted latest articles.json so daily refreshes show immediately
    try {
      const res = await fetch(`./articles.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const payload = await res.json();
        const currentStamp = edition && edition.generatedAt;
        const freshStamp = payload?.edition?.generatedAt;
        if (payload && Array.isArray(payload.articles) && payload.articles.length > 0 && freshStamp !== currentStamp) {
          applyEditionPayload(payload, payload.edition?.dateKey);
          maybeOpenDeepLinkedArticle();
          return;
        }
      }
    } catch (_) {
      // Keep bundled articles.js
    }

    renderArchiveControls();
    maybeOpenDeepLinkedArticle();
  }

  // Edition archive UI events
  if (editionSelect) {
    editionSelect.addEventListener('change', () => {
      loadEditionByDateKey(editionSelect.value);
    });
  }

  if (prevEditionBtn) {
    prevEditionBtn.addEventListener('click', () => {
      const idx = archiveEditions.findIndex((e) => e.dateKey === state.activeDateKey);
      if (idx >= 0 && idx < archiveEditions.length - 1) {
        loadEditionByDateKey(archiveEditions[idx + 1].dateKey);
      }
    });
  }

  if (nextEditionBtn) {
    nextEditionBtn.addEventListener('click', () => {
      const idx = archiveEditions.findIndex((e) => e.dateKey === state.activeDateKey);
      if (idx > 0) {
        loadEditionByDateKey(archiveEditions[idx - 1].dateKey);
      }
    });
  }

  if (archiveListEl) {
    archiveListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-edition-key]');
      if (btn) loadEditionByDateKey(btn.getAttribute('data-edition-key'));
    });
  }

  // ========================================================================
  // Fake Broadsheet Classifieds & Daily Satire Horoscopes
  // ========================================================================

  const classifiedsGrid = document.getElementById('classifiedsGrid');
  const shuffleAdsBtn = document.getElementById('shuffleAdsBtn');
  const zodiacGrid = document.getElementById('zodiacGrid');
  const horoscopeCard = document.getElementById('horoscopeCard');
  const randomSignBtn = document.getElementById('randomSignBtn');

  const FAKE_CLASSIFIEDS = [
    {
      cat: 'FOR SALE',
      price: '$499.95',
      title: 'Gently Used 4-Foot Solid-Gold Ribbon-Cutting Scissors',
      copy: 'Perfect for distracting reporters whenever a quarterly report looks slightly terrifying. Cuts satin ribbon cleanly; cannot cut federal deficits.',
      fineprint: 'Ribbon & cheering interns sold separately.',
      cta: 'CLIP COUPON ✂️',
      toast: '✂️ COUPON CLIPPED! (Zero giant scissors will be mailed to your house.)'
    },
    {
      cat: 'NOW HIRING',
      price: 'COMPETITIVE*',
      title: 'Emergency Wall Street Monitor Flipper (Night Shift)',
      copy: 'Must be able to unscrew and rotate 27-inch trading displays 180 degrees in under 9 seconds whenever tech stocks dip 1.2%.',
      fineprint: '*Paid exclusively in bullish vibes and chamomile tea.',
      cta: 'APPLY IMMEDIATELY',
      toast: '💼 APPLICATION ACCEPTED! Please bring your own Phillips screwdriver.'
    },
    {
      cat: 'LOST & FOUND',
      price: 'REWARD: 1 STAR',
      title: '14-Pound Ceremonial Policy Binder (380 Blank Pages)',
      copy: 'Last seen being waved dramatically on C-SPAN during a 6-minute subcommittee speech. Contains zero policy text and one glossy headshot.',
      fineprint: 'No questions asked. Seriously, please stop asking questions.',
      cta: 'CLAIM REWARD',
      toast: '📁 BINDER RETURNED! Your invisible gold star has been credited.'
    },
    {
      cat: 'MIRACLE TONIC',
      price: '$0.00 (FAKE)',
      title: 'Dr. Clearsky’s "100% Sunshine" Anti-Blizzard Spray',
      copy: 'One spritz onto your living-room blinds instantly upgrades any 24-inch snowstorm into championship beach weather—as long as you never look outside.',
      fineprint: 'Not FDA evaluated. Does not actually shovel driveways.',
      cta: 'ORDER NOW',
      toast: '☀️ ORDER DENIED — IT IS ALREADY 104% SUNNY IN OUR HEARTS!'
    },
    {
      cat: 'CONSULTING',
      price: '$18 MILLION',
      title: 'Need Someone To Confirm What Your Neighbor Already Knew?',
      copy: 'Our elite Beltway firm will spend 6 months producing a 94-slide deck recommending "synergy," "agility," and "forming a second committee."',
      fineprint: 'Color charts without labeled axes included at no extra cost.',
      cta: 'BOOK SYNERGY',
      toast: '📊 INVOICE SENT FOR $18,000,000 (PAYABLE IN IMAGINARY CHECKS)!'
    },
    {
      cat: 'REAL ESTATE',
      price: 'BEST OFFER',
      title: 'Prime Podium Space — Slightly Haunted By Unanswered Questions',
      copy: 'Sturdy mahogany lectern complete with 9 working microphones and a hidden trapdoor for pivoting smoothly to unrelated talking points.',
      fineprint: 'Zoning approved for maximum volume.',
      cta: 'SCHEDULE TOUR',
      toast: '🎙️ PODIUM RESERVED! Practice saying "frankly, tremendous" twice daily.'
    },
    {
      cat: 'TECH STARTUP',
      price: '$49 / MO*',
      title: 'AI Chatbot That Hallucinates 1842 Supreme Court Cases On Demand',
      copy: 'Disrupt your afternoon meetings with a sleek Silicon Valley assistant that agrees with everything you say while inventing fictional senators.',
      fineprint: '*Known catastrophic bugs scheduled for mythical patch v2.4.',
      cta: 'JOIN WAITLIST',
      toast: '🤖 YOU ARE #104,000 ON THE WAITLIST FOR V2.4!'
    },
    {
      cat: 'PERSONAL AD',
      price: 'FREE',
      title: 'Seeking Anonymous Source To Quote My Own Newsletter',
      copy: 'Experienced Beltway insider looking for another unnamed official familiar with the matter so we can cite each other in a closed loop before noon.',
      fineprint: 'Must enjoy whispering dramatically near marble elevators.',
      cta: 'LEAK ANONYMOUSLY',
      toast: '🕵️ ANONYMOUS SOURCE CONFIRMS NOBODY IS FAMILIAR WITH THE MATTER!'
    }
  ];

  const SATIRE_HOROSCOPES = [
    {
      sign: 'Aries',
      symbol: '♈',
      dates: 'MAR 21 – APR 19',
      forecast: 'Mars enters your House of Unsolicited Confidence today, inspiring you to declare total victory over a chore you have not technically started yet. If anyone checks your work before lunch, boldly accuse them of having low-energy expectations.',
      buzzword: 'Bold Momentum',
      avoid: 'Reading past page one',
      move: 'Schedule a victory lap at 9:15 AM'
    },
    {
      sign: 'Taurus',
      symbol: '♉',
      dates: 'APR 20 – MAY 20',
      forecast: 'Venus urges you to guard your grocery budget like a medieval fortress while cable economists insist eggs are merely experiencing "vibrant character-building." Stand firm, clip two coupons, and refuse to finance a sandwich in four installments.',
      buzzword: 'Household Elasticity',
      avoid: '$24 airport pretzels',
      move: 'Politely ignore financial hot takes'
    },
    {
      sign: 'Gemini',
      symbol: '♊',
      dates: 'MAY 21 – JUN 20',
      forecast: 'Mercury splits your afternoon cleanly in two: half of you wants calm peace and quiet, while the other half is ready to launch a 12-part podcast dissecting a single awkward email. Compromise by muting six shouting panelists before dinner.',
      buzzword: 'Nuanced Pivot',
      avoid: 'Hitting Reply All',
      move: 'Take a 10-minute break from scrolling'
    },
    {
      sign: 'Cancer',
      symbol: '♋',
      dates: 'JUN 21 – JUL 22',
      forecast: 'The Moon aligns directly with your comfort zone, confirming that wearing a cozy hoodie while ignoring overly dramatic local weather alerts is the wisest move of the week. Let TV meteorologists shout at the wind without you.',
      buzzword: 'Strategic Coziness',
      avoid: 'Checking radar every 4 minutes',
      move: 'Brew a second mug of coffee'
    },
    {
      sign: 'Leo',
      symbol: '♌',
      dates: 'JUL 23 – AUG 22',
      forecast: 'The Sun shines directly onto your imaginary gold podium today, making you 104% unstoppable in any conference room where you control the thermostat. Accept at least one completely self-nominated trophy before 5 PM.',
      buzzword: 'Historic Excellence',
      avoid: 'Modest adjectives',
      move: 'Enter every room like a keynote speaker'
    },
    {
      sign: 'Virgo',
      symbol: '♍',
      dates: 'AUG 23 – SEP 22',
      forecast: 'Your sharp eye will spot three glaring flaws in somebody else’s 42-slide PowerPoint deck before the projector even warms up. Smile serenely, sip your tea, and watch them call your questions "constructive alignment."',
      buzzword: 'Proactive Audit',
      avoid: 'Fixing messes you didn’t cause',
      move: 'Keep receipts in a labeled folder'
    },
    {
      sign: 'Libra',
      symbol: '♎',
      dates: 'SEP 23 – OCT 22',
      forecast: 'Diplomatic Venus blesses you with elite summit energy—meaning you can smile warmly across a table while quietly arranging Plan B under the napkin. Keep your statements artfully vague and your dessert plate well-defended.',
      buzzword: 'Candid Dialogue',
      avoid: 'Signing binding lunch commitments',
      move: 'Form an exploratory snack committee'
    },
    {
      sign: 'Scorpio',
      symbol: '♏',
      dates: 'OCT 23 – NOV 21',
      forecast: 'Pluto sharpens your sarcasm radar to laboratory grade today. Within four seconds of hearing corporate jargon like "right-sizing bandwidth," you will translate it straight into plain English and earn silent applause from coworkers.',
      buzzword: 'Radical Clarity',
      avoid: 'Motivational break-room posters',
      move: 'Deliver one devastatingly calm eyebrow raise'
    },
    {
      sign: 'Sagittarius',
      symbol: '♐',
      dates: 'NOV 22 – DEC 21',
      forecast: 'Jupiter fuels your urge to escape the circus for a tropical working retreat—strictly business, of course, zero vacation involved. Just remember to bring one ceremonial folder so nobody confuses poolside lounging with leisure.',
      buzzword: 'Working Retreat',
      avoid: 'Airport Gate 14B',
      move: 'Pack sunglasses regardless of snow'
    },
    {
      sign: 'Capricorn',
      symbol: '♑',
      dates: 'DEC 22 – JAN 19',
      forecast: 'Saturn salutes your heroic discipline as you remain the sole adult actually reading the fine print while everyone else waves unlabeled bar charts. Reward yourself with something wildly practical—and zero subscription fees.',
      buzzword: 'Fiscal Realism',
      avoid: '$49/month AI toasters',
      move: 'Finish early and enjoy the quiet'
    },
    {
      sign: 'Aquarius',
      symbol: '♒',
      dates: 'JAN 20 – FEB 18',
      forecast: 'Uranus sparks a delightfully bizarre plot twist before 3 PM that looks suspiciously like a rejected sitcom script. Instead of panicking, add it straight to your laminated 2026 headline bingo card and laugh.',
      buzzword: 'Peak 2026',
      avoid: 'Trying to make it make sense',
      move: 'Share the weirdest headline with a friend'
    },
    {
      sign: 'Pisces',
      symbol: '♓',
      dates: 'FEB 19 – MAR 20',
      forecast: 'Neptune wraps your afternoon in dreamy creative vibes—perfect for inventing a glorious excuse to skip an unnecessary meeting that easily could have been a two-line text. Protect your peace and guard the remote.',
      buzzword: 'Aspirational Vibes',
      avoid: '45-minute robot hold music',
      move: 'Decline one calendar invite heroically'
    }
  ];

  let classifiedOffset = 0;
  let activeSignIdx = new Date().getMonth();

  function renderClassifieds() {
    if (!classifiedsGrid) return;
    const shown = [];
    for (let i = 0; i < 4; i++) {
      shown.push(FAKE_CLASSIFIEDS[(classifiedOffset + i) % FAKE_CLASSIFIEDS.length]);
    }

    classifiedsGrid.innerHTML = shown
      .map(
        (ad, i) => `
          <article class="classified-ad">
            <div class="classified-tag-row">
              <span class="classified-cat">${escapeHtml(ad.cat)}</span>
              <span class="classified-price">${escapeHtml(ad.price)}</span>
            </div>
            <h3 class="classified-title">${escapeHtml(ad.title)}</h3>
            <p class="classified-copy">${escapeHtml(ad.copy)}</p>
            <p class="classified-fineprint">${escapeHtml(ad.fineprint)}</p>
            <button type="button" class="classified-cta" data-ad-idx="${(classifiedOffset + i) % FAKE_CLASSIFIEDS.length}">
              ${escapeHtml(ad.cta)}
            </button>
          </article>
        `
      )
      .join('');
  }

  function renderHoroscopes() {
    if (!zodiacGrid || !horoscopeCard) return;

    zodiacGrid.innerHTML = SATIRE_HOROSCOPES.map(
      (h, idx) => `
        <button
          type="button"
          class="zodiac-btn ${idx === activeSignIdx ? 'active' : ''}"
          data-sign-idx="${idx}"
          role="tab"
          aria-selected="${idx === activeSignIdx}"
        >
          <span aria-hidden="true">${h.symbol}</span>
          <span>${escapeHtml(h.sign)}</span>
        </button>
      `
    ).join('');

    const current = SATIRE_HOROSCOPES[activeSignIdx] || SATIRE_HOROSCOPES[0];
    horoscopeCard.innerHTML = `
      <div class="horoscope-card-top">
        <h3 class="horoscope-sign-title">${current.symbol} ${escapeHtml(current.sign.toUpperCase())} — TODAY'S TREMENDOUS OUTLOOK</h3>
        <span class="horoscope-dates">${escapeHtml(current.dates)} &bull; SARCASM COMPATIBILITY: 104%</span>
      </div>
      <p class="horoscope-forecast">${escapeHtml(current.forecast)}</p>
      <div class="horoscope-meta-grid">
        <div class="horoscope-meta-pill">
          <strong>★ Lucky Buzzword</strong>
          ${escapeHtml(current.buzzword)}
        </div>
        <div class="horoscope-meta-pill">
          <strong>⚠️ Avoid Today</strong>
          ${escapeHtml(current.avoid)}
        </div>
        <div class="horoscope-meta-pill">
          <strong>🏆 Power Move</strong>
          ${escapeHtml(current.move)}
        </div>
      </div>
    `;
  }

  if (shuffleAdsBtn) {
    shuffleAdsBtn.addEventListener('click', () => {
      classifiedOffset = (classifiedOffset + 4) % FAKE_CLASSIFIEDS.length;
      renderClassifieds();
      showToast('✂️ FRESH BATCH OF 100% FAKE CLASSIFIEDS PRINTED!');
    });
  }

  if (classifiedsGrid) {
    classifiedsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ad-idx]');
      if (!btn) return;
      const ad = FAKE_CLASSIFIEDS[Number(btn.getAttribute('data-ad-idx'))];
      if (ad) showToast(ad.toast);
    });
  }

  if (zodiacGrid) {
    zodiacGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sign-idx]');
      if (!btn) return;
      activeSignIdx = Number(btn.getAttribute('data-sign-idx')) || 0;
      renderHoroscopes();
    });
  }

  if (randomSignBtn) {
    randomSignBtn.addEventListener('click', () => {
      activeSignIdx = (activeSignIdx + 1 + Math.floor(Math.random() * 10)) % SATIRE_HOROSCOPES.length;
      renderHoroscopes();
      showToast(`🔮 COSMIC SPIN LANDED ON ${SATIRE_HOROSCOPES[activeSignIdx].sign.toUpperCase()}!`);
    });
  }

  /* ==================== DAILY EDITORIAL CARTOON & CAPTION CONTEST ==================== */
  const EDITORIAL_CARTOONS = [
    {
      id: 'emergency-podium',
      editionTag: 'CARTOON #104 • BRIEFING DESK',
      title: 'Everything Is Under Historic Control',
      image: './images/cartoons/emergency-podium.jpg',
      alt: 'Editorial cartoon of panicked bureaucrats wheeling a golden podium in front of a burning trash can and flying papers while a smiling spokesperson points at an unlabeled green upward arrow.',
      note: 'Our press-room sketch artist captured the exact millisecond an emergency podium was deployed to block cameras from noticing the ambient indoor campfire.',
      officialCaption: '“As you can plainly see from this completely unlabeled green arrow, our minor paperwork warmth is trending 104% upward!”',
      finalists: [
        {
          text: '“Please ignore the desk fire—that is simply our new bipartisan heating initiative.”',
          author: 'M. Vance • Arlington, VA',
        },
        {
          text: '“Bring out the shinier podium! The regular mahogany one isn’t distracting enough!”',
          author: 'R. Kowalski • Chicago, IL',
        },
      ],
      baseReactions: { laugh: 412, eyeroll: 189, frame: 94 },
    },
    {
      id: 'monitor-flip',
      editionTag: 'CARTOON #105 • WALL STREET DESK',
      title: 'Innovative Q4 Chart Engineering',
      image: './images/cartoons/monitor-flip.jpg',
      alt: 'Editorial cartoon of two ecstatic Wall Street analysts on stepladders bolting a financial monitor upside down so a jagged red chart line points steeply upward while a stunned intern holds coffee.',
      note: 'After three grueling minutes of macroeconomic analysis, senior analysts discovered a bold new Phillips screwdriver strategy to restore bull-market momentum.',
      officialCaption: '“Relax, kid—once we bolt the TV upside down, the quarterly crash becomes a historic vertical rally!”',
      finalists: [
        {
          text: '“Don’t plug it back in yet—the unplugged screen is outperforming our crypto fund.”',
          author: 'D. Patel • Jersey City, NJ',
        },
        {
          text: '“Wait until the board sees what happens when we tilt the monitor sideways for ‘flat inflation’.”',
          author: 'S. Holloway • Austin, TX',
        },
      ],
      baseReactions: { laugh: 528, eyeroll: 142, frame: 131 },
    },
    {
      id: 'sunny-forecast',
      editionTag: 'CARTOON #106 • METEOROLOGY DESK',
      title: '100% Certified Beach Weather',
      image: './images/cartoons/sunny-forecast.jpg',
      alt: 'Editorial cartoon of a grinning weatherman in sunglasses and a Hawaiian shirt buried waist-deep in snow holding a cardboard smiling sun while two deadpan penguins in scarves hold umbrellas.',
      note: 'Our Senior Sunshine Correspondent filed this live report from the middle of a Category-5 blizzard after declining to acknowledge the existence of winter.',
      officialCaption: '“Folks, don’t listen to the biased penguins—this is officially the warmest, sunniest blizzard in American history!”',
      finalists: [
        {
          text: '“Bring sunscreen! The frostbite glare off these snowdrifts is practically tropical!”',
          author: 'K. Lindqvist • Minneapolis, MN',
        },
        {
          text: '“Even the penguins brought umbrellas, which proves our cardboard sun is doing tremendous work.”',
          author: 'T. Morales • Denver, CO',
        },
      ],
      baseReactions: { laugh: 486, eyeroll: 164, frame: 118 },
    },
    {
      id: 'ribbon-cutting',
      editionTag: 'CARTOON #107 • INFRASTRUCTURE DESK',
      title: 'A Monumental Civic Milestone',
      image: './images/cartoons/ribbon-cutting.jpg',
      alt: 'Editorial cartoon of three pompous top-hatted officials wielding giant six-foot golden scissors to cut a red ribbon over a tiny pothole and traffic cone while press photographers snap pictures.',
      note: 'Following a 14-month feasibility committee and a $2.4 million ceremonial scissors procurement, officials proudly unveiled an orange plastic cone.',
      officialCaption: '“After six studies and three subcommittees, we are proud to officially inaugurate this historic medium-sized pothole!”',
      finalists: [
        {
          text: '“Next Tuesday we return with even bigger scissors to announce a task force about filling it.”',
          author: 'L. Jenkins • Boston, MA',
        },
        {
          text: '“Smile for the flashbulbs, gentlemen—the traffic cone only took four legislative sessions!”',
          author: 'A. Chen • Seattle, WA',
        },
      ],
      baseReactions: { laugh: 395, eyeroll: 221, frame: 109 },
    },
  ];

  const cartoonImageEl = document.getElementById('cartoonImage');
  const cartoonCaptionBadgeEl = document.getElementById('cartoonCaptionBadge');
  const cartoonDisplayedCaptionEl = document.getElementById('cartoonDisplayedCaption');
  const cartoonEditionTagEl = document.getElementById('cartoonEditionTag');
  const cartoonTitleEl = document.getElementById('cartoonTitle');
  const cartoonNoteEl = document.getElementById('cartoonNote');
  const cartoonReactionsEl = document.getElementById('cartoonReactions');
  const cartoonCounterPillEl = document.getElementById('cartoonCounterPill');
  const cartoonThumbsEl = document.getElementById('cartoonThumbs');
  const prevCartoonBtn = document.getElementById('prevCartoonBtn');
  const nextCartoonBtn = document.getElementById('nextCartoonBtn');
  const captionContestForm = document.getElementById('captionContestForm');
  const captionInput = document.getElementById('captionInput');
  const resetCaptionBtn = document.getElementById('resetCaptionBtn');
  const captionFinalistsEl = document.getElementById('captionFinalists');

  let activeCartoonIdx = 0;
  let cartoonCaptionState = {};
  let cartoonReactionState = {};

  try {
    cartoonCaptionState = JSON.parse(localStorage.getItem('ttt_cartoon_captions_v1') || '{}') || {};
    cartoonReactionState = JSON.parse(localStorage.getItem('ttt_cartoon_reactions_v1') || '{}') || {};
  } catch (_) {
    cartoonCaptionState = {};
    cartoonReactionState = {};
  }

  function saveCartoonStorage() {
    try {
      localStorage.setItem('ttt_cartoon_captions_v1', JSON.stringify(cartoonCaptionState));
      localStorage.setItem('ttt_cartoon_reactions_v1', JSON.stringify(cartoonReactionState));
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function renderCartoon() {
    if (!cartoonImageEl || !cartoonDisplayedCaptionEl) return;

    const cartoon = EDITORIAL_CARTOONS[activeCartoonIdx] || EDITORIAL_CARTOONS[0];
    const savedCaption = cartoonCaptionState[cartoon.id] || null;
    const activeCaptionText = savedCaption ? savedCaption.text : cartoon.officialCaption;
    const activeCaptionSource = savedCaption ? savedCaption.source : 'official';

    cartoonImageEl.src = cartoon.image;
    cartoonImageEl.alt = cartoon.alt;
    cartoonDisplayedCaptionEl.textContent = activeCaptionText;

    if (cartoonCaptionBadgeEl) {
      if (activeCaptionSource === 'user') {
        cartoonCaptionBadgeEl.textContent = '★ YOUR CONTEST CAPTION ★';
        cartoonCaptionBadgeEl.classList.add('is-custom');
      } else if (activeCaptionSource === 'finalist') {
        cartoonCaptionBadgeEl.textContent = `★ READER FINALIST (${savedCaption.author}) ★`;
        cartoonCaptionBadgeEl.classList.add('is-custom');
      } else {
        cartoonCaptionBadgeEl.textContent = 'OFFICIAL CARTOONIST CAPTION';
        cartoonCaptionBadgeEl.classList.remove('is-custom');
      }
    }

    if (cartoonEditionTagEl) cartoonEditionTagEl.textContent = cartoon.editionTag;
    if (cartoonTitleEl) cartoonTitleEl.textContent = cartoon.title;
    if (cartoonNoteEl) cartoonNoteEl.textContent = cartoon.note;
    if (cartoonCounterPillEl) {
      cartoonCounterPillEl.textContent = `CARTOON ${activeCartoonIdx + 1} OF ${EDITORIAL_CARTOONS.length}`;
    }

    if (cartoonReactionsEl) {
      const userReacts = cartoonReactionState[cartoon.id] || {};
      const buttons = [
        { key: 'laugh', label: '😂 LAUGH', count: cartoon.baseReactions.laugh + (userReacts.laugh ? 1 : 0) },
        { key: 'eyeroll', label: '🙄 EYE-ROLL', count: cartoon.baseReactions.eyeroll + (userReacts.eyeroll ? 1 : 0) },
        { key: 'frame', label: '🏆 FRAME THIS', count: cartoon.baseReactions.frame + (userReacts.frame ? 1 : 0) },
      ];
      cartoonReactionsEl.innerHTML = buttons
        .map(
          (b) => `
            <button
              type="button"
              class="cartoon-react-btn ${userReacts[b.key] ? 'reacted' : ''}"
              data-cartoon-react="${b.key}"
              aria-pressed="${Boolean(userReacts[b.key])}"
            >
              <span>${b.label}</span>
              <span>(${b.count})</span>
            </button>
          `
        )
        .join('');
    }

    if (captionFinalistsEl) {
      captionFinalistsEl.innerHTML = `
        <span class="caption-finalists-label">🏆 CLICK A READER FINALIST TO TEST UNDER THIS CARTOON:</span>
        <div class="caption-finalist-list">
          ${cartoon.finalists
            .map(
              (f, idx) => `
                <button
                  type="button"
                  class="caption-finalist-btn ${savedCaption && savedCaption.source === 'finalist' && savedCaption.text === f.text ? 'active' : ''}"
                  data-finalist-idx="${idx}"
                >
                  ${escapeHtml(f.text)}
                  <span class="caption-finalist-author">— ${escapeHtml(f.author)}</span>
                </button>
              `
            )
            .join('')}
        </div>
      `;
    }

    if (cartoonThumbsEl) {
      cartoonThumbsEl.innerHTML = EDITORIAL_CARTOONS.map(
        (c, idx) => `
          <button
            type="button"
            class="cartoon-thumb-btn ${idx === activeCartoonIdx ? 'active' : ''}"
            data-cartoon-idx="${idx}"
            role="tab"
            aria-selected="${idx === activeCartoonIdx}"
          >
            <img class="cartoon-thumb-img" src="${c.image}" alt="" loading="lazy" />
            <span class="cartoon-thumb-title">${idx + 1}. ${escapeHtml(c.title)}</span>
          </button>
        `
      ).join('');
    }
  }

  if (prevCartoonBtn) {
    prevCartoonBtn.addEventListener('click', () => {
      activeCartoonIdx = (activeCartoonIdx - 1 + EDITORIAL_CARTOONS.length) % EDITORIAL_CARTOONS.length;
      renderCartoon();
    });
  }

  if (nextCartoonBtn) {
    nextCartoonBtn.addEventListener('click', () => {
      activeCartoonIdx = (activeCartoonIdx + 1) % EDITORIAL_CARTOONS.length;
      renderCartoon();
    });
  }

  if (cartoonThumbsEl) {
    cartoonThumbsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cartoon-idx]');
      if (!btn) return;
      activeCartoonIdx = Number(btn.getAttribute('data-cartoon-idx')) || 0;
      renderCartoon();
    });
  }

  if (cartoonReactionsEl) {
    cartoonReactionsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cartoon-react]');
      if (!btn) return;
      const key = btn.getAttribute('data-cartoon-react');
      const cartoon = EDITORIAL_CARTOONS[activeCartoonIdx];
      if (!cartoon || !key) return;
      const current = cartoonReactionState[cartoon.id] || {};
      current[key] = !current[key];
      cartoonReactionState[cartoon.id] = current;
      saveCartoonStorage();
      renderCartoon();
      const toastMap = {
        laugh: current[key] ? '😂 LAUGH RECORDED BY THE COMEDY AUDITORS!' : 'LAUGH WITHDRAWN.',
        eyeroll: current[key] ? '🙄 HISTORIC EYE-ROLL LOGGED IN THE ARCHIVES!' : 'EYE-ROLL WITHDRAWN.',
        frame: current[key] ? '🏆 ADDED TO THE GOLD-PLATED HALL OF CARTOONS!' : 'REMOVED FROM FRAME.',
      };
      showToast(toastMap[key] || 'REACTION UPDATED!');
    });
  }

  if (captionContestForm && captionInput) {
    captionContestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = captionInput.value.trim();
      if (!raw) return;
      const formatted = /^[“"']/.test(raw) ? raw : `“${raw}”`;
      const cartoon = EDITORIAL_CARTOONS[activeCartoonIdx];
      cartoonCaptionState[cartoon.id] = {
        source: 'user',
        text: formatted,
      };
      saveCartoonStorage();
      captionInput.value = '';
      renderCartoon();
      showToast('✍️ YOUR CAPTION IS NOW PRINTED IN THE SUNDAY EDITION!');
    });
  }

  if (resetCaptionBtn) {
    resetCaptionBtn.addEventListener('click', () => {
      const cartoon = EDITORIAL_CARTOONS[activeCartoonIdx];
      delete cartoonCaptionState[cartoon.id];
      saveCartoonStorage();
      renderCartoon();
      showToast('🎨 RESTORED OFFICIAL CARTOONIST CAPTION!');
    });
  }

  if (captionFinalistsEl) {
    captionFinalistsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-finalist-idx]');
      if (!btn) return;
      const cartoon = EDITORIAL_CARTOONS[activeCartoonIdx];
      const finalist = cartoon && cartoon.finalists[Number(btn.getAttribute('data-finalist-idx'))];
      if (!finalist) return;
      cartoonCaptionState[cartoon.id] = {
        source: 'finalist',
        text: finalist.text,
        author: finalist.author,
      };
      saveCartoonStorage();
      renderCartoon();
      showToast(`🏆 PREVIEWING FINALIST CAPTION BY ${finalist.author.toUpperCase()}!`);
    });
  }

  // Support deep-linking to a section (?category=...) or modal (?modal=...) from awards.html
  try {
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category');
    if (initialCat && categories.some((c) => c.id === initialCat)) {
      state.activeCategory = initialCat;
    }
    const initialModal = params.get('modal');
    if (initialModal && ['archiveModal', 'legalModal', 'aboutModal', 'subscribeModal'].includes(initialModal)) {
      setTimeout(() => openModal(initialModal), 60);
    }
  } catch (_) {
    // Ignore URLSearchParams errors
  }

  // Initial render
  renderDateline();
  renderTicker();
  renderCategoryTabs();
  renderArticles();
  renderCartoon();
  renderClassifieds();
  renderHoroscopes();
  renderPoll();
  generateHeadline();
  renderArchiveControls();
  loadArchiveAndLatestEdition();
})();
