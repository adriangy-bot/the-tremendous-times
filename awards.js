// ============================================================================
// THE TREMENDOUS TIMES — Hall of Tremendous Prizes & Medals Controller
// ============================================================================

(function () {
  const awardsGrid = document.getElementById('awardsGrid');
  const awardsFilters = document.getElementById('awardsFilters');
  const mintAwardBtn = document.getElementById('mintAwardBtn');
  const mintAwardBtnBottom = document.getElementById('mintAwardBtnBottom');
  const awardsTotalStat = document.getElementById('awardsTotalStat');
  const awardsGoldStat = document.getElementById('awardsGoldStat');
  const navAwardsCount = document.getElementById('navAwardsCount');
  const toastEl = document.getElementById('toast');

  const awardModal = document.getElementById('awardModal');
  const awardModalYear = document.getElementById('awardModalYear');
  const awardModalBadge = document.getElementById('awardModalBadge');
  const awardModalTitle = document.getElementById('awardModalTitle');
  const awardModalImg = document.getElementById('awardModalImg');
  const awardModalCaption = document.getElementById('awardModalCaption');
  const awardModalOrg = document.getElementById('awardModalOrg');
  const awardModalCitation = document.getElementById('awardModalCitation');
  const awardModalSpeech = document.getElementById('awardModalSpeech');
  const prevAwardBtn = document.getElementById('prevAwardBtn');
  const nextAwardBtn = document.getElementById('nextAwardBtn');

  let activeAwardFilter = 'all';
  let totalAwardsCount = 147;
  let goldMedalsCount = 89;
  let currentAwardId = null;

  const FAKE_AWARDS = [
    {
      id: 'aw-1',
      year: 2026,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'PLATINUM TROPHY',
      image: './images/awards/trophy-allcaps-pulitzer.jpg',
      title: 'The Pulitzer-Adjacent Platinum Trophy for Loudest Use of ALL CAPS',
      org: 'Academy of Extremely Confident Journalism',
      citation: 'Honored for proving that if a headline is capitalized firmly enough, nobody dares ask a follow-up question.',
      speech: 'Receiving this 42-pound platinum megaphone-press trophy, our Editor-in-Chief thanked our broken Caps Lock key, our loyal readers, and rival broadsheets whose timid lowercase headlines made victory effortless.',
      vote: 'VOTE: 104% UNANIMOUS'
    },
    {
      id: 'aw-2',
      year: 2026,
      type: 'gold',
      tone: 'crimson',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      image: './images/awards/medal-104-polling.jpg',
      title: '104%-Verified Polling Excellence Gold Medallion',
      org: 'International Society of Creative Mathematics',
      citation: 'Awarded for bravely breaking past the outdated 100% ceiling that has held rival pollsters back since the Bronze Age.',
      speech: 'Conventional statisticians told us percentages had to add up to 100. We fired the calculator, polled our own break room twice, and proudly brought home the heaviest gold medallion in survey history.',
      vote: 'MARGIN OF ERROR: 0.00%'
    },
    {
      id: 'aw-3',
      year: 2025,
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'GRAND CROSS',
      image: './images/awards/medal-velvet-podium.jpg',
      title: 'Golden Podium Cross for Heroic Refusal to Issue Corrections',
      org: 'Institute of Unshakeable Certainty',
      citation: 'Recognized for seamlessly upgrading yesterday’s accidental typos into "bold, next-generation facts" before lunch.',
      speech: 'Why print a tiny sad correction box on page 19 when you can stand tall behind a mahogany podium surrounded by nine microphones and insist reality simply hasn’t caught up yet?',
      vote: 'CORRECTIONS ISSUED: 0'
    },
    {
      id: 'aw-4',
      year: 2025,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      image: './images/awards/trophy-sunshine-weather.jpg',
      title: 'World Championship Medal for Rebranding Blizzards as "100% Sunshine"',
      org: 'National Meteorological Spin Guild',
      citation: 'Unanimously cited for ignoring barometers, snowplows, and physics to keep morale gloriously partly sunny.',
      speech: 'Even as two feet of snow buried the award podium and three penguins wandered past the press pool, our weather desk never blinked—delivering championship warmth strictly through positive attitude.',
      vote: 'FORECAST ACCURACY: VIBES'
    },
    {
      id: 'aw-5',
      year: 2024,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'DIAMOND TROPHY',
      image: './images/awards/trophy-upside-down-chart.jpg',
      title: 'The Upside-Down Trading Monitor Diamond Medallion',
      org: 'Wall Street Creative Optimism Exchange',
      citation: 'For pioneering the 180-degree screen flip that immediately converted a 786-point selloff into a soaring bull rally.',
      speech: 'Bear markets are strictly an orientation problem. With two Phillips screws and a bold golden frame, our financial bureau restored historic prosperity before the afternoon closing bell.',
      vote: 'BULLISH RATING: AAA++'
    },
    {
      id: 'aw-6',
      year: 2024,
      type: 'citation',
      tone: 'navy',
      icon: '🏅',
      badge: 'SPECIAL CITATION',
      image: './images/awards/medal-covfefe-coffee.jpg',
      title: 'Best Investigative Reporting Conducted Entirely From the Break Room',
      org: 'Beltway Espresso & Rumor Association',
      citation: 'Praised for uncovering breathtaking scoops without once leaving the proximity of the office pastry tray.',
      speech: 'Rival reporters wear out their shoes chasing press buses in the rain. Our investigative unit achieved vastly superior results while guarding the espresso machine and sampling every glazed cruller.',
      vote: 'ESPRESSOS CONSUMED: 412'
    },
    {
      id: 'aw-7',
      year: 2023,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'SUPREME GOLD STAR',
      image: './images/awards/medal-golden-typewriter.jpg',
      title: 'Supreme Gold Star for Most Superlatives Squeezed Into One Sentence',
      org: 'Society for Excessive & Tremendous Adjectives',
      citation: 'Set an unbeaten record by fitting "historic," "unprecedented," "bigly," and "tremendous" into a nine-word subhead.',
      speech: 'Modest adjectives are for newspapers with tiny trophy cabinets. We remain committed to delivering the biggest, most historic, frankly unbelievable modifiers in modern English.',
      vote: 'ADJECTIVE DENSITY: 98%'
    },
    {
      id: 'aw-8',
      year: 2023,
      type: 'citation',
      tone: 'crimson',
      icon: '🎖️',
      badge: 'COURAGE RIBBON',
      image: './images/awards/medal-covfefe-coffee.jpg',
      title: 'The 2:14 AM Covfefe Night-Shift Courage Ribbon',
      org: 'Overnight Copy-Editors & Insomnia Union',
      citation: 'For standing watch over America’s strangest late-night dispatches with trembling hands and quadruple-shot lattes.',
      speech: 'While ordinary citizens slept peacefully, our overnight desk brewed pot after pot of dark roast so America could wake up to deeply sarcastic analysis before 6 AM.',
      vote: 'SLEEP LOST: WORTH IT'
    },
    {
      id: 'aw-9',
      year: 2022,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'PEACE PRIZE (ISH)',
      image: './images/awards/trophy-peace-conference.jpg',
      title: 'Nobel Peace Prize (Self-Nominated, Self-Awarded, Unanimous)',
      org: 'The Tremendous Times Own Conference Room',
      citation: 'Voted 6–0 after our editorial board courageously locked the conference room door before any skeptics arrived.',
      speech: 'The ceremony was moving, dignified, and held promptly between our 11 AM budget huddle and lunch delivery. Nobody present objected, confirming 100% global consensus.',
      vote: 'JURY: ALL OF US'
    },
    {
      id: 'aw-10',
      year: 2022,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      image: './images/awards/medal-brass-scissors.jpg',
      title: 'Golden Brass-Scissors Medal for Most Dramatic Distraction Ribbon-Cutting',
      org: 'Civic Optics & Podium Choreography Committee',
      citation: 'Honored for masterfully documenting officials cutting ribbons in front of projects that do not technically exist yet.',
      speech: 'Whenever a policy memo gets awkward, nothing restores public optimism like four-foot solid-gold scissors and a fresh spool of satin crimson ribbon.',
      vote: 'APPLAUSE TRACK: MAXIMUM'
    },
    {
      id: 'aw-11',
      year: 2021,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'LIFETIME CUP',
      image: './images/awards/trophy-hall-hero.jpg',
      title: 'Lifetime Achievement Cup for Making Rival Broadsheets Audibly Sigh',
      org: 'Association of Extremely Modest Newspapers',
      citation: 'Celebrated for skipping 2,000 words of polite Georgetown throat-clearing and going straight for the punchline.',
      speech: 'We had to install a second marble balcony just to fit this cup alongside our other 146 trophies. Structural engineers remain deeply impressed—and mildly terrified.',
      vote: 'RIVAL SALTS: RECORD HIGH'
    },
    {
      id: 'aw-12',
      year: 2020,
      type: 'citation',
      tone: 'gold',
      icon: '🎖️',
      badge: 'SOURCE CITATION',
      image: './images/awards/medal-velvet-podium.jpg',
      title: 'The "Everyone Says So" Medallion for Anonymous Sourcing Excellence',
      org: 'International Guild of Guys Named John Barron',
      citation: 'Recognized for quoting unnamed insiders who heroically confirmed that other unnamed insiders are totally winging it.',
      speech: 'A source extremely close to our trophy committee—who requested total anonymity while accepting this medal—called our reporting "easily the best in human memory."',
      vote: 'SOURCES NAMED: ZERO'
    },
    {
      id: 'aw-13',
      year: 2019,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      image: './images/awards/medal-104-polling.jpg',
      title: 'Best Sportsmanship Medal (Won Exclusively by Refusing to Lose)',
      org: 'Global Handshake & Tallest-Podium Federation',
      citation: 'Secured first place after challenging the scoreboard, the referee, and the basic concept of second place.',
      speech: 'We accept this gold medal with characteristic grace—and formally demand an investigation into why they didn’t make the podium six inches taller.',
      vote: 'RANKING: #1 ALWAYS'
    },
    {
      id: 'aw-14',
      year: 2018,
      type: 'citation',
      tone: 'crimson',
      icon: '🎖️',
      badge: 'PLATINUM RIBBON',
      image: './images/awards/trophy-allcaps-pulitzer.jpg',
      title: 'Platinum Eyebrow-Furrow Award for Congressional Hearing Coverage',
      org: 'C-SPAN Dramatic Zoom Society',
      citation: 'For documenting 47 consecutive hours of lawmakers waving poster-sized tweets while solving zero actual bills.',
      speech: 'Capitol Hill delivers pure theater every weekday, and our correspondents never miss a single dramatically timed sip of water or outraged binder slam.',
      vote: 'BILLS PASSED: STILL 0'
    },
    {
      id: 'aw-15',
      year: 2017,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'DOUBLE CROWN',
      image: './images/awards/trophy-golden-escalator.jpg',
      title: 'The Golden Escalator Architecture & Satire Double Crown',
      org: 'Marble, Gold Leaf & Velvet Rope Foundation',
      citation: 'Honored for bringing maximum brass trim, crimson borders, and royal broadsheet drama to everyday newsstands.',
      speech: 'Lesser publications settle for plain gray layouts. We insisted on velvet ropes, gleaming brass railings, and enough gold leaf to blind a rival editor from across the avenue.',
      vote: 'GOLD TRIM: 24 KARAT'
    },
    {
      id: 'aw-16',
      year: 2016,
      type: 'gold',
      tone: 'navy',
      icon: '🥇',
      badge: 'GOLD MEDAL',
      image: './images/awards/trophy-upside-down-chart.jpg',
      title: 'Grand Prize for Most Generous $0.00 Subscription Model in History',
      org: 'World Coalition of Free Broadsheets',
      citation: 'Celebrated for offering three VIP pricing tiers—all boldly priced at $0/month—while still bragging about our generosity.',
      speech: 'Our accountants begged us to charge at least a dollar. We heroically overruled them so every reader on Earth can enjoy VIP Platinum Ultra satire for zero dollars flat.',
      vote: 'PRICE: FREE (GENEROUS)'
    },
    {
      id: 'aw-17',
      year: 2012,
      type: 'citation',
      tone: 'gold',
      icon: '🏅',
      badge: 'HINDSIGHT MEDAL',
      image: './images/awards/medal-brass-scissors.jpg',
      title: 'Distinguished Medal for Predicting 2026 (Retroactively Edited Today)',
      org: 'Center for 100% Accurate Hindsight',
      citation: 'Awarded for a remarkably prophetic 2012 column whose text was thoughtfully updated roughly twelve minutes ago.',
      speech: 'Foresight is easy when you keep an active text editor and zero shame. Our 2012 archive remains undefeated at calling every twist of 2026.',
      vote: 'ACCURACY: RETROACTIVE'
    },
    {
      id: 'aw-18',
      year: 2008,
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'TYPOGRAPHY CUP',
      image: './images/awards/medal-golden-typewriter.jpg',
      title: 'Grand Trophy for Boldest Crimson Exclamation Points in Print',
      org: 'American Typographical Volume League',
      citation: 'Honored for proving that subtle lowercase headlines are for quitter broadsheets with low circulation energy.',
      speech: 'Every exclamation point we print is hand-forged in bold display type and tested at 118 decibels before reaching the front page.',
      vote: 'DECIBELS: 118 dB'
    },
    {
      id: 'aw-19',
      year: 1999,
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'MILLENNIUM MEDAL',
      image: './images/awards/trophy-sunshine-weather.jpg',
      title: 'Y2K Survival & Premature Victory Lap Gold Medallion',
      org: 'Millennium Podium & Confetti Commission',
      citation: 'Declared victory over the Y2K bug on December 29, 1999—three full days ahead of rival papers still checking clocks.',
      speech: 'Why wait for midnight on December 31 when you can pop the confetti early, claim total technological mastery, and beat traffic home?',
      vote: 'EARLY BY: 72 HOURS'
    },
    {
      id: 'aw-20',
      year: 1986,
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'ARCHIVE HONOR',
      image: './images/awards/trophy-hall-hero.jpg',
      title: 'Best Newspaper That Definitely Already Existed Before This Week',
      org: 'Retroactive Broadsheet Archives Board',
      citation: 'Officially certified as a storied multi-century institution despite proudly carrying "VOL. 1, NO. 1" on every issue.',
      speech: 'Every day is Volume 1, Number 1 when your journalism feels eternally historic—and when nobody remembers how to change the dateline number.',
      vote: 'VOLUME: FOREVER NO. 1'
    },
    {
      id: 'aw-21',
      year: 1969,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'LUNAR TROPHY',
      image: './images/awards/trophy-lunar-founding.jpg',
      title: 'First Satire Broadsheet Technically Read on the Moon (Pending Reply)',
      org: 'Lunar Newsstand & Space Podium Council',
      citation: 'We mailed NASA a complimentary copy in 1969 and are treating their lack of a return receipt as enthusiastic confirmation.',
      speech: 'One small step for journalism, one giant leap for unverified circulation bragging rights across the Sea of Tranquility.',
      vote: 'GRAVITY: OPTIONAL'
    },
    {
      id: 'aw-22',
      year: 1924,
      type: 'gold',
      tone: 'crimson',
      icon: '🥇',
      badge: 'GOLD TYPEWRITER',
      image: './images/awards/medal-golden-typewriter.jpg',
      title: 'The Golden Typewriter Ribbon for Zero Typos (Artistic Ones Excluded)',
      org: 'Antique Ink & Brass Keys Syndicate',
      citation: 'Recognized for coining bold new vocabulary whenever a tired correspondent accidentally leaned on the keyboard.',
      speech: 'Dictionaries merely describe the past. Whenever our keys slip at 2 AM, lexicographers simply grab a notebook and thank us later.',
      vote: 'SPELLCHECK: OVERRULED'
    },
    {
      id: 'aw-23',
      year: 1865,
      type: 'citation',
      tone: 'navy',
      icon: '🏅',
      badge: 'HISTORIC MEDAL',
      image: './images/awards/trophy-peace-conference.jpg',
      title: 'Voted "Better Than Lincoln’s Newspaper" by 19% of Polled Readers',
      org: 'Historical Time-Travel Pollster Guild',
      citation: 'A historic mandate achieved in our completely scientific front-page poll with zero bias and four tremendous options.',
      speech: 'Honest Abe had a great run, no question, tremendous beard—but did his broadsheet have an animated breaking-news ticker? Exactly.',
      vote: 'APPROVAL: 104% TOTAL'
    },
    {
      id: 'aw-24',
      year: 1776,
      type: 'trophy',
      tone: 'gold',
      icon: '🏆',
      badge: 'FOUNDING TROPHY',
      image: './images/awards/trophy-lunar-founding.jpg',
      title: 'Founding Fathers’ Choice Award for Early Patriotic Serif Fonts',
      org: 'Continental Broadsheet & Quill Society',
      citation: 'Praised in Philadelphia for debuting deep navy borders, crimson banners, and seven golden stars right on schedule.',
      speech: 'When drafting bold declarations, font weight matters. Our colonial printers delivered crisp gold-trimmed sarcasm before ink was even dry in Pennsylvania.',
      vote: 'SINCE: DAY ONE'
    }
  ];

  const EXTRA_MINT_AWARDS = [
    {
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'BRAND-NEW GOLD',
      image: './images/awards/medal-104-polling.jpg',
      title: 'Emergency Gold Medal for Being Clicked by an Extremely Smart Reader',
      org: 'Bureau of Instant Self-Congratulation',
      citation: 'Freshly minted this very second in honor of a visitor with impeccable taste in satirical journalism.',
      speech: 'Thank you for pressing the shiny red button! Our foundry was already preheated and standing by to cast another 24-karat medal in your honor.'
    },
    {
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'INSTANT TROPHY',
      image: './images/awards/trophy-hall-hero.jpg',
      title: 'The Heavy Brass Cup for Most Trophies Owned by One Website',
      org: 'International Shelf-Reinforcement Guild',
      citation: 'Awarded automatically whenever our trophy shelf requires structural steel beams to prevent collapse.',
      speech: 'Carpenters begged us to stop winning prizes. We politely declined and ordered three more marble pedestals.'
    },
    {
      type: 'citation',
      tone: 'navy',
      icon: '🎖️',
      badge: 'DIAMOND RIBBON',
      image: './images/awards/trophy-golden-escalator.jpg',
      title: 'Distinguished Citation for Zero Horizontal Scrollbars & Zero Duplicate Tabs',
      org: 'Web Broadsheet Alignment Commission',
      citation: 'Celebrated for boldly eliminating slide bars and duplicate menu tabs in a historic triumph of clean navigation.',
      speech: 'Other websites cling to tiny horizontal scrollbars. We built a dedicated marble Trophy Hall page with its own gleaming AI illustrations.'
    },
    {
      type: 'gold',
      tone: 'gold',
      icon: '🥇',
      badge: 'PLATINUM MEDAL',
      image: './images/awards/medal-velvet-podium.jpg',
      title: 'Supreme Sarcasm Purity Medallion (104% Certified Organic)',
      org: 'World Irony & Deadpan Standards Board',
      citation: 'Verified laboratory-grade sarcasm with zero repeated paragraphs and 100% genuine eye-roll potency.',
      speech: 'Tested across 465 completely unique paragraphs with zero recycled punchlines—our satire lab remains undefeated.'
    },
    {
      type: 'trophy',
      tone: 'crimson',
      icon: '🏆',
      badge: 'GRAND PRIX',
      image: './images/awards/medal-brass-scissors.jpg',
      title: 'Grand Prix for Fastest Press Release Roast in the Western Hemisphere',
      org: 'Committee for Puncturing Corporate Buzzwords',
      citation: 'Recognized for translating "proactive strategic recalibration" back into "oops" in under 1.4 seconds.',
      speech: 'Corporate PR departments hate this one simple trick: reading past their first buzzword and laughing out loud.'
    }
  ];

  let mintCursor = 0;
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2800);
  }

  function getFilteredAwards() {
    return FAKE_AWARDS.filter((item) => {
      if (activeAwardFilter === 'all') return true;
      if (activeAwardFilter === 'historic') return item.year <= 2019;
      return item.type === activeAwardFilter;
    });
  }

  function renderAwards() {
    if (!awardsGrid) return;
    const filtered = getFilteredAwards();

    awardsGrid.innerHTML = filtered
      .map(
        (item) => `
          <article
            class="award-card award-card--${item.tone} ${item.isFresh ? 'award-card--fresh' : ''}"
            data-award-id="${escapeHtml(item.id)}"
            tabindex="0"
            role="button"
            aria-label="Inspect prize: ${escapeHtml(item.title)}"
          >
            <div class="award-card-art-wrap">
              <img
                class="award-card-art"
                src="${escapeHtml(item.image)}"
                alt="AI trophy artwork for ${escapeHtml(item.title)}"
                loading="lazy"
              />
              <span class="award-year-overlay">${item.year}</span>
              <span class="award-seal-overlay" aria-hidden="true">${item.icon}</span>
            </div>
            <div class="award-card-body">
              <span class="award-type-tag">★ ${escapeHtml(item.badge)}</span>
              <h3 class="award-title">${escapeHtml(item.title)}</h3>
              <p class="award-org">${escapeHtml(item.org)}</p>
              <p class="award-citation">"${escapeHtml(item.citation)}"</p>
              <div class="award-card-footer">
                <span>${escapeHtml(item.vote)}</span>
                <span class="award-inspect-cta">SPEECH →</span>
              </div>
            </div>
          </article>
        `
      )
      .join('');

    if (awardsTotalStat) awardsTotalStat.textContent = String(totalAwardsCount);
    if (awardsGoldStat) awardsGoldStat.textContent = String(goldMedalsCount);
    if (navAwardsCount) navAwardsCount.textContent = String(totalAwardsCount);

    const allBtn = awardsFilters && awardsFilters.querySelector('[data-award-filter="all"]');
    if (allBtn) allBtn.textContent = `★ ALL PRIZES (${FAKE_AWARDS.length})`;
  }

  let pushedAwardHistory = false;
  let ignoreNextAwardPopstate = false;

  function openAwardModal(awardId, opts = {}) {
    const item = FAKE_AWARDS.find((a) => a.id === awardId);
    if (!item || !awardModal) return;
    const alreadyOpen = awardModal.classList.contains('open');
    currentAwardId = awardId;

    awardModalYear.textContent = String(item.year);
    awardModalBadge.textContent = `${item.icon} ${item.badge} · ${item.vote}`;
    awardModalTitle.textContent = item.title;
    awardModalImg.src = item.image;
    awardModalImg.alt = `AI trophy artwork for ${item.title}`;
    awardModalCaption.textContent = `🎨 AI Trophy Illustration · Awarded by ${item.org} (${item.year}) — 100% Fake Satire`;
    awardModalOrg.textContent = `PRESENTED BY: ${item.org}`;
    awardModalCitation.textContent = `"${item.citation}"`;
    awardModalSpeech.innerHTML = `<p><strong>Official Acceptance Speech:</strong> ${escapeHtml(item.speech)}</p>`;

    awardModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    const dialog = awardModal.querySelector('.modal-dialog');
    if (dialog) dialog.scrollTop = 0;

    if (window.location.protocol !== 'file:' && window.history && window.history.pushState && !opts.fromPopstate) {
      try {
        if (!alreadyOpen && !pushedAwardHistory) {
          window.history.pushState({ tttAwardModal: awardId }, '', window.location.href);
          pushedAwardHistory = true;
        } else if (window.history.replaceState) {
          window.history.replaceState({ tttAwardModal: awardId }, '', window.location.href);
        }
      } catch (_) {
        // Ignore history API restrictions
      }
    }
  }

  function closeAwardModal(opts) {
    if (!awardModal) return;
    const fromPopstate = Boolean(opts && typeof opts === 'object' && !opts.type && opts.fromPopstate);
    awardModal.classList.remove('open');
    document.body.style.overflow = '';
    if (fromPopstate) {
      pushedAwardHistory = false;
    } else if (pushedAwardHistory && window.location.protocol !== 'file:' && window.history && window.history.back) {
      pushedAwardHistory = false;
      ignoreNextAwardPopstate = true;
      window.history.back();
    }
  }

  window.addEventListener('popstate', (event) => {
    if (ignoreNextAwardPopstate) {
      ignoreNextAwardPopstate = false;
      return;
    }
    const st = event.state;
    if (st && st.tttAwardModal) {
      pushedAwardHistory = true;
      openAwardModal(st.tttAwardModal, { fromPopstate: true });
    } else if (awardModal && awardModal.classList.contains('open')) {
      closeAwardModal({ fromPopstate: true });
    } else {
      pushedAwardHistory = false;
    }
  });

  function navigateAward(direction) {
    const list = getFilteredAwards();
    if (!list.length) return;
    const idx = list.findIndex((a) => a.id === currentAwardId);
    const nextIdx = idx === -1 ? 0 : (idx + direction + list.length) % list.length;
    openAwardModal(list[nextIdx].id);
  }

  function mintNewAward() {
    const template = EXTRA_MINT_AWARDS[mintCursor % EXTRA_MINT_AWARDS.length];
    mintCursor += 1;
    totalAwardsCount += 1;
    if (template.type === 'gold') goldMedalsCount += 1;

    FAKE_AWARDS.unshift({
      ...template,
      id: `aw-mint-${totalAwardsCount}`,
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

  if (mintAwardBtn) mintAwardBtn.addEventListener('click', mintNewAward);
  if (mintAwardBtnBottom) {
    mintAwardBtnBottom.addEventListener('click', () => {
      mintNewAward();
      window.scrollTo({ top: 380, behavior: 'smooth' });
    });
  }

  if (awardsGrid) {
    awardsGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.award-card');
      if (card) openAwardModal(card.getAttribute('data-award-id'));
    });
    awardsGrid.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.award-card');
        if (card) {
          e.preventDefault();
          openAwardModal(card.getAttribute('data-award-id'));
        }
      }
    });
  }

  if (prevAwardBtn) prevAwardBtn.addEventListener('click', () => navigateAward(-1));
  if (nextAwardBtn) nextAwardBtn.addEventListener('click', () => navigateAward(1));

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAwardModal);
  });

  if (awardModal) {
    awardModal.addEventListener('click', (e) => {
      if (e.target === awardModal) closeAwardModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAwardModal();
    if (awardModal && awardModal.classList.contains('open')) {
      if (e.key === 'ArrowLeft') navigateAward(-1);
      if (e.key === 'ArrowRight') navigateAward(1);
    }
  });

  /* ==================== LATE-NIGHT DARK MODE & PWA ==================== */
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
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0b1222' : '#08245c');
    if (themeToggleBtn) {
      themeToggleBtn.textContent = isDark ? '☀️ DAY EDITION' : '🌙 LATE NIGHT';
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch (_) {}
    if (announce && typeof showToast === 'function') {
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
        await deferredInstallPrompt.userChoice;
      } catch (_) {}
      deferredInstallPrompt = null;
      installAppBtn.hidden = true;
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      installAppBtn.hidden = true;
    });
  }

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* ==================== SHARED BREAKING NEWS TICKER ==================== */
  const tickerTrack = document.getElementById('tickerTrack');

  function renderBreakingTicker(items) {
    if (!tickerTrack) return;
    const list =
      Array.isArray(items) && items.length > 0
        ? items
        : [
            { text: 'RETURN TO THE FRONT PAGE FOR TODAY\'S FULL 42-STORY SATIRE EDITION', articleId: '' },
          ];
    const buildSequence = () =>
      list
        .map((item) => {
          const artAttr = item && item.articleId ? ` data-article-id="${escapeHtml(item.articleId)}"` : '';
          return `<span class="ticker-item"${artAttr}>${escapeHtml((item && item.text) || '')}</span><span class="ticker-star" aria-hidden="true">★</span>`;
        })
        .join('');
    tickerTrack.innerHTML = buildSequence() + buildSequence();
  }

  if (tickerTrack) {
    tickerTrack.addEventListener('click', (e) => {
      const item = e.target.closest('.ticker-item');
      if (!item) return;
      const artId = item.getAttribute('data-article-id');
      if (artId) {
        window.location.href = `./index.html?article=${encodeURIComponent(artId)}`;
      } else {
        window.location.href = './index.html';
      }
    });
  }

  renderBreakingTicker(window.TREMENDOUS_TICKER || []);

  if (window.location.protocol !== 'file:') {
    fetch(`./articles.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload && Array.isArray(payload.ticker) && payload.ticker.length > 0) {
          renderBreakingTicker(payload.ticker);
        }
      })
      .catch(() => {});
  }

  renderAwards();
})();
