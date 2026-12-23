// ============================================================================
// THE TREMENDOUS TIMES — Interactive Frontend Controller
// ============================================================================

(function () {
  let categories = window.TREMENDOUS_CATEGORIES || [];
  let articles = window.TREMENDOUS_ARTICLES || [];
  let tickerItems = window.TREMENDOUS_TICKER || [];
  let dailyQuiz = Array.isArray(window.TREMENDOUS_QUIZ) ? window.TREMENDOUS_QUIZ : [];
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

  let pushedModalHistory = false;
  let ignoreNextPopstate = false;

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

  function openArticleModal(articleId, opts = {}) {
    const article = articles.find((a) => a.id === articleId);
    if (!article) return;

    const modalEl = document.getElementById('articleModal');
    const alreadyOpen = Boolean(modalEl && modalEl.classList.contains('open'));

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
      ? `<div class="reader-news-peg"><strong>🗞️ Satirizing Today's Real U.S. News:</strong> ${escapeHtml(article.newsPeg)}${pegSourceLink}</div>`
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
    if (!opts.fromPopstate) {
      const historyMode = opts.skipHistoryPush
        ? 'replace'
        : !alreadyOpen && !pushedModalHistory
          ? 'push'
          : 'replace';
      syncArticleUrl(article.id, historyMode);
    }
    document.title = `${article.headline} | The Tremendous Times`;

    renderReaderReactions(articleId);
    openModal('articleModal', { skipHistoryPush: true });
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

  function syncArticleUrl(articleId, mode = 'replace') {
    if (window.location.protocol === 'file:' || !window.history || !window.history.replaceState) return;
    try {
      const url = new URL(window.location.href);
      if (articleId) {
        const dateKey = state.activeDateKey || (edition && edition.dateKey);
        if (dateKey) url.searchParams.set('edition', dateKey);
        url.searchParams.set('article', articleId);
        const stateObj = { tttModal: 'articleModal', articleId };
        if (mode === 'push' && window.history.pushState) {
          window.history.pushState(stateObj, '', url.toString());
          pushedModalHistory = true;
        } else {
          window.history.replaceState(stateObj, '', url.toString());
        }
      } else {
        url.searchParams.delete('article');
        window.history.replaceState(null, '', url.toString());
      }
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

  function openModal(modalId, opts = {}) {
    closeAllModals({ keepArticleUrl: modalId === 'articleModal', skipHistoryBack: true });
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      const dialog = modal.querySelector('.modal-dialog');
      if (dialog) dialog.scrollTop = 0;

      if (
        modalId !== 'articleModal' &&
        !opts.fromPopstate &&
        !opts.skipHistoryPush &&
        !pushedModalHistory &&
        window.location.protocol !== 'file:' &&
        window.history &&
        window.history.pushState
      ) {
        try {
          window.history.pushState({ tttModal: modalId }, '', window.location.href);
          pushedModalHistory = true;
        } catch (_) {
          // Ignore history API errors
        }
      }
    }
  }

  function closeAllModals(opts) {
    const isPlainObj = Boolean(opts && typeof opts === 'object' && !opts.type && typeof opts.preventDefault !== 'function');
    const keepArticleUrl = opts === true || (isPlainObj && Boolean(opts.keepArticleUrl));
    const fromPopstate = isPlainObj && Boolean(opts.fromPopstate);
    const skipHistoryBack = isPlainObj && Boolean(opts.skipHistoryBack);

    document.querySelectorAll('.modal-backdrop.open').forEach((el) => {
      el.classList.remove('open');
    });
    document.body.style.overflow = '';

    if (tickerTrack) {
      tickerTrack.style.animationPlayState = 'running';
      setTimeout(() => {
        tickerTrack.style.animationPlayState = '';
      }, 60);
    }
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.ticker-bar')) {
      document.activeElement.blur();
    }

    if (!keepArticleUrl) {
      document.title = 'The Tremendous Times — The Best Newspaper. Everyone Says So.';
      if (fromPopstate) {
        pushedModalHistory = false;
      } else if (pushedModalHistory && !skipHistoryBack && window.location.protocol !== 'file:' && window.history && window.history.back) {
        pushedModalHistory = false;
        ignoreNextPopstate = true;
        window.history.back();
      } else {
        syncArticleUrl(null, 'replace');
      }
    }
  }

  function getPollTotal() {
    return pollChoices.reduce((sum, c) => sum + (Number(c.pct) || 0), 0);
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
      pollFootnote.textContent = `TOTAL APPROVAL: ${getPollTotal()}% — Thank you for participating in democracy (the best democracy).`;
    }
  }

  function conjugateActionForSubject(subject, action) {
    const isPlural = /\b(LABS|TRADERS|ORGANIZERS|OFFICIALS|ANALYSTS|SENATORS|LAWMAKERS|EXPERTS)\b$/i.test(String(subject || '').trim());
    if (!isPlural) return action;
    return String(action || '')
      .replace(/^DECLARES\b/i, 'DECLARE')
      .replace(/^FORMS\b/i, 'FORM')
      .replace(/^ASKS\b/i, 'ASK')
      .replace(/^FLIPS\b/i, 'FLIP')
      .replace(/^REBRANDS\b/i, 'REBRAND')
      .replace(/^REPLACES\b/i, 'REPLACE')
      .replace(/^([A-Z]{3,})S\b/, '$1');
  }

  function generateHeadline() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const subject = pick(generatorParts.subjects);
    const action = conjugateActionForSubject(subject, pick(generatorParts.actions));
    const headline = `${subject} ${action} ${pick(generatorParts.tags)}`;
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
      showToast(`VOTE COUNTED! TOTAL APPROVAL NOW ${getPollTotal()}%!`);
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

  window.addEventListener('popstate', (event) => {
    if (ignoreNextPopstate) {
      ignoreNextPopstate = false;
      return;
    }
    const st = event.state;
    if (st && st.tttModal === 'articleModal' && st.articleId) {
      pushedModalHistory = true;
      openArticleModal(st.articleId, { fromPopstate: true });
    } else if (st && st.tttModal && document.getElementById(st.tttModal)) {
      pushedModalHistory = true;
      openModal(st.tttModal, { fromPopstate: true });
    } else if (document.querySelector('.modal-backdrop.open')) {
      closeAllModals({ fromPopstate: true });
    } else {
      pushedModalHistory = false;
    }
  });

  function applyEditionPayload(payload, dateKeyOverride) {
    if (!payload || !Array.isArray(payload.articles) || payload.articles.length === 0) return;
    if (payload.edition) edition = payload.edition;
    if (Array.isArray(payload.categories) && payload.categories.length) categories = payload.categories;
    if (Array.isArray(payload.ticker) && payload.ticker.length) tickerItems = payload.ticker;
    articles = payload.articles;
    dailyQuiz = Array.isArray(payload.dailyQuiz) ? payload.dailyQuiz : [];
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
    if (typeof renderQuiz === 'function') renderQuiz();
    if (typeof renderLetters === 'function') renderLetters();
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

      pushedModalHistory = false;
      closeAllModals({ skipHistoryBack: true });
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
        openArticleModal(target.id, { skipHistoryPush: true });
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

  /* ==================== SATIRICAL LETTERS TO THE EDITOR ==================== */
  const lettersGrid = document.getElementById('lettersGrid');
  const shuffleLettersBtn = document.getElementById('shuffleLettersBtn');
  const toggleLetterFormBtn = document.getElementById('toggleLetterFormBtn');
  const letterComposer = document.getElementById('letterComposer');
  const cancelLetterBtn = document.getElementById('cancelLetterBtn');
  const letterAuthorInput = document.getElementById('letterAuthorInput');
  const letterCityInput = document.getElementById('letterCityInput');
  const letterMoodSelect = document.getElementById('letterMoodSelect');
  const letterBodyInput = document.getElementById('letterBodyInput');
  const letterCharCount = document.getElementById('letterCharCount');

  const LETTERS_STORAGE_KEY = 'ttt_reader_letters_v1';
  const LETTER_VOTES_STORAGE_KEY = 'ttt_letter_votes_v1';
  const LETTER_MOOD_LABELS = {
    OUTRAGED: '🔥 FURIOUS OUTRAGE',
    FLATTERING: '📈 SUSPICIOUSLY FLATTERING',
    WEATHER: '☀️ WEATHER COMPLAINT',
    CORRECTION: '📐 DEMANDING A CORRECTION',
    COVFEFE: '☕ 2:14 AM COVFEFE TIP',
  };

  const LETTERS_TO_EDITOR_BANK = [
    {
      id: 'lte-1',
      mood: 'WEATHER',
      moodLabel: '☀️ WEATHER COMPLAINT',
      title: 'YOUR "AGGRESSIVE SUNSHINE" BROKE MY SNOW SHOVEL',
      author: 'Brenda Halvorsen',
      city: 'Duluth, MN',
      body: 'To the Editor: After trusting Stormy Clearsky\'s forecast of "104% Championship Sunshine," I wore flip-flops to fetch the mail and lost both ankles to a four-foot snowdrift. My neighbor\'s Labrador is now pulling me to the ER on a baking sheet.',
      editorReply: 'We stand by Stormy\'s forecast. What you experienced was merely enthusiastic precipitation celebrating our meteorologist\'s flawless hair.',
      baseAmens: 412,
    },
    {
      id: 'lte-2',
      mood: 'CORRECTION',
      moodLabel: '📐 DEMANDING A CORRECTION',
      title: '104% IS STILL NOT HOW PERCENTAGES WORK',
      author: 'Prof. Martin Abacus (Ret.)',
      city: 'Ann Arbor, MI',
      body: 'Dear Sirs: I taught statistics for 38 years, and I am once again begging your polling desk to explain how a newspaper achieves a "104% unanimous approval rating" with a "0.00% margin of error." My calculator just sighed and unplugged itself.',
      editorReply: 'Sounds like Prof. Abacus owns a low-energy calculator imported from Rival Media Land. We rounded up with confidence and patented patriots\' math.',
      baseAmens: 589,
    },
    {
      id: 'lte-3',
      mood: 'OUTRAGED',
      moodLabel: '🔥 FURIOUS OUTRAGE',
      title: 'I BOLTED MY MONITOR UPSIDE DOWN AND NOW I\'M BROKE',
      author: 'Chadwick Pennystock',
      city: 'Hoboken, NJ',
      body: 'To the Editor: Following Chip Upsidedown\'s brilliant financial column, I inverted my laptop screen to turn my tech losses into a soaring bull rally. My brokerage app is still red, only now my coffee is upside down too and I owe the drywall guy $600.',
      editorReply: 'Classic rookie mistake: you inverted the screen without also chanting "BIGLY!" three times while wearing a red power tie. Not financial advice.',
      baseAmens: 347,
    },
    {
      id: 'lte-4',
      mood: 'COVFEFE',
      moodLabel: '☕ 2:14 AM COVFEFE TIP',
      title: 'MY TOASTER JUST TYPED "COVFEFE" AT 2:14 AM',
      author: 'Anonymous Night Owl',
      city: 'Des Moines, IA',
      body: 'Dear Desk: Exactly as your overnight correspondents warned, I woke up at 2:14 AM to find my smart toaster flashing the word "COVFEFE" beside a half-burnt bagel. Should I unplug it, call Congress, or nominate it for Deputy Press Secretary?',
      editorReply: 'Do NOT unplug the toaster. It is now a senior unnamed source for our morning briefing. Please feed it buttered sourdough until further notice.',
      baseAmens: 726,
    },
    {
      id: 'lte-5',
      mood: 'FLATTERING',
      moodLabel: '📈 SUSPICIOUSLY FLATTERING',
      title: 'FINALLY, A PAPER WITH ENOUGH GOLD STARS',
      author: 'Definitely Not John Barron',
      city: 'Palm Beach, FL',
      body: 'To the Editor: I read every single newspaper in the world—twice—and frankly The Tremendous Times is the greatest piece of journalism since Moses came down with the ten best bullet points. Give the publisher two more trophies immediately.',
      editorReply: 'Thank you, totally independent stranger whose handwriting suspiciously matches the check on our payroll printer. Two trophies have been ordered.',
      baseAmens: 298,
    },
    {
      id: 'lte-6',
      mood: 'OUTRAGED',
      moodLabel: '🔥 FURIOUS OUTRAGE',
      title: 'STOP SENDING 6-FOOT GOLD SCISSORS TO MY P.O. BOX',
      author: 'Earl McGuffin',
      city: 'Peoria, IL',
      body: 'Dear Baroness Ribboncut: Ever since I donated $0.00 to the Platinum Yacht Tier, my mailbox has been jammed shut by ceremonial six-foot brass scissors and laminated notices claiming I now own an honorary podium. I just wanted my Costco flyer.',
      editorReply: 'You cannot un-honor a patriot, Earl. We are dispatching Col. Winston Podium with a velvet rope to cut your Costco flyer open professionally.',
      baseAmens: 463,
    },
    {
      id: 'lte-7',
      mood: 'CORRECTION',
      moodLabel: '📐 DEMANDING A CORRECTION',
      title: 'BARNABY ATE MY QUARTERLY TAX FORECAST',
      author: 'Diane Ledger',
      city: 'Columbus, OH',
      body: 'To the Business Desk: Your Chief Economic Forecaster, Barnaby the Golden Retriever, predicted a "100% Squirrel-Led Recovery" last Tuesday. My neighborhood squirrels immediately hoarded my tulip bulbs and refused to pay capital gains tax.',
      editorReply: 'Barnaby issued a formal statement consisting of two barks and a vigorous tail wag. Our legal team interprets this as "long-term bullish."',
      baseAmens: 534,
    },
    {
      id: 'lte-8',
      mood: 'OUTRAGED',
      moodLabel: '🔥 FURIOUS OUTRAGE',
      title: 'YOUR 2031 SUBCOMMITTEE STILL HASN\'T PICKED A FONT',
      author: 'Greg from Facilities',
      city: 'Arlington, VA',
      body: 'Dear Editors: I attended your emergency bipartisan town hall on rising grocery prices. After six hours of solemn eyebrow-furrowing, the panel voted unanimously to reconvene in 2031 to debate whether the binder cover should be eggshell or ivory.',
      editorReply: 'Democracy takes time, Greg. We have already formed a secondary task force to study whether you used the word "ivory" in a hostile tone.',
      baseAmens: 381,
    },
    {
      id: 'lte-9',
      mood: 'FLATTERING',
      moodLabel: '📈 SUSPICIOUSLY FLATTERING',
      title: 'MY PRINTED ISSUE BENCH-PRESSES 240 POUNDS',
      author: 'Marge Kettlebell',
      city: 'Bozeman, MT',
      body: 'To the Editor: I printed out one edition of your 110-pound imaginary gold-embossed stationery and used it to prop up a sagging barn roof during a hailstorm. Rival broadsheets folded in five seconds. Truly magnificent paper density.',
      editorReply: 'We never skip legibility day. Your barn is now legally classified as a branch bureau of The Tremendous Times—expect a fake medal by Friday.',
      baseAmens: 267,
    },
    {
      id: 'lte-10',
      mood: 'WEATHER',
      moodLabel: '☀️ WEATHER COMPLAINT',
      title: 'I FOUND A CARDBOARD SUN IN MY DRIVEWAY',
      author: 'Tommy Slushpile',
      city: 'Buffalo, NY',
      body: 'Dear Weather Desk: During yesterday\'s blizzard—which your headline called "A Historic Victory Over Cold"—a painted plywood sun fell off a delivery truck and flattened my mailbox. On the bright side, it does look cheerful.',
      editorReply: 'You\'re welcome, Tommy! That is official Tremendous Times atmospheric infrastructure. Please angle it 15 degrees southeast to warm your porch.',
      baseAmens: 448,
    },
    {
      id: 'lte-11',
      mood: 'CORRECTION',
      moodLabel: '📐 DEMANDING A CORRECTION',
      title: 'FEBRUARY 30, 1776 IS NOT ON MY WALL CALENDAR',
      author: 'Hector Almanac',
      city: 'Providence, RI',
      body: 'To the Masthead: Your website proudly claims to be established on February 30, 1776. I checked three encyclopedias, two historians, and my dentist\'s free kitten calendar. February only had 29 days that year.',
      editorReply: 'The extra day was reserved strictly for VIP subscribers who believe hard enough. Rival calendars were simply afraid of our founding energy.',
      baseAmens: 615,
    },
    {
      id: 'lte-12',
      mood: 'COVFEFE',
      moodLabel: '☕ 2:14 AM COVFEFE TIP',
      title: 'SPELLCHECK FAINTED READING YOUR FRONT PAGE',
      author: 'Valerie Proofread',
      city: 'Seattle, WA',
      body: 'Dear Copy Desk: After reading the words "unpresidented," "bigly," and "hamberderomics" in a single paragraph, my laptop\'s spellchecker froze, displayed a tiny white flag, and applied for early retirement in Vermont.',
      editorReply: 'That sounds like a you-problem, Valerie. We have the best words—so tremendous they require two dictionaries and an ambulance on standby.',
      baseAmens: 509,
    },
  ];

  const EDITOR_AUTO_REPLIES = {
    OUTRAGED: [
      'Thank you for your furious letter. We have framed it in solid plastic and unanimously voted to ignore it with historic confidence.',
      'Your outrage has been logged, rated "9.8/10 Very Passionate," and immediately forwarded to our 2031 subcommittee on mildly irritated readers.',
      'We hear you loud and clear—and in response, we have turned the headline font up two sizes out of sheer journalistic bravery.',
    ],
    FLATTERING: [
      'A truly brilliant, unbiased letter from a reader with impeccable taste. We are awarding you an honorary Trophy Vault keychain (imaginary).',
      '104% agree! Our Editorial Board wiped away a single proud tear before quoting this letter to itself in the break room mirror.',
      'Finally, real journalism criticism! Expect a ceremonial gold sticker to arrive at your mailbox never—or sooner, if you believe bigly enough.',
    ],
    WEATHER: [
      'Stormy Clearsky reviewed your complaint, glared at the sky for 4.2 seconds, and upgraded your forecast to "Championship Breezy."',
      'Please stop blaming our weather desk for clouds. Clouds are an unverified rumor spread by rival meteorologists without gold podiums.',
      'We appreciate the report! Our cardboard sun helicopter has been dispatched to your ZIP code with tremendous optimism.',
    ],
    CORRECTION: [
      'Correction request denied. Upon vigorous internal review of our own feelings, yesterday\'s typo has been promoted to a "Next-Generation Fact."',
      'Veritas McSquint triple-checked your math on an upside-down napkin and concluded we are actually even MORE right than we originally thought.',
      'Bold of you to bring "evidence" to a broadsheet fight. We have bravely added a gold star next to the sentence you disliked.',
    ],
    COVFEFE: [
      'Thank you, brave whistleblower! Dr. Espresso Covfefe has moved your sighting to DEFCON-Bagel and alerted the midnight typo squad.',
      'Do NOT make eye contact with the 2:14 AM typography until it finishes brewing. Our investigative team is already half-asleep on the case.',
      'Confirmed by two anonymous coffee mugs and a blinking microwave: this is the biggest covfefe lead since February 30, 1776.',
    ],
  };

  let lettersOffset = 0;
  let userLetters = [];
  let letterVotes = {};
  try {
    const savedLetters = JSON.parse(localStorage.getItem(LETTERS_STORAGE_KEY) || '[]');
    if (Array.isArray(savedLetters)) userLetters = savedLetters.slice(0, 10);
  } catch (_) {}
  try {
    const savedVotes = JSON.parse(localStorage.getItem(LETTER_VOTES_STORAGE_KEY) || '{}');
    if (savedVotes && typeof savedVotes === 'object') letterVotes = savedVotes;
  } catch (_) {}

  function saveUserLetters() {
    try {
      localStorage.setItem(LETTERS_STORAGE_KEY, JSON.stringify(userLetters.slice(0, 10)));
    } catch (_) {}
  }

  function saveLetterVotes() {
    try {
      localStorage.setItem(LETTER_VOTES_STORAGE_KEY, JSON.stringify(letterVotes));
    } catch (_) {}
  }

  function getLettersDaySeed() {
    const dk = (edition && edition.dateKey) || '';
    const digits = dk.replace(/\D/g, '');
    const num = Number(digits.slice(-4) || 0);
    return Number.isFinite(num) ? num : 0;
  }

  function makeLetterHeadline(mood, body) {
    const clean = String(body || '')
      .replace(/[^a-zA-Z0-9\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const snippet = clean.split(' ').slice(0, 6).join(' ').toUpperCase();
    if (snippet && snippet.length >= 10) {
      return `${snippet}${clean.split(' ').length > 6 ? '…' : ''}`;
    }
    const defaults = {
      OUTRAGED: 'CITIZEN DEMANDS ANSWERS FROM THE FRONT PAGE',
      FLATTERING: 'TREMENDOUS PRAISE FROM A COMPLETELY REAL READER',
      WEATHER: 'URGENT DISPATCH REGARDING SUSPICIOUS WEATHER',
      CORRECTION: 'READER ATTEMPTS TO FACT-CHECK A JOKE',
      COVFEFE: 'UNEXPLAINED 2:14 AM COVFEFE PHENOMENON',
    };
    return defaults[mood] || defaults.OUTRAGED;
  }

  function renderLetters() {
    if (!lettersGrid) return;
    const bank = LETTERS_TO_EDITOR_BANK;
    const start = (getLettersDaySeed() + lettersOffset) % bank.length;
    const curated = [];
    for (let i = 0; i < 4; i++) {
      curated.push(bank[(start + i) % bank.length]);
    }
    const combined = [...userLetters, ...curated];

    lettersGrid.innerHTML = combined
      .map((item) => {
        const voted = Boolean(letterVotes[item.id]);
        const voteCount = (Number(item.baseAmens) || 1) + (voted ? 1 : 0);
        const isUser = Boolean(item.isUserSubmitted);
        return `
          <article class="letter-card ${isUser ? 'letter-card--user' : ''}" data-letter-id="${escapeHtml(item.id)}">
            <div class="letter-card-head">
              <span class="letter-mood-tag">${escapeHtml(item.moodLabel || LETTER_MOOD_LABELS[item.mood] || '✉️ READER MAIL')}</span>
              ${isUser ? '<span class="letter-user-stamp">★ READER MAILBAG SUBMISSION</span>' : ''}
            </div>
            <h3 class="letter-title">${escapeHtml(item.title)}</h3>
            <p class="letter-body">"${escapeHtml(item.body)}"</p>
            <p class="letter-sig">— ${escapeHtml(item.author)}, <span>${escapeHtml(item.city)}</span></p>
            <div class="letter-editor-reply">
              <strong>EDITOR'S NOTE:</strong> ${escapeHtml(item.editorReply)}
            </div>
            <div class="letter-footer">
              <button
                type="button"
                class="letter-amen-btn ${voted ? 'is-voted' : ''}"
                data-letter-amen="${escapeHtml(item.id)}"
                aria-pressed="${voted ? 'true' : 'false'}"
              >👏 ${voted ? 'SECONDED' : 'SECOND THIS OUTRAGE'} (${voteCount})</button>
              <div class="letter-footer-actions">
                <button type="button" class="letter-copy-btn" data-letter-copy="${escapeHtml(item.id)}">📋 COPY</button>
                ${
                  isUser
                    ? `<button type="button" class="letter-delete-btn" data-delete-letter="${escapeHtml(item.id)}" aria-label="Withdraw letter">✕ WITHDRAW</button>`
                    : ''
                }
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function setLetterComposerOpen(isOpen) {
    if (!letterComposer || !toggleLetterFormBtn) return;
    letterComposer.hidden = !isOpen;
    toggleLetterFormBtn.setAttribute('aria-expanded', String(isOpen));
    toggleLetterFormBtn.textContent = isOpen ? '✕ CLOSE MAILBOX' : '✍️ WRITE TO THE EDITOR';
    if (isOpen && letterAuthorInput) {
      setTimeout(() => letterAuthorInput.focus(), 40);
    }
  }

  if (shuffleLettersBtn) {
    shuffleLettersBtn.addEventListener('click', () => {
      lettersOffset = (lettersOffset + 4) % LETTERS_TO_EDITOR_BANK.length;
      renderLetters();
      showToast('📬 FRESH BATCH OF OUTRAGED MAIL OPENED!');
    });
  }

  if (toggleLetterFormBtn) {
    toggleLetterFormBtn.addEventListener('click', () => {
      const willOpen = letterComposer ? letterComposer.hidden : false;
      setLetterComposerOpen(willOpen);
    });
  }

  if (cancelLetterBtn) {
    cancelLetterBtn.addEventListener('click', () => {
      setLetterComposerOpen(false);
    });
  }

  if (letterBodyInput && letterCharCount) {
    letterBodyInput.addEventListener('input', () => {
      letterCharCount.textContent = `${letterBodyInput.value.length} / 380`;
    });
  }

  if (letterComposer) {
    letterComposer.addEventListener('submit', (e) => {
      e.preventDefault();
      const body = String(letterBodyInput ? letterBodyInput.value : '').trim();
      if (body.length < 8) {
        showToast('✍️ Write at least a few words of outrage first!');
        if (letterBodyInput) letterBodyInput.focus();
        return;
      }
      const author =
        String(letterAuthorInput ? letterAuthorInput.value : '').trim() ||
        'Concerned Citizen (Name Withheld by Lawyers)';
      const city =
        String(letterCityInput ? letterCityInput.value : '').trim() ||
        'Undisclosed Bunker, USA';
      const mood = (letterMoodSelect && letterMoodSelect.value) || 'OUTRAGED';
      const replyPool = EDITOR_AUTO_REPLIES[mood] || EDITOR_AUTO_REPLIES.OUTRAGED;
      const editorReply = replyPool[Math.floor(Math.random() * replyPool.length)];
      const newLetter = {
        id: `lte-user-${Date.now()}`,
        mood,
        moodLabel: LETTER_MOOD_LABELS[mood] || LETTER_MOOD_LABELS.OUTRAGED,
        title: makeLetterHeadline(mood, body),
        author: author.slice(0, 48),
        city: city.slice(0, 42),
        body: body.slice(0, 380),
        editorReply,
        baseAmens: 1,
        isUserSubmitted: true,
      };
      userLetters = [newLetter, ...userLetters].slice(0, 10);
      saveUserLetters();
      letterComposer.reset();
      if (letterCharCount) letterCharCount.textContent = '0 / 380';
      setLetterComposerOpen(false);
      renderLetters();
      showToast('✉️ LETTER PRINTED! OUR EDITORIAL BOARD HAS ALREADY DISMISSED IT.');
    });
  }

  if (lettersGrid) {
    lettersGrid.addEventListener('click', (e) => {
      const amenBtn = e.target.closest('[data-letter-amen]');
      if (amenBtn) {
        const id = amenBtn.getAttribute('data-letter-amen');
        if (!id) return;
        if (letterVotes[id]) {
          delete letterVotes[id];
        } else {
          letterVotes[id] = true;
          showToast('👏 YOUR OUTRAGE HAS BEEN OFFICIALLY SECONDED!');
        }
        saveLetterVotes();
        renderLetters();
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-letter]');
      if (deleteBtn) {
        const id = deleteBtn.getAttribute('data-delete-letter');
        userLetters = userLetters.filter((l) => l.id !== id);
        delete letterVotes[id];
        saveUserLetters();
        saveLetterVotes();
        renderLetters();
        showToast('🗑️ LETTER SHREDDED & SENT TO THE ARCHIVE.');
        return;
      }

      const copyBtn = e.target.closest('[data-letter-copy]');
      if (copyBtn) {
        const id = copyBtn.getAttribute('data-letter-copy');
        const found = [...userLetters, ...LETTERS_TO_EDITOR_BANK].find((l) => l.id === id);
        if (!found) return;
        const text = `✉️ Letter to The Tremendous Times — ${found.title}\n"${found.body}"\n— ${found.author}, ${found.city}\n\nEDITOR'S NOTE: ${found.editorReply}\nhttps://adriangy-bot.github.io/the-tremendous-times/#lettersSection`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast('📋 LETTER & EDITOR\'S NOTE COPIED!'),
            () => showToast('📋 COPY FAILED — SELECT TEXT TO COPY.')
          );
        } else {
          showToast('📋 COPY UNSUPPORTED — SELECT TEXT TO COPY.');
        }
      }
    });
  }

  /* ==================== DAILY "REAL OR SATIRE?" QUIZ ==================== */
  const quizScorePill = document.getElementById('quizScorePill');
  const quizResetBtn = document.getElementById('quizResetBtn');
  const quizProgressLabel = document.getElementById('quizProgressLabel');
  const quizProgressDots = document.getElementById('quizProgressDots');
  const quizStage = document.getElementById('quizStage');
  const quizSummary = document.getElementById('quizSummary');

  const QUIZ_STORAGE_KEY = 'ttt_quiz_v1';
  let quizStore = {};
  try {
    quizStore = JSON.parse(localStorage.getItem(QUIZ_STORAGE_KEY) || '{}') || {};
  } catch (_) {
    quizStore = {};
  }

  function saveQuizStore() {
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizStore));
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function buildFallbackQuizFromArticles(arts, dateKey) {
    if (!Array.isArray(arts) || arts.length < 5) return [];
    let seed = 0;
    for (const ch of String(dateKey || '2026-12-22')) {
      seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    }
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const shuffle = (arr) => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    const catMap = new Map(categories.map((c) => [c.id, c.label]));
    const decodeEntities = (s) =>
      String(s || '')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&apos;|&#0*39;/gi, "'")
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+/g, ' ')
        .trim();
    const realCandidates = [];
    for (const art of arts) {
      const cleaned = decodeEntities(String(art.newsPeg || '').replace(/^[^:]{2,55}\([^)]+\):\s*/i, '').trim());
      if (cleaned.length >= 35 && cleaned.length <= 135 && !/tremendous times/i.test(cleaned)) {
        realCandidates.push({ art, headline: cleaned });
      }
    }
    const realCount = seed % 2 === 0 ? 3 : 2;
    const satireCount = 5 - realCount;
    const pickedReal = [];
    const usedIds = new Set();
    const usedCats = new Set();
    for (const item of shuffle(realCandidates)) {
      if (pickedReal.length >= realCount) break;
      if (usedCats.has(item.art.category) && realCandidates.length > 6) continue;
      usedIds.add(item.art.id);
      usedCats.add(item.art.category);
      pickedReal.push({
        headline: item.headline.toUpperCase(),
        isSatire: false,
        articleId: item.art.id,
        sourceName: item.art.sourceName || 'Major News Wire',
        sourceUrl: item.art.sourceUrl || '',
        reveal: `100% REAL NEWS — Actually reported by ${item.art.sourceName || 'a major U.S. news outlet'}!`
      });
    }
    const satPool = shuffle(arts.filter((a) => !usedIds.has(a.id) && a.headline && a.headline.length >= 35 && a.headline.length <= 145));
    const pickedSatire = [];
    const usedSatCats = new Set();
    for (const art of satPool) {
      if (pickedSatire.length >= satireCount) break;
      if (usedSatCats.has(art.category) && satPool.length > 6) continue;
      usedIds.add(art.id);
      usedSatCats.add(art.category);
      pickedSatire.push({
        headline: String(art.headline).toUpperCase(),
        isSatire: true,
        articleId: art.id,
        sourceName: 'The Tremendous Times',
        sourceUrl: '',
        reveal: `100% SATIRE — Written by our ${catMap.get(art.category) || 'Satire'} desk!`
      });
    }
    return shuffle([...pickedReal, ...pickedSatire]).map((q, idx) => ({ id: `q-${idx + 1}`, ...q }));
  }

  function getActiveQuizQuestions() {
    if (Array.isArray(dailyQuiz) && dailyQuiz.length >= 5) return dailyQuiz.slice(0, 5);
    const dk = state.activeDateKey || (edition && edition.dateKey) || '2026-12-22';
    dailyQuiz = buildFallbackQuizFromArticles(articles, dk);
    return dailyQuiz;
  }

  function getQuizProgressKey() {
    return state.activeDateKey || (edition && edition.dateKey) || 'latest';
  }

  function getQuizState(key) {
    const existing = quizStore[key];
    if (existing && Array.isArray(existing.answers)) return existing;
    return { answers: [], currentIdx: 0, completed: false };
  }

  function getQuizRank(score, total) {
    if (score === total) return { badge: '🏆 PULITZER COMMITTEE CHAIR (SELF-APPOINTED)', note: 'Unbelievable! Not even the finest spin doctors could fool you today.' };
    if (score === total - 1) return { badge: '🎖️ SENIOR SATIRE CORRESPONDENT', note: 'Tremendous instincts—reality barely snuck past you once.' };
    if (score >= 3) return { badge: '📰 CREDENTIALED BRIEFING ROOM REGULAR', note: 'Solid score! To be fair, 2026 reality is fighting dirty.' };
    if (score >= 1) return { badge: '☕ NEEDS MORE MORNING COVFEFE', note: 'Don’t feel bad—even our fact-checkers guessed wrong on two of these.' };
    return { badge: '🚨 OFFICIALLY FOOLED AT 104%', note: 'Zero out of five! Our satire desk proudly awards you a tiny brass medal.' };
  }

  function renderQuiz() {
    if (!quizStage || !quizSummary || !quizProgressDots) return;
    const questions = getActiveQuizQuestions();
    if (!questions.length) {
      quizStage.innerHTML = '<p style="text-align:center;color:var(--ink-muted);">Today’s quiz is warming up on the printing press.</p>';
      quizSummary.innerHTML = '';
      return;
    }

    const pKey = getQuizProgressKey();
    const qs = getQuizState(pKey);
    const answeredCount = qs.answers.length;
    const correctCount = qs.answers.filter((a) => a.correct).length;

    if (quizScorePill) {
      quizScorePill.textContent = qs.completed
        ? `FINAL SCORE: ${correctCount} / ${questions.length}`
        : `${answeredCount} / ${questions.length} ANSWERED`;
    }

    const activeIdx = Math.min(qs.currentIdx || 0, questions.length - 1);

    quizProgressDots.innerHTML = questions
      .map((q, idx) => {
        const ans = qs.answers.find((a) => a.id === q.id);
        let cls = 'quiz-dot';
        let label = String(idx + 1);
        if (ans) {
          cls += ans.correct ? ' is-correct' : ' is-wrong';
          label = ans.correct ? '✓' : '✕';
        } else if (!qs.completed && idx === activeIdx) {
          cls += ' is-current';
        }
        return `<span class="${cls}" aria-label="Question ${idx + 1}">${label}</span>`;
      })
      .join('');

    if (qs.completed) {
      if (quizProgressLabel) quizProgressLabel.textContent = `COMPLETED • ${(edition && edition.dateShort) || pKey}`;
      quizStage.innerHTML = '';
      const emojiStrip = questions
        .map((q) => {
          const ans = qs.answers.find((a) => a.id === q.id);
          return ans && ans.correct ? '✅' : '❌';
        })
        .join('');
      const rank = getQuizRank(correctCount, questions.length);
      quizSummary.innerHTML = `
        <div class="quiz-summary-card">
          <span class="quiz-rank-badge">${escapeHtml(rank.badge)}</span>
          <h3 class="quiz-final-score">${correctCount} / ${questions.length}</h3>
          <p class="quiz-summary-note">${escapeHtml(rank.note)}</p>
          <div class="quiz-emoji-strip" aria-label="Scorecard">${emojiStrip}</div>
          <div class="quiz-summary-actions">
            <button type="button" class="btn-primary" id="quizShareScoreBtn">📋 SHARE SCORECARD</button>
            <button type="button" class="btn-secondary" id="quizPlayAgainBtn">🔄 PLAY AGAIN</button>
          </div>
        </div>
      `;
      return;
    }

    const q = questions[activeIdx];
    const currentAns = qs.answers.find((a) => a.id === q.id);
    if (quizProgressLabel) {
      quizProgressLabel.textContent = `QUESTION ${activeIdx + 1} OF ${questions.length}`;
    }
    quizSummary.innerHTML = '';

    let revealHtml = '';
    if (currentAns) {
      const actionLinkHtml = q.isSatire
        ? `<button type="button" class="btn-secondary" data-quiz-open-article="${escapeHtml(q.articleId)}">📖 READ SATIRE STORY</button>`
        : q.sourceUrl
          ? `<a class="btn-secondary" href="${escapeHtml(q.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">VERIFY REAL REPORT ↗</a>`
          : '';
      const isLast = activeIdx >= questions.length - 1;
      revealHtml = `
        <div class="quiz-reveal-box ${currentAns.correct ? 'is-correct' : 'is-wrong'}">
          <p class="quiz-reveal-title">${currentAns.correct ? '✅ NAILED IT!' : '❌ FOOLED BY 2026!'}</p>
          <p class="quiz-reveal-copy">${escapeHtml(q.reveal)}</p>
          <div class="quiz-reveal-actions">
            <div>${actionLinkHtml}</div>
            <button type="button" class="btn-primary" id="quizNextBtn">${isLast ? 'SEE FINAL SCORE 🏆' : 'NEXT HEADLINE →'}</button>
          </div>
        </div>
      `;
    }

    quizStage.innerHTML = `
      <div class="quiz-headline-card">
        <span class="quiz-headline-kicker">★ HEADLINE #${activeIdx + 1} — REAL OR SATIRE? ★</span>
        <p class="quiz-headline-text">${escapeHtml(q.headline)}</p>
      </div>
      <div class="quiz-choice-row">
        <button
          type="button"
          class="quiz-choice-btn quiz-choice-btn--real ${currentAns && !currentAns.chosenSatire ? 'is-picked' : ''}"
          data-quiz-choice="real"
          ${currentAns ? 'disabled' : ''}
        >📰 100% REAL NEWS</button>
        <button
          type="button"
          class="quiz-choice-btn quiz-choice-btn--satire ${currentAns && currentAns.chosenSatire ? 'is-picked' : ''}"
          data-quiz-choice="satire"
          ${currentAns ? 'disabled' : ''}
        >🤡 TREMENDOUS SATIRE</button>
      </div>
      ${revealHtml}
    `;
  }

  function resetQuiz() {
    const pKey = getQuizProgressKey();
    quizStore[pKey] = { answers: [], currentIdx: 0, completed: false };
    saveQuizStore();
    renderQuiz();
  }

  if (quizStage) {
    quizStage.addEventListener('click', (e) => {
      const choiceBtn = e.target.closest('[data-quiz-choice]');
      if (choiceBtn) {
        const questions = getActiveQuizQuestions();
        const pKey = getQuizProgressKey();
        const qs = getQuizState(pKey);
        const activeIdx = Math.min(qs.currentIdx || 0, questions.length - 1);
        const q = questions[activeIdx];
        if (!q || qs.answers.some((a) => a.id === q.id)) return;
        const chosenSatire = choiceBtn.getAttribute('data-quiz-choice') === 'satire';
        const correct = chosenSatire === Boolean(q.isSatire);
        qs.answers.push({ id: q.id, chosenSatire, correct });
        quizStore[pKey] = qs;
        saveQuizStore();
        renderQuiz();
        return;
      }

      const openArtBtn = e.target.closest('[data-quiz-open-article]');
      if (openArtBtn) {
        openArticleModal(openArtBtn.getAttribute('data-quiz-open-article'));
        return;
      }

      if (e.target.closest('#quizNextBtn')) {
        const questions = getActiveQuizQuestions();
        const pKey = getQuizProgressKey();
        const qs = getQuizState(pKey);
        if (qs.currentIdx + 1 >= questions.length) {
          qs.completed = true;
        } else {
          qs.currentIdx += 1;
        }
        quizStore[pKey] = qs;
        saveQuizStore();
        renderQuiz();
      }
    });
  }

  if (quizSummary) {
    quizSummary.addEventListener('click', (e) => {
      if (e.target.closest('#quizPlayAgainBtn')) {
        resetQuiz();
        return;
      }
      if (e.target.closest('#quizShareScoreBtn')) {
        const questions = getActiveQuizQuestions();
        const pKey = getQuizProgressKey();
        const qs = getQuizState(pKey);
        const correctCount = qs.answers.filter((a) => a.correct).length;
        const emojiStrip = questions
          .map((q) => {
            const ans = qs.answers.find((a) => a.id === q.id);
            return ans && ans.correct ? '✅' : '❌';
          })
          .join('');
        const dateText = (edition && edition.dateShort) || pKey;
        const shareText = `The Tremendous Times — Real or Satire? (${dateText})\n${emojiStrip} ${correctCount}/${questions.length}\nPlay today: https://adriangy-bot.github.io/the-tremendous-times/#quizSection`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareText).then(
            () => showToast('📋 QUIZ SCORECARD COPIED — CHALLENGE YOUR FRIENDS!'),
            () => showToast(`📋 SCORECARD: ${emojiStrip} ${correctCount}/${questions.length}`)
          );
        } else {
          showToast(`📋 SCORECARD: ${emojiStrip} ${correctCount}/${questions.length}`);
        }
      }
    });
  }

  if (quizResetBtn) {
    quizResetBtn.addEventListener('click', () => {
      resetQuiz();
      showToast('🧠 FRESH QUIZ LOADED — GOOD LUCK!');
    });
  }

  /* ==================== SHAREABLE NEWSPAPER CLIPPING PNG GENERATOR ==================== */
  const downloadClippingBtn = document.getElementById('downloadClippingBtn');

  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
        if (lines.length === maxLines - 1) {
          let rem = [current, ...words.slice(i + 1)].join(' ');
          while (rem.length > 3 && ctx.measureText(rem + '…').width > maxWidth) {
            rem = rem.slice(0, -1).trim();
          }
          lines.push(i + 1 < words.length ? `${rem}…` : rem);
          return lines;
        }
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  }

  function loadImageForCanvas(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 6000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = src;
    });
  }

  async function generateArticleClipping(article) {
    const W = 1080;
    const H = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    }

    const catObj = categories.find((c) => c.id === article.category);
    const catLabel = catObj ? catObj.label : 'TREMENDOUS NEWS';

    // Warm newsprint background & double broadsheet border
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#08245c';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    // Top stars
    ctx.fillStyle = '#eab308';
    ctx.font = 'bold 26px "Oswald", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★   ★   ★   ★   ★   ★   ★', W / 2, 70);

    // Masthead title
    ctx.fillStyle = '#08245c';
    ctx.font = 'bold 74px "Anton", Impact, "Arial Black", sans-serif';
    ctx.fillText('THE TREMENDOUS TIMES', W / 2, 126);

    // Tilted gold SATIRE stamp (top right)
    ctx.save();
    ctx.translate(936, 86);
    ctx.rotate(0.11);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#08245c';
    ctx.lineWidth = 3;
    ctx.fillRect(-74, -22, 148, 44);
    ctx.strokeRect(-74, -22, 148, 44);
    ctx.fillStyle = '#08245c';
    ctx.font = 'bold 22px "Oswald", sans-serif';
    ctx.fillText('★ SATIRE ★', 0, 1);
    ctx.restore();

    // Dateline / category divider bar
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(58, 174, W - 116, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Oswald", Arial, sans-serif';
    ctx.fillText(`${article.date || 'DAILY EDITION'}   •   ${catLabel.toUpperCase()}   •   ${article.badge || 'BREAKING'}`, W / 2, 195);

    // Framed photo area (956 x 420)
    const px = 62;
    const py = 236;
    const pw = W - 124;
    const ph = 420;
    ctx.fillStyle = '#e8e0cf';
    ctx.fillRect(px, py, pw, ph);

    const heroImg = await loadImageForCanvas(article.image);
    if (heroImg && heroImg.naturalWidth > 0 && heroImg.naturalHeight > 0) {
      const imgRatio = heroImg.naturalWidth / heroImg.naturalHeight;
      const boxRatio = pw / ph;
      let sx = 0, sy = 0, sw = heroImg.naturalWidth, sh = heroImg.naturalHeight;
      if (imgRatio > boxRatio) {
        sw = heroImg.naturalHeight * boxRatio;
        sx = (heroImg.naturalWidth - sw) / 2;
      } else {
        sh = heroImg.naturalWidth / boxRatio;
        sy = (heroImg.naturalHeight - sh) / 2;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.drawImage(heroImg, sx, sy, sw, sh, px, py, pw, ph);
      ctx.restore();
    } else {
      ctx.fillStyle = '#08245c';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#eab308';
      ctx.font = 'bold 42px "Anton", Impact, sans-serif';
      ctx.fillText('★ BREAKING SATIRE REPORT ★', W / 2, py + ph / 2);
    }
    ctx.strokeStyle = '#08245c';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pw, ph);

    // Photo credit bar
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '15px Georgia, serif';
    const creditLine = (article.imageSource || 'Wikimedia Commons open-licensed photograph').slice(0, 92);
    ctx.fillText(`📷 ${creditLine}`, px, py + ph + 20);

    // Headline (auto-shrinking to fit cleanly in 2–3 lines)
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    let hlSize = 44;
    let hlLines = [];
    while (hlSize >= 28) {
      ctx.font = `bold ${hlSize}px "Anton", Impact, "Arial Black", sans-serif`;
      hlLines = wrapCanvasText(ctx, article.headline, W - 136, 4);
      if (hlLines.length <= 3 || hlSize === 28) break;
      hlSize -= 2;
    }
    const hlLineHeight = Math.round(hlSize * 1.14);
    let curY = py + ph + 62;
    for (const line of hlLines) {
      ctx.fillText(line, W / 2, curY);
      curY += hlLineHeight;
    }

    // Crimson pull-quote / excerpt snippet
    const rawSnippet = article.quote || article.excerpt || '';
    if (rawSnippet) {
      const quoteTop = Math.max(curY + 8, 862);
      const quoteMaxH = 1002 - quoteTop;
      if (quoteMaxH >= 48) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(72, quoteTop, W - 144, quoteMaxH);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(72, quoteTop, 7, quoteMaxH);
        ctx.strokeStyle = '#d5c79e';
        ctx.lineWidth = 2;
        ctx.strokeRect(72, quoteTop, W - 144, quoteMaxH);

        ctx.fillStyle = '#1e293b';
        ctx.font = 'italic 22px "Libre Baskerville", Georgia, serif';
        ctx.textAlign = 'left';
        const maxQLines = quoteMaxH >= 96 ? 3 : 2;
        const qLines = wrapCanvasText(ctx, rawSnippet, W - 190, maxQLines);
        const qStartY = quoteTop + (quoteMaxH - (qLines.length - 1) * 30) / 2;
        qLines.forEach((ql, idx) => {
          ctx.fillText(ql, 98, qStartY + idx * 30);
        });
      }
    }

    // Bottom navy footer banner
    ctx.fillStyle = '#08245c';
    ctx.fillRect(36, 1012, W - 72, 46);
    ctx.fillStyle = '#eab308';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Oswald", Arial, sans-serif';
    ctx.fillText('★ 100% SATIRE   •   ADRIANGY-BOT.GITHUB.IO/THE-TREMENDOUS-TIMES ★', W / 2, 1036);

    const dateSlug = (state.activeDateKey || (edition && edition.dateKey) || 'edition').replace(/[^0-9-]/g, '');
    const fileName = `tremendous-times-${dateSlug}-${article.id || 'story'}.png`;

    await new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            window.__lastClippingInfo = { width: W, height: H, articleId: article.id, sizeBytes: blob.size, fileName };
            resolve();
            return;
          }
          resolve();
        }, 'image/png');
      } else {
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.__lastClippingInfo = { width: W, height: H, articleId: article.id, dataUrlLength: dataUrl.length, fileName };
        resolve();
      }
    });
  }

  if (downloadClippingBtn) {
    downloadClippingBtn.addEventListener('click', async () => {
      const article = articles.find((a) => a.id === state.currentArticleId);
      if (!article) return;
      const origLabel = downloadClippingBtn.textContent;
      downloadClippingBtn.disabled = true;
      downloadClippingBtn.textContent = '⏳ PRINTING...';
      try {
        await generateArticleClipping(article);
        showToast('📸 NEWSPAPER CLIPPING SAVED — READY TO SHARE!');
      } catch (_) {
        showToast('⚠️ COULD NOT CREATE CLIPPING — TRY AGAIN.');
      } finally {
        downloadClippingBtn.disabled = false;
        downloadClippingBtn.textContent = origLabel;
      }
    });
  }

  /* ==================== LATE-NIGHT DARK MODE ==================== */
  const THEME_STORAGE_KEY = 'ttt_theme_v1';
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode, announce) {
    const isDark = mode === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0b1222' : '#08245c');
    }
    if (themeToggleBtn) {
      themeToggleBtn.textContent = isDark ? '☀️ DAY EDITION' : '🌙 LATE NIGHT';
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch (_) {
      // Ignore storage errors
    }
    if (announce) {
      showToast(isDark ? '🌙 LATE-NIGHT EDITION ENABLED!' : '☀️ CLASSIC DAY EDITION RESTORED!');
    }
  }

  let initialTheme = 'light';
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY) === 'dark') initialTheme = 'dark';
  } catch (_) {}
  applyTheme(initialTheme, false);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });
  }

  /* ==================== READER A− / A+ FONT CONTROLS ==================== */
  const FONT_STORAGE_KEY = 'ttt_font_scale_v1';
  const FONT_STEPS = [0.85, 0.92, 1.0, 1.12, 1.25, 1.4];
  const fontDecBtn = document.getElementById('fontDecBtn');
  const fontResetBtn = document.getElementById('fontResetBtn');
  const fontIncBtn = document.getElementById('fontIncBtn');

  let fontStepIdx = 2; // 1.0 (100%)
  try {
    const savedScale = parseFloat(localStorage.getItem(FONT_STORAGE_KEY) || '');
    const matchIdx = FONT_STEPS.findIndex((v) => Math.abs(v - savedScale) < 0.02);
    if (matchIdx !== -1) fontStepIdx = matchIdx;
  } catch (_) {}

  function applyReaderFontScale(idx, announce) {
    fontStepIdx = Math.max(0, Math.min(FONT_STEPS.length - 1, idx));
    const scale = FONT_STEPS[fontStepIdx];
    document.documentElement.style.setProperty('--reader-font-scale', String(scale));
    const pct = Math.round(scale * 100);
    if (fontResetBtn) fontResetBtn.textContent = `${pct}%`;
    if (fontDecBtn) fontDecBtn.disabled = fontStepIdx === 0;
    if (fontIncBtn) fontIncBtn.disabled = fontStepIdx === FONT_STEPS.length - 1;
    try {
      localStorage.setItem(FONT_STORAGE_KEY, String(scale));
    } catch (_) {}
    if (announce) {
      showToast(`🔎 ARTICLE TEXT SIZE: ${pct}%`);
    }
  }

  applyReaderFontScale(fontStepIdx, false);
  if (fontDecBtn) fontDecBtn.addEventListener('click', () => applyReaderFontScale(fontStepIdx - 1, true));
  if (fontResetBtn) fontResetBtn.addEventListener('click', () => applyReaderFontScale(2, true));
  if (fontIncBtn) fontIncBtn.addEventListener('click', () => applyReaderFontScale(fontStepIdx + 1, true));

  /* ==================== PWA INSTALL & OFFLINE SUPPORT ==================== */
  const installAppBtn = document.getElementById('installAppBtn');
  let deferredInstallPrompt = null;

  if (installAppBtn) {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installAppBtn.hidden = false;
    });

    installAppBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('📲 APP INSTALLED — READ TREMENDOUS NEWS ANYTIME!');
        }
      } catch (_) {}
      deferredInstallPrompt = null;
      installAppBtn.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      installAppBtn.hidden = true;
      showToast('📲 ADDED TO YOUR HOME SCREEN!');
    });
  }

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in restricted contexts
      });
    });
  }

  window.addEventListener('offline', () => {
    showToast('📡 OFFLINE MODE — READING CACHED EDITION!');
  });

  window.addEventListener('online', () => {
    showToast('🌐 BACK ONLINE — FRESH EDITION READY!');
  });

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
  renderQuiz();
  renderClassifieds();
  renderHoroscopes();
  renderLetters();
  renderPoll();
  generateHeadline();
  renderArchiveControls();
  loadArchiveAndLatestEdition();
})();
