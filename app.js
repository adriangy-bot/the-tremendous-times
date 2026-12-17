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
  renderPoll();
  generateHeadline();
  renderArchiveControls();
  loadArchiveAndLatestEdition();
})();
