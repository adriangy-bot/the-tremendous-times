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

  // Awards & Medals Hall elements
  const awardsGrid = document.getElementById('awardsGrid');
  const awardsFilters = document.getElementById('awardsFilters');
  const mintAwardBtn = document.getElementById('mintAwardBtn');
  const awardsTotalStat = document.getElementById('awardsTotalStat');
  const awardsGoldStat = document.getElementById('awardsGoldStat');
  const navAwardsCount = document.getElementById('navAwardsCount');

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
          (article.sourceName ? `Photo: ${article.sourceName}` : 'Wire Photo');
        const sourceLinkHtml = article.sourceUrl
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
                referrerpolicy="no-referrer"
                onerror="this.onerror=null;this.style.display='none';this.parentElement.classList.add('img-failed');"
              />
              <div class="img-failed-placeholder" aria-hidden="true">📰 ORIGINAL PHOTO BLOCKED BY NETWORK — CLICK SOURCE ↗</div>
              <span class="${badgeClass(article.badgeTone)} card-image-badge">${escapeHtml(article.badge)}</span>
            </div>
            <div class="card-photo-credit">
              <span class="card-photo-credit-text" title="${escapeHtml(creditLabel)}">📷 ${escapeHtml(creditLabel)}</span>
              ${sourceLinkHtml}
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
    readerByline.innerHTML = `By <strong>${escapeHtml(article.byline)}</strong> &nbsp;|&nbsp; ${escapeHtml(article.date)} &nbsp;|&nbsp; ${escapeHtml(article.readTime)}`;

    const imgSrc = article.image || '';
    const captionText =
      article.imageCaption ||
      article.imageSource ||
      'Original wire photograph.';
    const captionSourceLink = article.sourceUrl
      ? ` &mdash; <a class="reader-source-link" href="${escapeHtml(article.sourceUrl)}" target="_blank" rel="noopener noreferrer">Original Source (${escapeHtml(article.sourceName || 'Publisher')}) ↗</a>`
      : '';
    const figureHtml = `
      <figure class="reader-figure">
        <img
          class="reader-hero-img"
          src="${escapeHtml(imgSrc)}"
          alt="${escapeHtml(captionText)}"
          referrerpolicy="no-referrer"
          onerror="this.onerror=null;this.style.display='none';this.parentElement.classList.add('img-failed');"
        />
        <figcaption class="reader-caption">📷 ${escapeHtml(captionText)}${captionSourceLink}</figcaption>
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

    renderReaderReactions(articleId);
    openModal('articleModal');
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
    closeAllModals();
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      const dialog = modal.querySelector('.modal-dialog');
      if (dialog) dialog.scrollTop = 0;
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((el) => {
      el.classList.remove('open');
    });
    document.body.style.overflow = '';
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
    const shareText = `THE TREMENDOUS TIMES (SATIRE): ${article.headline}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareText).then(
        () => showToast('HEADLINE COPIED — SHARE IT BIGLY!'),
        () => showToast('READY TO SHARE: ' + article.badge)
      );
    } else {
      showToast('HEADLINE READY TO SHARE!');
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

  tierGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.tier-card');
    if (!card) return;
    tierGrid.querySelectorAll('.tier-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    state.selectedTier = card.getAttribute('data-tier');
  });

  subscribeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = subscribeEmail.value.trim();
    if (!email) return;
    subscribeSuccess.textContent = `★ WELCOME ABOARD, ${email.toUpperCase()}! You are now enrolled in the ${state.selectedTier} tier ($0/month). Many people are saying you're our best subscriber!`;
    subscribeSuccess.classList.add('visible');
    subscribeEmail.value = '';
    showToast('SUBSCRIBED FOR $0 — VERY GENEROUS!');
  });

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

    // Check if user opened a direct ?edition=YYYY-MM-DD link
    const requestedKey = new URLSearchParams(window.location.search).get('edition');
    if (requestedKey && archiveEditions.some((e) => e.dateKey === requestedKey)) {
      await loadEditionByDateKey(requestedKey);
      return;
    }

    // 2. Fetch cache-busted latest articles.json so daily refreshes show immediately
    try {
      const res = await fetch(`./articles.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const payload = await res.json();
        const currentStamp = edition && edition.generatedAt;
        const freshStamp = payload?.edition?.generatedAt;
        const hasCachedLocalImg = articles.some((a) => a.image && !/^https?:\/\//i.test(a.image));
        if (payload && Array.isArray(payload.articles) && payload.articles.length > 0 && (freshStamp !== currentStamp || hasCachedLocalImg)) {
          applyEditionPayload(payload, payload.edition?.dateKey);
          return;
        }
      }
    } catch (_) {
      // Keep bundled articles.js
    }

    renderArchiveControls();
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
  // Hall of Tremendous Prizes, Medals & Historic Trophies (100% Fake Satire)
  // ========================================================================

  let activeAwardFilter = 'all';
  let totalAwardsCount = 147;
  let goldMedalsCount = 89;

  const FAKE_AWARDS = [
    {
      year: 2026,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'PLATINUM TROPHY',
      title: 'The Pulitzer-Adjacent Platinum Trophy for Loudest Use of ALL CAPS',
      org: 'Academy of Extremely Confident Journalism',
      citation: 'Honored for proving that if a headline is capitalized firmly enough, nobody dares ask a follow-up question.',
      vote: 'VOTE: 104% UNANIMOUS'
    },
    {
      year: 2026,
      type: 'gold',
      tone: 'crimson',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      title: '104%-Verified Polling Excellence Gold Medallion',
      org: 'International Society of Creative Mathematics',
      citation: 'Awarded for bravely breaking past the outdated 100% ceiling that has held rival pollsters back since the Bronze Age.',
      vote: 'MARGIN OF ERROR: 0.00%'
    },
    {
      year: 2025,
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'GRAND CROSS',
      title: 'Golden Podium Cross for Heroic Refusal to Issue Corrections',
      org: 'Institute of Unshakeable Certainty',
      citation: 'Recognized for seamlessly upgrading yesterday’s accidental typos into "bold, next-generation facts" before lunch.',
      vote: 'CORRECTIONS ISSUED: 0'
    },
    {
      year: 2025,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      title: 'World Championship Medal for Rebranding Blizzards as "100% Sunshine"',
      org: 'National Meteorological Spin Guild',
      citation: 'Unanimously cited for ignoring barometers, snowplows, and physics to keep morale gloriously partly sunny.',
      vote: 'FORECAST ACCURACY: VIBES'
    },
    {
      year: 2024,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'DIAMOND TROPHY',
      title: 'The Upside-Down Trading Monitor Diamond Medallion',
      org: 'Wall Street Creative Optimism Exchange',
      citation: 'For pioneering the 180-degree screen flip that immediately converted a 786-point selloff into a soaring bull rally.',
      vote: 'BULLISH RATING: AAA++'
    },
    {
      year: 2024,
      type: 'citation',
      tone: 'navy',
      icon: '🏅',
      badge: 'SPECIAL CITATION',
      title: 'Best Investigative Reporting Conducted Entirely From the Break Room',
      org: 'Beltway Espresso & Rumor Association',
      citation: 'Praised for uncovering breathtaking scoops without once leaving the proximity of the office pastry tray.',
      vote: 'ESPRESSOS CONSUMED: 412'
    },
    {
      year: 2023,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'SUPREME GOLD STAR',
      title: 'Supreme Gold Star for Most Superlatives Squeezed Into One Sentence',
      org: 'Society for Excessive & Tremendous Adjectives',
      citation: 'Set an unbeaten record by fitting "historic," "unprecedented," "bigly," and "tremendous" into a nine-word subhead.',
      vote: 'ADJECTIVE DENSITY: 98%'
    },
    {
      year: 2023,
      type: 'citation',
      tone: 'crimson',
      icon: '🎖️',
      badge: 'COURAGE RIBBON',
      title: 'The 2:14 AM Covfefe Night-Shift Courage Ribbon',
      org: 'Overnight Copy-Editors & Insomnia Union',
      citation: 'For standing watch over America’s strangest late-night dispatches with trembling hands and quadruple-shot lattes.',
      vote: 'SLEEP LOST: WORTH IT'
    },
    {
      year: 2022,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'PEACE PRIZE (ISH)',
      title: 'Nobel Peace Prize (Self-Nominated, Self-Awarded, Unanimous)',
      org: 'The Tremendous Times Own Conference Room',
      citation: 'Voted 6–0 after our editorial board courageously locked the conference room door before any skeptics arrived.',
      vote: 'JURY: ALL OF US'
    },
    {
      year: 2022,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      title: 'Golden Brass-Scissors Medal for Most Dramatic Distraction Ribbon-Cutting',
      org: 'Civic Optics & Podium Choreography Committee',
      citation: 'Honored for masterfully documenting officials cutting ribbons in front of projects that do not technically exist yet.',
      vote: 'APPLAUSE TRACK: MAXIMUM'
    },
    {
      year: 2021,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'LIFETIME CUP',
      title: 'Lifetime Achievement Cup for Making Rival Broadsheets Audibly Sigh',
      org: 'Association of Extremely Modest Newspapers',
      citation: 'Celebrated for skipping 2,000 words of polite Georgetown throat-clearing and going straight for the punchline.',
      vote: 'RIVAL SALTS: RECORD HIGH'
    },
    {
      year: 2020,
      type: 'citation',
      tone: 'gold',
      icon: '🎖️',
      badge: 'SOURCE CITATION',
      title: 'The "Everyone Says So" Medallion for Anonymous Sourcing Excellence',
      org: 'International Guild of Guys Named John Barron',
      citation: 'Recognized for quoting unnamed insiders who heroically confirmed that other unnamed insiders are totally winging it.',
      vote: 'SOURCES NAMED: ZERO'
    },
    {
      year: 2019,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      title: 'Best Sportsmanship Medal (Won Exclusively by Refusing to Lose)',
      org: 'Global Handshake & Tallest-Podium Federation',
      citation: 'Secured first place after challenging the scoreboard, the referee, and the basic concept of second place.',
      vote: 'RANKING: #1 ALWAYS'
    },
    {
      year: 2018,
      type: 'citation',
      tone: 'crimson',
      icon: '🎖️',
      badge: 'PLATINUM RIBBON',
      title: 'Platinum Eyebrow-Furrow Award for Congressional Hearing Coverage',
      org: 'C-SPAN Dramatic Zoom Society',
      citation: 'For documenting 47 consecutive hours of lawmakers waving poster-sized tweets while solving zero actual bills.',
      vote: 'BILLS PASSED: STILL 0'
    },
    {
      year: 2017,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'DOUBLE CROWN',
      title: 'The Golden Escalator Architecture & Satire Double Crown',
      org: 'Marble, Gold Leaf & Velvet Rope Foundation',
      citation: 'Honored for bringing maximum brass trim, crimson borders, and royal broadsheet drama to everyday newsstands.',
      vote: 'GOLD TRIM: 24 KARAT'
    },
    {
      year: 2016,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      title: 'Grand Prize for Most Generous $0.00 Subscription Model in History',
      org: 'World Coalition of Free Broadsheets',
      citation: 'Celebrated for offering three VIP pricing tiers—all boldly priced at $0/month—while still bragging about our generosity.',
      vote: 'PRICE: FREE (GENEROUS)'
    },
    {
      year: 2012,
      type: 'citation',
      tone: 'gold',
      icon: '🏅',
      badge: 'HINDSIGHT MEDAL',
      title: 'Distinguished Medal for Predicting 2026 (Retroactively Edited Today)',
      org: 'Center for 100% Accurate Hindsight',
      citation: 'Awarded for a remarkably prophetic 2012 column whose text was thoughtfully updated roughly twelve minutes ago.',
      vote: 'ACCURACY: RETROACTIVE'
    },
    {
      year: 2008,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'TYPOGRAPHY CUP',
      title: 'Grand Trophy for Boldest Crimson Exclamation Points in Print',
      org: 'American Typographical Volume League',
      citation: 'Honored for proving that subtle lowercase headlines are for quitter broadsheets with low circulation energy.',
      vote: 'DECIBELS: 118 dB'
    },
    {
      year: 1999,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'MILLENNIUM MEDAL',
      title: 'Y2K Survival & Premature Victory Lap Gold Medallion',
      org: 'Millennium Podium & Confetti Commission',
      citation: 'Declared victory over the Y2K bug on December 29, 1999—three full days ahead of rival papers still checking clocks.',
      vote: 'EARLY BY: 72 HOURS'
    },
    {
      year: 1986,
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'ARCHIVE HONOR',
      title: 'Best Newspaper That Definitely Already Existed Before This Week',
      org: 'Retroactive Broadsheet Archives Board',
      citation: 'Officially certified as a storied multi-century institution despite proudly carrying "VOL. 1, NO. 1" on every issue.',
      vote: 'VOLUME: FOREVER NO. 1'
    },
    {
      year: 1969,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'LUNAR TROPHY',
      title: 'First Satire Broadsheet Technically Read on the Moon (Pending Reply)',
      org: 'Lunar Newsstand & Space Podium Council',
      citation: 'We mailed NASA a complimentary copy in 1969 and are treating their lack of a return receipt as enthusiastic confirmation.',
      vote: 'GRAVITY: OPTIONAL'
    },
    {
      year: 1924,
      type: 'gold',
      tone: 'crimson',
      icon: '🥇',
      badge: 'GOLD TYPEWRITER',
      title: 'The Golden Typewriter Ribbon for Zero Typos (Artistic Ones Excluded)',
      org: 'Antique Ink & Brass Keys Syndicate',
      citation: 'Recognized for coining bold new vocabulary whenever a tired correspondent accidentally leaned on the keyboard.',
      vote: 'SPELLCHECK: OVERRULED'
    },
    {
      year: 1865,
      type: 'citation',
      tone: 'navy',
      icon: '🏅',
      badge: 'HISTORIC MEDAL',
      title: 'Voted "Better Than Lincoln’s Newspaper" by 19% of Polled Readers',
      org: 'Historical Time-Travel Pollster Guild',
      citation: 'A historic mandate achieved in our completely scientific front-page poll with zero bias and four tremendous options.',
      vote: 'APPROVAL: 104% TOTAL'
    },
    {
      year: 1776,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'FOUNDING TROPHY',
      title: 'Founding Fathers’ Choice Award for Early Patriotic Serif Fonts',
      org: 'Continental Broadsheet & Quill Society',
      citation: 'Praised in Philadelphia for debuting deep navy borders, crimson banners, and seven golden stars right on schedule.',
      vote: 'SINCE: DAY ONE'
    }
  ];

  const EXTRA_MINT_AWARDS = [
    {
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'BRAND-NEW GOLD',
      title: 'Emergency Gold Medal for Being Clicked by an Extremely Smart Reader',
      org: 'Bureau of Instant Self-Congratulation',
      citation: 'Freshly minted this very second in honor of a visitor with impeccable taste in satirical journalism.'
    },
    {
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'INSTANT TROPHY',
      title: 'The Heavy Brass Cup for Most Trophies Owned by One Website',
      org: 'International Shelf-Reinforcement Guild',
      citation: 'Awarded automatically whenever our trophy shelf requires structural steel beams to prevent collapse.'
    },
    {
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'DIAMOND RIBBON',
      title: 'Distinguished Citation for Zero Horizontal Scrollbars Since 2026',
      org: 'Web Broadsheet Alignment Commission',
      citation: 'Celebrated for boldly eliminating slide bars and duplicate menu tabs in a historic triumph of clean navigation.'
    },
    {
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'PLATINUM MEDAL',
      title: 'Supreme Sarcasm Purity Medallion (104% Certified Organic)',
      org: 'World Irony & Deadpan Standards Board',
      citation: 'Verified laboratory-grade sarcasm with zero repeated paragraphs and 100% genuine eye-roll potency.'
    },
    {
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'GRAND PRIX',
      title: 'Grand Prix for Fastest Press Release Roast in the Western Hemisphere',
      org: 'Committee for Puncturing Corporate Buzzwords',
      citation: 'Recognized for translating "proactive strategic recalibration" back into "oops" in under 1.4 seconds.'
    }
  ];

  let mintCursor = 0;

  function renderAwards() {
    if (!awardsGrid) return;

    const filtered = FAKE_AWARDS.filter((item) => {
      if (activeAwardFilter === 'all') return true;
      if (activeAwardFilter === 'historic') return item.year <= 2019;
      return item.type === activeAwardFilter;
    });

    awardsGrid.innerHTML = filtered
      .map(
        (item) => `
          <article class="award-card award-card--${item.tone} ${item.isFresh ? 'award-card--fresh' : ''}">
            <div class="award-card-top">
              <span class="award-medal-seal" aria-hidden="true">${item.icon}</span>
              <div class="award-meta-badges">
                <span class="award-year-pill">${item.year}</span>
                <span class="award-type-tag">★ ${escapeHtml(item.badge)}</span>
              </div>
            </div>
            <h3 class="award-title">${escapeHtml(item.title)}</h3>
            <p class="award-org">${escapeHtml(item.org)}</p>
            <p class="award-citation">"${escapeHtml(item.citation)}"</p>
            <div class="award-card-footer">
              <span>${escapeHtml(item.vote)}</span>
              <span>100% FAKE SATIRE</span>
            </div>
          </article>
        `
      )
      .join('');

    if (awardsTotalStat) awardsTotalStat.textContent = String(totalAwardsCount);
    if (awardsGoldStat) awardsGoldStat.textContent = String(goldMedalsCount);
    if (navAwardsCount) navAwardsCount.textContent = String(totalAwardsCount);
  }

  if (awardsFilters) {
    awardsFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-award-filter]');
      if (!btn) return;
      activeAwardFilter = btn.getAttribute('data-award-filter') || 'all';
      awardsFilters.querySelectorAll('.award-filter-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderAwards();
    });
  }

  if (mintAwardBtn) {
    mintAwardBtn.addEventListener('click', () => {
      const template = EXTRA_MINT_AWARDS[mintCursor % EXTRA_MINT_AWARDS.length];
      mintCursor += 1;
      totalAwardsCount += 1;
      if (template.type === 'gold') goldMedalsCount += 1;

      FAKE_AWARDS.unshift({
        ...template,
        year: 2026,
        title: `${template.title} (#${totalAwardsCount})`,
        vote: 'JUST MINTED · 104% UNANIMOUS',
        isFresh: true
      });

      activeAwardFilter = 'all';
      if (awardsFilters) {
        awardsFilters.querySelectorAll('.award-filter-btn').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-award-filter') === 'all');
        });
      }
      renderAwards();
      showToast(`🏆 NEW FAKE MEDAL #${totalAwardsCount} ADDED TO THE TROPHY VAULT!`);
    });
  }

  document.querySelectorAll('[data-scroll-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-scroll-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Initial render
  renderDateline();
  renderTicker();
  renderCategoryTabs();
  renderArticles();
  renderAwards();
  renderPoll();
  generateHeadline();
  renderArchiveControls();
  loadArchiveAndLatestEdition();
})();
