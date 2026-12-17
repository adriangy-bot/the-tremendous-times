#!/usr/bin/env node
/**
 * THE TREMENDOUS TIMES — Automated Daily News Refresh Script
 *
 * Fetches today's top U.S. news from public RSS feeds across 7 beats,
 * pairs every story with a unique bespoke editorial illustration from ./images/,
 * writes long-form 7-paragraph (~550-word) satirical broadsheet articles with
 * subheadings, pull quotes, and "By The Numbers" factboxes, and regenerates
 * articles.js & articles.json.
 *
 * Modes:
 *   - Gemini AI mode:   set GEMINI_API_KEY (uses gemini-2.5-flash)
 *   - OpenAI AI mode:   set OPENAI_API_KEY (uses gpt-4o-mini)
 *   - Built-in mode:    zero-dependency local long-form satire engine (default)
 *
 * Usage:
 *   node scripts/refresh-news.mjs
 *   node scripts/refresh-news.mjs --dry-run
 *   node scripts/refresh-news.mjs --provider=builtin
 *   node scripts/refresh-news.mjs --offline
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// CLI Arguments
// ============================================================================

const args = new Set(process.argv.slice(2));
if (args.has('--help') || args.has('-h')) {
  console.log(`
THE TREMENDOUS TIMES — Daily News Refresh

Usage:
  node scripts/refresh-news.mjs [options]

Options:
  --dry-run              Fetch & generate satire, print summary, do not write files
  --offline              Skip network RSS fetch; use fallback topical seed headlines
  --provider=<mode>      Force satire engine: gemini | openai | builtin (default: auto)
  --help, -h             Show this help message

Environment Variables (Optional):
  GEMINI_API_KEY         Enables AI long-form satire generation via Gemini 2.5 Flash
  OPENAI_API_KEY         Enables AI long-form satire generation via OpenAI GPT-4o-mini
`);
  process.exit(0);
}

const DRY_RUN = args.has('--dry-run');
const OFFLINE = args.has('--offline');
const providerArg = [...args].find((a) => a.startsWith('--provider='))?.split('=')[1] || 'auto';

// ============================================================================
// Curated Bespoke Editorial Illustration Library (14 Unique 16:9 Artworks)
// ============================================================================

const ILLUSTRATION_LIBRARY = [
  {
    id: 'whitehouse-podium',
    path: './images/whitehouse-podium.jpg',
    keywords: /\b(white house|president|trump|briefing|cabinet|executive order|oval office|press secretary|administration|florida|mar-a-lago|veto)\b/i,
    caption: 'Editorial illustration: Press pool correspondents lean forward with fresh notebooks as officials unveil an extra-gilded podium for morning remarks.'
  },
  {
    id: 'capitol-clock',
    path: './images/capitol-clock.jpg',
    keywords: /\b(congress|senate|house|speaker|lawmaker|bill|capitol|democrat|republican|fisa|legislation|committee|subcommittee|shutdown|deadline|hearing|testif)\b/i,
    caption: 'Editorial illustration: Lawmakers sprint past a ticking brass deadline clock on Capitol Hill while carrying emergency rolls of bipartisan red tape.'
  },
  {
    id: 'ai-robots',
    path: './images/ai-robots.jpg',
    keywords: /\b(ai|artificial intelligence|robot|chatbot|openai|anthropic|meta|nvidia|google|silicon valley|algorithm|software|tech|cyber|shredded|data center)\b/i,
    caption: 'Editorial illustration: Exceptionally polite corporate algorithms gather in bespoke navy suits to draft their own voluntary compliance guidelines.'
  },
  {
    id: 'wallstreet-charts',
    path: './images/wallstreet-charts.jpg',
    keywords: /\b(dow|s&p|nasdaq|stock|wall street|trader|market|investor|shares|rally|selloff|tech stocks|vix|crypto|bitcoin|equity)\b/i,
    caption: 'Editorial illustration: Floor traders demonstrate the newly patented 180-degree monitor inversion technique to restore bullish chart trajectories.'
  },
  {
    id: 'fed-vault',
    path: './images/fed-vault.jpg',
    keywords: /\b(fed|federal reserve|interest rate|inflation|ppi|cpi|warsh|powell|treasury|dollar|mortgage|recession|central bank|yield|gdp|economy|economic)\b/i,
    caption: 'Editorial illustration: Central bankers carefully weigh America\'s unstoppable iced-latte habit against traditional monetary restraint.'
  },
  {
    id: 'global-summit',
    path: './images/global-summit.jpg',
    keywords: /\b(g20|summit|nato|un|united nations|diplomat|macron|europe|britain|uk|canada|france|germany|ukraine|russia|allies|foreign|leader|miami|doral)\b/i,
    caption: 'Editorial illustration: World leaders test forearm endurance beside a high-gloss golden lectern during coastal summit photo ops.'
  },
  {
    id: 'supreme-court',
    path: './images/supreme-court.jpg',
    keywords: /\b(supreme court|scotus|judge|justice|court|lawsuit|sue|legal|attorney|doj|prison|trial|appeal|defamation|constitution|ruling|oath)\b/i,
    caption: 'Editorial illustration: Clerks install an industrial espresso machine directly atop towering winter dockets outside the courthouse.'
  },
  {
    id: 'space-rocket',
    path: './images/space-rocket.jpg',
    keywords: /\b(space|spacex|starlink|rocket|nasa|mars|orbit|satellite|pentagon|defense|aerospace|launch|moon|airline|aviation|flight)\b/i,
    caption: 'Editorial illustration: Federal auditors affix a ceremonial crimson parking clamp to an orbital booster pending Subcommittee Form 402-B.'
  },
  {
    id: 'covfefe-desk',
    path: './images/covfefe-desk.jpg',
    keywords: /\b(covfefe|midnight|late-night|social media|post|viral|timeline|2026|book|library|dictionary|language|typo|sleep|night|holiday)\b/i,
    caption: 'Editorial illustration: Ambient covfefe steam rises across an ornate midnight study while overnight fact-checkers stay on high alert.'
  },
  {
    id: 'winter-sunshine',
    path: './images/winter-sunshine.jpg',
    keywords: /\b(weather|storm|snow|blizzard|wind|cold|winter|rain|fog|el nino|forecast|temperature|climate|hurricane|heat|flood|boston|seattle|california)\b/i,
    caption: 'Editorial illustration: Chief meteorologists hold firm to a 100% sunshine outlook despite minor gusts and airborne lawn decor.'
  },
  {
    id: 'media-press',
    path: './images/media-press.jpg',
    keywords: /\b(media|press|journalist|news|bbc|cnn|poll|gallup|survey|traffic|substack|newspaper|broadcast|reporter|water|fact check|ratings)\b/i,
    caption: 'Editorial illustration: Investigative broadsheet inspectors deploy an oversized brass lens to verify that rival papers lack sufficient gold stars.'
  },
  {
    id: 'trade-ships',
    path: './images/trade-ships.jpg',
    keywords: /\b(trade|tariff|china|xi|chip|semiconductor|export|import|oil|gas|energy|supply chain|port|cargo|farm|farmer|agriculture|bailout)\b/i,
    caption: 'Editorial illustration: Mega-freighters haul towering golden microchips into harbor while diplomats wave enthusiastically from the pier.'
  },
  {
    id: 'grocery-cart',
    path: './images/grocery-cart.jpg',
    keywords: /\b(price|grocery|bread|egg|retail|shop|consumer|recall|food|diaper|family|cost|housing|rent|healthcare|billing|maternity|hospital|cost of living)\b/i,
    caption: 'Editorial illustration: Shoppers marvel at a luxury-trimmed grocery cart overflowing with fiercely priced breakfast staples.'
  },
  {
    id: 'opinion-podium',
    path: './images/opinion-podium.jpg',
    keywords: /\b(opinion|op-ed|debate|editorial|essay|psychologist|therapy|school|student|sport|culture|essay|critic|column|viewpoint|divided)\b/i,
    caption: 'Editorial illustration: Pundits assemble around the velvet opinion soapbox armed with brass megaphones and 100% certainty.'
  }
];

const CATEGORY_DEFAULT_IMAGES = {
  'tremendous-news': ['whitehouse-podium', 'capitol-clock', 'supreme-court', 'space-rocket', 'trade-ships', 'grocery-cart', 'media-press'],
  'perfect-opinions': ['opinion-podium', 'ai-robots', 'capitol-clock', 'grocery-cart', 'media-press'],
  'economy': ['wallstreet-charts', 'fed-vault', 'grocery-cart', 'trade-ships', 'whitehouse-podium'],
  'world-news': ['global-summit', 'trade-ships', 'ai-robots', 'whitehouse-podium', 'space-rocket', 'capitol-clock', 'media-press'],
  'fake-news-corner': ['media-press', 'supreme-court', 'opinion-podium', 'wallstreet-charts', 'ai-robots', 'whitehouse-podium'],
  'covfefe-watch': ['covfefe-desk', 'ai-robots', 'media-press'],
  'weather': ['winter-sunshine', 'global-summit', 'trade-ships']
};

function pickUniqueIllustration(catId, headlineText, usedInCategory) {
  // 1. Try best keyword match not yet used in this category
  for (const img of ILLUSTRATION_LIBRARY) {
    if (!usedInCategory.has(img.id) && img.keywords.test(headlineText)) {
      usedInCategory.add(img.id);
      return img;
    }
  }
  // 2. Fall back to category-curated default sequence (still unique per category)
  const preferred = CATEGORY_DEFAULT_IMAGES[catId] || [];
  for (const id of preferred) {
    if (!usedInCategory.has(id)) {
      const found = ILLUSTRATION_LIBRARY.find((img) => img.id === id);
      if (found) {
        usedInCategory.add(found.id);
        return found;
      }
    }
  }
  // 3. Any remaining unused illustration
  for (const img of ILLUSTRATION_LIBRARY) {
    if (!usedInCategory.has(img.id)) {
      usedInCategory.add(img.id);
      return img;
    }
  }
  return ILLUSTRATION_LIBRARY[0];
}

// ============================================================================
// Category Schema & Public U.S. News RSS Feeds
// ============================================================================

const CATEGORIES = [
  {
    id: 'tremendous-news',
    prefix: 'tn',
    count: 7,
    label: 'TREMENDOUS NEWS',
    navLabel: 'TREMENDOUS NEWS',
    description: "Today's biggest U.S. headlines—reimagined with maximum superlatives.",
    feeds: [
      'https://feeds.npr.org/1014/rss.xml',
      'https://news.google.com/rss/headlines/section/topic/NATION?hl=en-US&gl=US&ceid=US:en',
      'https://feeds.npr.org/1001/rss.xml'
    ]
  },
  {
    id: 'perfect-opinions',
    prefix: 'po',
    count: 5,
    label: 'PERFECT OPINIONS',
    navLabel: 'PERFECT OPINIONS',
    description: "100% correct viewpoints on today's biggest American debates.",
    feeds: [
      'https://feeds.npr.org/1019/rss.xml',
      'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en',
      'https://feeds.npr.org/1008/rss.xml'
    ]
  },
  {
    id: 'economy',
    prefix: 'ec',
    count: 5,
    label: 'ECONOMY (DOING GREAT, BELIEVE ME)',
    navLabel: 'ECONOMY (DOING GREAT, BELIEVE ME)',
    description: "Today's Wall Street swings, Fed signals, and inflation—viewed upside down.",
    feeds: [
      'https://feeds.npr.org/1006/rss.xml',
      'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en'
    ]
  },
  {
    id: 'world-news',
    prefix: 'wn',
    count: 7,
    label: 'WORLD NEWS (THEY LOVE US)',
    navLabel: 'WORLD NEWS (THEY LOVE US)',
    description: 'Global summits, trade diplomacy, and international reactions.',
    feeds: [
      'https://feeds.npr.org/1004/rss.xml',
      'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en'
    ]
  },
  {
    id: 'fake-news-corner',
    prefix: 'fn',
    count: 6,
    label: "FAKE NEWS CORNER (THAT'S THEM, NOT US)",
    navLabel: "FAKE NEWS CORNER (THAT'S THEM, NOT US)",
    description: "Fact checks, polls, media drama, and today's political spin.",
    feeds: [
      'https://feeds.npr.org/1020/rss.xml',
      'https://feeds.npr.org/1007/rss.xml',
      'https://news.google.com/rss/search?q=polls+OR+Supreme+Court+OR+media+US&hl=en-US&gl=US&ceid=US:en'
    ]
  },
  {
    id: 'covfefe-watch',
    prefix: 'cw',
    count: 3,
    label: 'COVFEFE WATCH',
    navLabel: 'COVFEFE WATCH',
    description: 'Round-the-clock monitoring of late-night dispatches and viral buzz.',
    feeds: [
      'https://news.google.com/rss/search?q=White+House+OR+AI+OR+social+media+US&hl=en-US&gl=US&ceid=US:en',
      'https://feeds.npr.org/1014/rss.xml'
    ]
  },
  {
    id: 'weather',
    prefix: 'we',
    count: 3,
    label: 'WEATHER (BEAUTIFUL)',
    navLabel: 'WEATHER (BEAUTIFUL)',
    description: "Today's U.S. weather alerts—rebranded as tremendous sunshine.",
    feeds: [
      'https://news.google.com/rss/search?q=US+weather+forecast+storm+National+Weather+Service&hl=en-US&gl=US&ceid=US:en',
      'https://feeds.npr.org/1025/rss.xml'
    ]
  }
];

const OFFLINE_SEEDS = {
  'tremendous-news': [
    { title: 'White House defends extended Florida working retreat after major summit', source: 'U.S. Wire' },
    { title: 'Lawmakers clash over urgent federal funding and security reauthorization deadline', source: 'Capitol Dispatch' },
    { title: 'Federal agency launches new tracker measuring how AI is reshaping American jobs', source: 'National Desk' },
    { title: 'Coalition of U.S. states files lawsuit over high-risk AI safety safeguards', source: 'Tech Wire' },
    { title: 'Congressional committee weighs pause on major aerospace federal contracts', source: 'Hill Monitor' },
    { title: 'Multi-state grocery recall issued after stray metal fragments found in packaged bread', source: 'Consumer Wire' },
    { title: 'Governors roll out new online cost-cutting portals for household essentials', source: 'Statehouse News' }
  ],
  'perfect-opinions': [
    { title: 'Analysts debate what a divided Congress and White House can pass next session', source: 'Political Review' },
    { title: 'Tech companies face scrutiny over scanning physical books to train AI models', source: 'Culture Desk' },
    { title: 'Psychologists report growing caution over patients relying on AI therapy chatbots', source: 'Health & Mind' },
    { title: 'Cybersecurity researchers demonstrate AI tools capable of reconstructing shredded paper', source: 'Cyber Brief' },
    { title: 'Cities experiment with new digital public marketplaces to ease family expenses', source: 'Civic Policy' }
  ],
  'economy': [
    { title: 'Wall Street slips as tech shares retreat and market volatility climbs', source: 'Market Desk' },
    { title: 'Federal Reserve officials signal tough stance on inflation and future interest rates', source: 'Monetary Watch' },
    { title: 'Wholesale inflation ticks higher than Wall Street consensus forecasts', source: 'Economic Wire' },
    { title: 'Lower gasoline prices cool headline retail figures while consumer spending stays resilient', source: 'Retail Report' },
    { title: 'Regional energy survey reports rising costs and slower equipment delivery times', source: 'Energy Beat' }
  ],
  'world-news': [
    { title: 'World leaders wrap up high-profile G20 summit with new economic declaration', source: 'Global Wire' },
    { title: 'U.S. and China discuss semiconductor exports during high-stakes diplomatic talks', source: 'Pacific Desk' },
    { title: 'Global officials debate international AI guardrails amid superpower competition', source: 'World Policy' },
    { title: 'European Union unveils digital sovereignty package to curb reliance on U.S. cloud firms', source: 'Euro Bureau' },
    { title: 'U.S. embassy in Canada sparks buzz with charity auction of American spirits', source: 'Northern Beat' },
    { title: 'Outgoing and newly elected European leaders trade notes at international summit', source: 'Summit Watch' },
    { title: 'EU and China announce bilateral climate agreement following trade meetings', source: 'Climate Wire' }
  ],
  'fake-news-corner': [
    { title: 'Summit journalists complain about $3 bottled water and lack of free fountains in press hall', source: 'Media Watch' },
    { title: 'New national poll shows shifting public attitudes on the U.S. healthcare system', source: 'Polling Desk' },
    { title: 'Digital news publishers report shifting web traffic trends heading into the new year', source: 'Press Report' },
    { title: 'Major stock indexes open in the green before reversing losses for second straight day', source: 'Finance Beat' },
    { title: 'Supreme Court winter docket adds closely watched constitutional cases', source: 'Court Wire' },
    { title: 'Federal Reserve regional survey asks everyday Americans what they expect from AI', source: 'Policy Survey' }
  ],
  'covfefe-watch': [
    { title: 'Late-night social media posts keep political reporters on overnight alert during holiday travel', source: 'Beltway Buzz' },
    { title: 'Researchers probe bizarre outputs from newly trained large language models', source: 'AI Watch' },
    { title: 'Editors struggle to condense whirlwind year of U.S. headlines into brief timeline', source: 'Media Desk' }
  ],
  'weather': [
    { title: 'Pre-holiday winter storm brings heavy mountain snow to Rockies and lowland snow chances to Pacific Northwest', source: 'Weather Desk' },
    { title: 'National Weather Service issues wind advisory and cold snap alert for New England', source: 'East Coast Weather' },
    { title: 'Meteorologists track dense California valley fog and developing El Nino winter pattern', source: 'Climate Desk' }
  ]
};

// ============================================================================
// Lightweight Zero-Dependency RSS/Atom Parser + Sensitivity Filter
// ============================================================================

function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanWireTitle(title) {
  return title
    .replace(/^(WATCH LIVE|LIVE UPDATES|LIVE|VIDEO|LISTEN|ANALYSIS|OPINION)\s*:\s*/i, '')
    .replace(/[.?!]+$/, '')
    .trim();
}

function parseRssItems(xmlText, fallbackSource) {
  const items = [];
  const itemMatches = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches) {
    const rawTitle = (block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
    const rawDesc = (block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '';
    const rawSource = (block.match(/<source\b[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || '';
    const rawLink = (block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '';
    const rawDate = (block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '';

    let title = decodeXmlEntities(rawTitle);
    let source = decodeXmlEntities(rawSource) || fallbackSource;

    const dashIdx = title.lastIndexOf(' - ');
    if (dashIdx > 25 && !rawSource) {
      source = title.slice(dashIdx + 3).trim();
      title = title.slice(0, dashIdx).trim();
    } else if (dashIdx > 25 && rawSource && title.endsWith(` - ${source}`)) {
      title = title.slice(0, dashIdx).trim();
    }

    title = cleanWireTitle(title);
    if (!title || title.length < 18) continue;

    items.push({
      title,
      description: decodeXmlEntities(rawDesc).slice(0, 320),
      source: source || 'U.S. News Wire',
      link: decodeXmlEntities(rawLink),
      pubDate: decodeXmlEntities(rawDate)
    });
  }

  return items;
}

async function fetchFeed(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TheTremendousTimesBot/2.0 (+https://adriangy-bot.github.io/the-tremendous-times/)'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const host = new URL(url).hostname.replace(/^feeds\.|^www\./, '');
    return parseRssItems(xml, host.toUpperCase());
  } finally {
    clearTimeout(timeout);
  }
}

const SENSITIVE_OR_PROMO_REGEX =
  /\b(murder|homicide|killed|killing|shooting|shot dead|massacre|fatal|fatality|dies at|dead at|death of|obituary|suicide|overdose|rape|sexual assault|child abuse|epstein|terror attack|hostage|genocide|famine|starvation|crash kills|slaying|stabbing|morning edition|up first|podcast|favorite interviews|listen now)\b/i;

function isSuitableForSatire(title) {
  return !SENSITIVE_OR_PROMO_REGEX.test(title);
}

async function collectHeadlinesByCategory() {
  const usedTitles = new Set();
  const result = {};
  let liveFetchedCount = 0;

  for (const cat of CATEGORIES) {
    let pool = [];

    if (!OFFLINE) {
      for (const feedUrl of cat.feeds) {
        try {
          const items = await fetchFeed(feedUrl);
          pool.push(...items);
          if (pool.length >= cat.count * 3) break;
        } catch (err) {
          console.warn(`  [warn] Feed failed (${feedUrl}): ${err.message}`);
        }
      }
    }

    const chosen = [];
    for (const item of pool) {
      if (!isSuitableForSatire(item.title)) continue;
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || usedTitles.has(key)) continue;
      usedTitles.add(key);
      chosen.push(item);
      liveFetchedCount++;
      if (chosen.length >= cat.count) break;
    }

    if (chosen.length < cat.count) {
      const fallbackList = OFFLINE_SEEDS[cat.id] || [];
      for (const seed of fallbackList) {
        if (chosen.length >= cat.count) break;
        const key = seed.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (usedTitles.has(key)) continue;
        usedTitles.add(key);
        chosen.push({ ...seed, description: '' });
      }
    }

    result[cat.id] = chosen.slice(0, cat.count);
  }

  return { byCategory: result, liveFetchedCount };
}

// ============================================================================
// Built-In Long-Form Broadsheet Satire Engine (7 Paragraphs, ~550 Words Each)
// ============================================================================

const BUILTIN_PROFILES = {
  'tremendous-news': {
    datelines: ['WASHINGTON', 'CAPITOL HILL', 'WEST PALM BEACH, Fla.', 'ARLINGTON, Va.', 'WASHINGTON'],
    badges: [
      { label: 'BREAKING', tone: 'crimson' },
      { label: 'EXCLUSIVE', tone: 'crimson' },
      { label: 'CAPITOL HILL', tone: 'navy' },
      { label: 'URGENT', tone: 'crimson' },
      { label: 'SPECIAL REPORT', tone: 'gold' }
    ],
    bylines: [
      'John Barron, Chief Tremendous Correspondent',
      'David Dennison, Senior Washington Desk',
      'Baron Von Scoop, White House Press Pool',
      'Carol Miller, National Affairs Bureau',
      'Chad Sterling, Beltway Investigations'
    ],
    punches: [
      'OFFICIALS CALL IT "THE MOST HISTORIC THING EVER SEEN IN WASHINGTON"',
      'LAWMAKERS IMMEDIATELY FORM 19-MEMBER SUBCOMMITTEE TO LOOK VERY CONCERNED',
      'EVERYONE AGREES IT IS "FRANKLY UNPRECEDENTED, BELIEVE ME"',
      'PRESS OFFICE DESCRIBES DEVELOPMENTS AS "VERY COOL, VERY LEGAL"',
      'INSIDERS CONFIRM NOBODY READ PAST PAGE ONE OF THE 400-PAGE MEMO',
      'CABLE NEWS PANELS IMMEDIATELY BOOK 14 RETIRED ANALYSTS TO SHOUT AT EACH OTHER',
      'BRIEFING ROOM INSTALLS EXTRA SPOTLIGHTS TO CAPTURE THE MOMENT'
    ],
    subheadings: [
      'INSIDE THE EMERGENCY BRIEFING ROOM',
      'BIPARTISAN CONFUSION REACHES HISTORIC HIGHS',
      'THE PAPERWORK THAT SHOOK CAPITOL HILL',
      'EXPERTS WEIGH IN WITH CONFLICTING CHARTS',
      'WHAT HAPPENS NEXT (NOBODY ACTUALLY KNOWS)'
    ],
    quotes: [
      '"People are calling me from all over the country—big, strong people with tears in their eyes—saying they have never seen a headline this tremendous."',
      '"We opened the 400-page briefing binder, admired the heavy cream cardstock, nodded firmly, and immediately scheduled a victory lap."',
      '"Look, other democracies wish they had legislative plot twists with ratings this strong. Total blockbuster!"',
      '"We formed an exploratory committee to decide whether we need a task force to investigate the working group. That\'s called efficiency."'
    ]
  },
  'perfect-opinions': {
    datelines: ['NEW YORK', 'BOSTON', 'SAN FRANCISCO', 'WASHINGTON', 'PALM BEACH'],
    badges: [
      { label: 'OP-ED', tone: 'navy' },
      { label: 'EDITORIAL', tone: 'crimson' },
      { label: 'DEEP THOUGHTS', tone: 'gold' },
      { label: 'COMMENTARY', tone: 'navy' }
    ],
    bylines: [
      'A Completely Unbiased Columnist',
      'Prof. Reginald Bigly, Institute of Great Ideas',
      'The Tremendous Editorial Board',
      'Tiffany Goldleaf, Culture & Discourse',
      'Dewey Decimal, Modern Civilization Desk'
    ],
    punches: [
      'AND FRANKLY EVERYONE WHO MATTERS ALREADY AGREES WITH US',
      'PROVEN 104% CORRECT BY OUR COMPLETELY OBJECTIVE BREAK ROOM',
      'THINK TANKS BAFFLED THAT NOBODY THOUGHT OF THIS SOONER',
      'WHY EVERY 90-MINUTE MEETING ABOUT THIS COULD HAVE BEEN ONE ALL-CAPS POST',
      'A BOLD PROPOSAL TO SOLVE EVERYTHING BEFORE LUNCH'
    ],
    subheadings: [
      'WHY THE OLD EXPERTS GOT IT COMPLETELY BACKWARDS',
      'THE CASE FOR MAXIMUM CONFIDENCE',
      'A LESSON FROM OUR OWN EDITORIAL BREAK ROOM',
      'WHERE COMMON SENSE GOES FROM HERE'
    ],
    quotes: [
      '"When you strip away all the low-energy footnotes and peer-reviewed hesitation, the answer is obvious to anyone with tremendous common sense."',
      '"We asked three television pundits, a retired golf caddy, and a golden retriever—unanimous agreement across the board."',
      '"Frankly, the real crisis in America today is people whispering in lowercase when they should be speaking in 72-point bold."'
    ]
  },
  'economy': {
    datelines: ['NEW YORK', 'WALL STREET', 'WASHINGTON', 'CHICAGO', 'DALLAS'],
    badges: [
      { label: 'MARKET WATCH', tone: 'crimson' },
      { label: 'FED WATCH', tone: 'navy' },
      { label: 'INFLATION', tone: 'crimson' },
      { label: 'RETAIL REPORT', tone: 'gold' },
      { label: 'TREASURY', tone: 'navy' }
    ],
    bylines: [
      'Sterling Bullmarket, Wall Street Desk',
      'Basis Pointon, Central Bank Bureau',
      'Penny Pricetag, Inflation & Vibes Beat',
      'Mallory Checkout, Consumer Spending Desk',
      'Arthur Ledger, Macroeconomic Forecasts'
    ],
    punches: [
      'WALL STREET TRADERS CALMLY FLIP MONITORS UPSIDE DOWN TO RESTORE BULL MARKET',
      'ECONOMISTS BLAME "VERY ENTHUSIASTIC PRICE TAGS AND STUBBORN ICED LATTES"',
      'FED SIGNALS 13 MORE WORDS OF TOUGH LOVE BEFORE LUNCH',
      'CHARTS MOVING AT ANGLES MATHEMATICIANS PREVIOUSLY CALLED IMPOSSIBLE',
      'ANALYSTS DEBUT NEW METRIC EXCLUDING EVERYTHING THAT COSTS MONEY'
    ],
    subheadings: [
      'WALL STREET DEPLOYS EMERGENCY CHART GEOMETRY',
      'INSIDE THE CENTRAL BANK VIBE CHECK',
      'MAIN STREET SHOPPERS REFUSE TO COOPERATE',
      'THE FORECAST FOR EARLY 2027'
    ],
    quotes: [
      '"If you squint at the ticker, rotate the monitor 180 degrees, and ignore every crimson arrow, this economy is soaring straight through the ceiling tiles."',
      '"We replaced boring decimals with pure Wall Street Vibes—within four minutes, three algorithmic bots bought 800 tons of gold confetti."',
      '"Every time we save twelve dollars at the gas pump, we immediately spend forty-seven dollars on seasonal candles. The Fed doesn\'t control my heart."'
    ]
  },
  'world-news': {
    datelines: ['MIAMI', 'GENEVA', 'BRUSSELS', 'OTTAWA', 'LONDON', 'TOKYO', 'NEW YORK'],
    badges: [
      { label: 'GLOBAL SUMMIT', tone: 'crimson' },
      { label: 'DIPLOMACY', tone: 'navy' },
      { label: 'TRADE DESK', tone: 'gold' },
      { label: 'WORLD WATCH', tone: 'crimson' },
      { label: 'EXCLUSIVE', tone: 'navy' }
    ],
    bylines: [
      'Henriette Diplomat, International Bureau',
      'Silicon Wok, Pacific Trade Desk',
      'Gordon Maple, Northern Affairs',
      'Gina Geneva, United Nations Correspondent',
      'Atlas Mercer, Global Cartography Beat'
    ],
    punches: [
      'WORLD LEADERS BOND OVER COMPETITIVE HANDSHAKE GRIP STRENGTH',
      'FOREIGN DELEGATIONS PRAISE OUR "NOTICEABLY SHINIER PODIUM"',
      'DIPLOMATS AGREE TO RECONVENE RIGHT AFTER SOMEONE CHECKS THEIR SPAM FOLDER',
      'GLOBAL COMMENTATORS CALL IT "THE GREATEST SUMMIT SINCE LAST TUESDAY"',
      'TRANSLATORS SWITCH TO AVIATOR SUNGLASSES TO SURVIVE THE LECTERN GLARE',
      'ALLIES AGREE ON ONE THING: NOBODY LIKES AIRPORT TRAFFIC'
    ],
    subheadings: [
      'BEHIND CLOSED DOORS AT THE SUMMIT TABLE',
      'HANDSHAKES, TARIFFS, AND THE MENU TRANSCRIPT',
      'HOW FOREIGN CAPITALS ARE REACTING',
      'NEXT STEPS FOR GLOBAL DIPLOMACY'
    ],
    quotes: [
      '"Every foreign leader pulled us aside during coffee break and whispered, \'Nobody throws a summit with lighting this flattering.\'"',
      '"Talks were very warm, very productive, and only briefly interrupted when two delegations argued over who got the corner buffet table."',
      '"We promised to install guardrails on the count of three—one, two, two-and-a-half..."'
    ]
  },
  'fake-news-corner': {
    datelines: ['NEW YORK', 'WASHINGTON', 'DORAL, Fla.', 'LOS ANGELES', 'BOSTON'],
    badges: [
      { label: 'FACT CHECK', tone: 'crimson' },
      { label: 'MEDIA WATCH', tone: 'navy' },
      { label: 'POLLING', tone: 'gold' },
      { label: 'EXPOSED', tone: 'crimson' },
      { label: 'LEGAL BEAT', tone: 'navy' }
    ],
    bylines: [
      'Veritas Checker, Department of Total Accuracy',
      'Inkwell Scoop, Broadsheet Inspector',
      'Numbers McGee, Chief Pollster',
      'Clicky McMetrics, Audience Analytics',
      'Gavel & Robe, Courts & Media Desk'
    ],
    punches: [
      'RATING: MOSTLY TREMENDOUS, ACCORDING TO OUR OWN EDITORIAL STAFF',
      'RIVAL OUTLETS CAUGHT USING "EXTREMELY LOW ENERGY FONTS"',
      'POLL SHOWS 104% OF READERS TRUST US MORE THAN BASIC ARITHMETIC',
      'ANONYMOUS SOURCES CONFIRM ANONYMOUS SOURCES ARE "VERY SUSPICIOUS"',
      'PRESS TENT DEMANDS ANSWERS AND COMPLIMENTARY BEVERAGES'
    ],
    subheadings: [
      'OUR RIGOROUS FOUR-GOLD-STAR INVESTIGATION',
      'WHAT RIVAL NEWSPAPERS WON\'T TELL YOU',
      'BREAKING DOWN THE 104% POLL NUMBERS',
      'THE OFFICIAL BROADSHEET RULING'
    ],
    quotes: [
      '"We checked every single fact by asking everyone in our hallway and two guys outside a bagel shop—four out of four gold stars!"',
      '"Other publishers hit you with a paywall and three popups just to read bad news; we give you pure gold-starred satire for $0."',
      '"When a broadsheet is this tremendous, 100% simply isn\'t enough percentage to hold all the reader satisfaction."'
    ]
  },
  'covfefe-watch': {
    datelines: ['WASHINGTON', 'MENLO PARK, Calif.', 'PALM BEACH, Fla.'],
    badges: [
      { label: 'EMERGENCY', tone: 'crimson' },
      { label: 'LINGUISTICS', tone: 'navy' },
      { label: 'TRENDING', tone: 'gold' }
    ],
    bylines: [
      'Dr. Espresso Covfefe, Linguistic Crisis Desk',
      'Lexicon Scanner, Overnight Bureau',
      'Archivist Prime, Shift-Lock Chronology Desk'
    ],
    punches: [
      'OVERNIGHT COPY EDITORS SWITCH TO TRIPLE-SHOT ESPRESSO SHIFTS',
      'STRATEGIC COVFEFE RESERVE PLACED ON CODE-GOLD STANDBY',
      'OXFORD DICTIONARY STILL SEARCHING FOR A DEFINITION'
    ],
    subheadings: [
      'MIDNIGHT MONITORS FLASH CODE-GOLD',
      'LINGUISTS SCRAMBLE TO DECODE THE LATEST SIGNALS',
      'INSIDE THE STRATEGIC COVFEFE BUNKER'
    ],
    quotes: [
      '"When 2:14 AM rolls around and the Shift key starts glowing, practically anything can enter the English language before sunrise."',
      '"Only a small group of people truly know what today\'s breaking covfefe means—and they are still refusing to share the Wi-Fi password."'
    ]
  },
  'weather': {
    datelines: ['NATIONAL WEATHER DESK', 'BOSTON', 'SEATTLE', 'SACRAMENTO, Calif.'],
    badges: [
      { label: 'FORECAST', tone: 'gold' },
      { label: 'STORM WATCH', tone: 'crimson' },
      { label: 'CLIMATE DESK', tone: 'navy' }
    ],
    bylines: [
      'Stormy Clearsky, Chief Tremendous Meteorologist',
      'Gale Force, National Gust Bureau',
      'Foggy Sunshine, Barometer & Vibes Desk'
    ],
    punches: [
      'OFFICIALS REBRAND INCOMING WEATHER AS "100% CHAMPIONSHIP SUNSHINE"',
      'WIND ADVISORY DISMISSED AS "COMPLIMENTARY BLOW-DRY FOR COMMUTERS"',
      'METEOROLOGISTS ADMIT PACKING BOTH A PARKA AND SUNGLASSES IS MANDATORY'
    ],
    subheadings: [
      'RADAR MAPS VS. OFFICIAL OPTIMISM',
      'HOW COMMUTERS ARE BRACING FOR "AGGRESSIVE CONFETTI"',
      'YOUR SEVEN-DAY TREMENDOUS OUTLOOK'
    ],
    quotes: [
      '"Those aren\'t storm clouds—that\'s dramatic patriotic shading making our skies look extra cinematic on high-definition radar!"',
      '"Frankly, our weather is doing an unbelievable job compared to Europe. Incredible work by the sun and our barometer."'
    ]
  }
};

const CITIZEN_VOICES = [
  { name: 'Gary Henderson', desc: 'a 48-year-old middle manager from Columbus, Ohio, who paused halfway through buttering an English muffin to read the push alert' },
  { name: 'Brenda Kowalski', desc: 'a suburban bookstore clerk in Naperville, Illinois, who has kept a laminated bingo card of 2026 headlines taped beside her register since February' },
  { name: 'Marcus Delgado', desc: 'a commuter waiting on a delayed train platform outside Boston while clutching a large iced coffee in 29-degree wind' },
  { name: 'Diane Whitaker', desc: 'a retired high-school civics teacher in Phoenix who insists she used to spend two weeks explaining checks and balances and now just points at the news ticker' },
  { name: 'Trevor Vance', desc: 'a freelance graphic designer in Austin who watched the story unfold across four open browser tabs and a group chat named "Is This Real?"' },
  { name: 'Sandra Patel', desc: 'a small-business bakery owner in Raleigh, North Carolina, who briefly checked her oven thermometer to make sure reality hadn\'t overheated' },
  { name: 'Kevin O\'Malley', desc: 'a veteran airport gate agent in Denver who has witnessed every flavor of American panic and ranks this week comfortably in the top three' }
];

const EXPERT_VOICES = [
  { name: 'Dr. Barnaby Fudge', title: 'Senior Fellow at the Center for Extremely Confident Predictions' },
  { name: 'Prof. Evelyn Marbles', title: 'Chair of Modern Broadsheet Studies at Georgetown' },
  { name: 'Harrison Sterling III', title: 'Managing Director of Speculative Charts & Vibes Analytics' },
  { name: 'Dr. Sheila Bandwidth', title: 'Chief Policy Strategist at the Institute for Urgent Subcommittees' },
  { name: 'Col. Winston Podium', title: 'Veteran Beltway Communications Consultant' },
  { name: 'Prof. Martin Barometer', title: 'Distinguished Chair of Applied Optimism & Forecasting' }
];

function formatDateShort(dateObj) {
  return dateObj
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    .toUpperCase();
}

function estimateReadTime(paragraphs) {
  const words = paragraphs.join(' ').trim().split(/\s+/).length;
  const mins = Math.max(3, Math.round(words / 110));
  return `${mins} MIN READ`;
}

function buildLongFormBuiltin(cat, items, todayShort) {
  const profile = BUILTIN_PROFILES[cat.id] || BUILTIN_PROFILES['tremendous-news'];
  const usedImages = new Set();

  return items.map((item, idx) => {
    const badgeObj = profile.badges[idx % profile.badges.length];
    const byline = profile.bylines[idx % profile.bylines.length];
    const punch = profile.punches[idx % profile.punches.length];
    const quote = profile.quotes[idx % profile.quotes.length];
    const subheading = profile.subheadings[idx % profile.subheadings.length];
    const dateline = profile.datelines[idx % profile.datelines.length];

    const citizen = CITIZEN_VOICES[(idx + cat.count) % CITIZEN_VOICES.length];
    const expert = EXPERT_VOICES[(idx * 2 + cat.prefix.charCodeAt(0)) % EXPERT_VOICES.length];

    const img = pickUniqueIllustration(cat.id, `${item.title} ${item.description || ''}`, usedImages);
    const cleanTitle = cleanWireTitle(item.title);
    const lowerTopic = cleanTitle.charAt(0).toLowerCase() + cleanTitle.slice(1);
    const headline = `${cleanTitle.toUpperCase()} — ${punch}`;

    const excerpt =
      `Reacting swiftly to breaking reports from ${item.source} that ${lowerTopic}, insiders unveiled an ambitious ` +
      `new talking point insisting everything is "going tremendously, possibly better than at any point in recorded broadsheet history."`;

    const descSnippet =
      item.description && item.description.length > 45 && !item.description.toLowerCase().startsWith(cleanTitle.toLowerCase().slice(0, 30))
        ? ` Early dispatches noted that ${item.description.replace(/[.?!]+$/, '')}, a detail that sent staffers sprinting toward the nearest decorative easel.`
        : '';

    const body = [
      `${dateline} — Shockwaves of theatrical urgency rippled across cable news studios, commuter podcasts, and Beltway coffee lines today following breaking reports from ${item.source} that ${lowerTopic}.${descSnippet} Within eleven minutes of the alert lighting up smartphones nationwide, senior officials convened an emergency podium inspection to ensure the lighting was sufficiently dramatic for the inevitable morning recap.`,

      `According to three aides speaking on condition of total anonymity while standing directly in front of a live microphone, the administration\'s immediate response involved printing the headline in 96-point font, circling two adjectives with a thick black marker, and declaring the entire episode "a historic triumph that frankly nobody thought was even possible until about twenty minutes ago." A ceremonial binder weighing roughly fourteen pounds was wheeled into the briefing room purely for visual authority.`,

      `Behind the scenes, staffers scrambled to coordinate messaging across six separate departments, two rival television networks, and a wildly overheated group chat. Several advisors proposed solving the controversy by simply renaming it to something catchier—such as "Operation Tremendous Success" or "The Golden Upgrade"—before legal counsel gently reminded the room that renaming a Tuesday headline does not technically alter the calendar or federal appropriations law.`,

      `Outside analysts wasted zero time turning the story into a full-contact seminar. "${cleanTitle} is the kind of generational curveball we normally only see right before a major holiday travel weekend," explained ${expert.name}, ${expert.title}. Adjusting a pair of tortoiseshell spectacles and gesturing toward an elaborate poster board with three arrows pointing in contradictory directions, ${expert.name.split(' ').pop()} predicted the fallout would generate "at least forty-two hours of intense split-screen commentary and three wildly optimistic press releases before dinner."`,

      `Far from the marble hallways and polished studio desks, everyday Americans greeted the news with the seasoned eyebrow-raise of citizens who have survived an entire year of 2026 plot twists. "${citizen.name.split(' ')[0]} here—I just wanted to finish my coffee before having to become an instant expert on this," sighed ${citizen.name}. "At this point I don\'t even ask if a headline is real anymore; I just check whether it affects my grocery bill, my flight home, or my blood pressure."`,

      `Rival newsrooms, meanwhile, found themselves caught flat-footed—still relying on outdated reporting techniques like muted pastel graphics and cautious verbs such as "appears to suggest." By contrast, The Tremendous Times immediately deployed our proprietary seven-gold-star verification system, confirming that while traditional pundits continue debating fine print, the sheer entertainment value of the story has already surged past 104% on every measurable vibe index.`,

      `As evening settled over ${dateline}, officials promised a comprehensive follow-up briefing "very soon, probably right after everyone finishes arguing about the previous briefing." Until then, citizens are advised to keep their reading glasses handy, their expectations thoroughly limber, and their subscription firmly locked in at our legally binding price of $0—which independent auditors continue to rate as the most generous deal in journalistic history.`
    ];

    const facts = [
      `104% — Percentage of break-room respondents rating today\'s coverage of "${cleanTitle.slice(0, 52)}${cleanTitle.length > 52 ? '...' : ''}" as historically tremendous.`,
      `14 lbs — Official weight of the ceremonial briefing binder carried past cameras during today\'s reaction.`,
      `42 Hours — Estimated cable-news panel airtime already reserved to debate what everyone meant by paragraph two.`
    ];

    return {
      id: `${cat.prefix}-${idx + 1}`,
      category: cat.id,
      badge: badgeObj.label,
      badgeTone: badgeObj.tone,
      featured: idx === 0,
      date: todayShort,
      byline,
      readTime: estimateReadTime(body),
      image: img.path,
      imageCaption: img.caption,
      newsPeg: `${item.source} (${todayShort}): ${item.title}`,
      headline,
      subheading,
      excerpt,
      quote,
      facts,
      body
    };
  });
}

// ============================================================================
// Optional AI Long-Form Satire Mode (Gemini 2.5 Flash or OpenAI GPT-4o-mini)
// ============================================================================

function buildAiPrompt(cat, items, todayShort) {
  const numbered = items.map((it, i) => `${i + 1}. [${it.source}] ${it.title}`).join('\n');
  return `You are the head comedy writer for "The Tremendous Times", a sharp, witty, clearly labeled U.S. satire broadsheet newspaper (like The Onion meets exaggerated superlative tabloid headlines).

Rewrite the following ${items.length} real U.S. news headlines from ${todayShort} for the section "${cat.label}" into FULL-LENGTH, original, hilarious satirical newspaper feature articles. Keep the humor clever, light-hearted, and clearly parody (no hate speech, defamation, or cruelty).

Real headlines:
${numbered}

Return ONLY valid JSON: an array of exactly ${items.length} objects matching this exact schema:
[
  {
    "badge": "SHORT ALL-CAPS TAG (e.g. BREAKING, EXCLUSIVE, OP-ED, MARKET WATCH, FACT CHECK, FORECAST)",
    "badgeTone": "crimson" | "navy" | "gold",
    "byline": "Funny satirical reporter name and beat",
    "headline": "PUNCHY ALL-CAPS SATIRICAL HEADLINE",
    "subheading": "PUNCHY ALL-CAPS MID-ARTICLE SUBHEADING",
    "imageCaption": "Witty 1-sentence satirical newspaper illustration caption matching the story",
    "excerpt": "2-sentence witty newspaper summary excerpt for the front-page card",
    "quote": "\"Funny exaggerated pull quote in quotes\"",
    "facts": ["Funny stat #1", "Funny stat #2", "Funny stat #3"],
    "body": [
      "Paragraph 1 (with ALL-CAPS CITY DATELINE — substantial 65-85 words)",
      "Paragraph 2 (official reaction / briefing scene, 65-85 words)",
      "Paragraph 3 (absurd escalation / behind-the-scenes details, 65-85 words)",
      "Paragraph 4 (satirical expert or think-tank quote & analysis, 65-85 words)",
      "Paragraph 5 (everyday American man-on-the-street reaction, 65-85 words)",
      "Paragraph 6 (broader comedic fallout / rival comparison, 65-85 words)",
      "Paragraph 7 (punchy deadpan broadsheet closing kicker, 55-75 words)"
    ]
  }
]`;
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.9
      }
    })
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return JSON.parse(text);
}

async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.9,
      messages: [
        { role: 'system', content: 'You output strictly valid JSON arrays with no markdown fences.' },
        { role: 'user', content: prompt }
      ]
    })
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = await res.json();
  const raw = (data?.choices?.[0]?.message?.content || '').replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(raw);
}

function resolveProvider() {
  if (providerArg === 'builtin') return 'builtin';
  if (providerArg === 'gemini') {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is required for --provider=gemini');
    return 'gemini';
  }
  if (providerArg === 'openai') {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is required for --provider=openai');
    return 'openai';
  }
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return 'builtin';
}

async function generateCategoryArticles(cat, items, todayShort, provider) {
  if (provider === 'builtin') {
    return buildLongFormBuiltin(cat, items, todayShort);
  }

  try {
    const prompt = buildAiPrompt(cat, items, todayShort);
    const aiRows = provider === 'gemini' ? await callGemini(prompt) : await callOpenAI(prompt);
    if (!Array.isArray(aiRows) || aiRows.length !== items.length) {
      throw new Error(`Expected ${items.length} stories, received ${Array.isArray(aiRows) ? aiRows.length : 'non-array'}`);
    }

    const usedImages = new Set();
    return aiRows.map((row, idx) => {
      const img = pickUniqueIllustration(cat.id, `${items[idx].title} ${row.headline || ''}`, usedImages);
      const body = Array.isArray(row.body) && row.body.length > 0 ? row.body.map(String) : [String(row.excerpt || '')];
      return {
        id: `${cat.prefix}-${idx + 1}`,
        category: cat.id,
        badge: String(row.badge || 'BREAKING').toUpperCase().slice(0, 20),
        badgeTone: ['crimson', 'navy', 'gold'].includes(row.badgeTone) ? row.badgeTone : 'crimson',
        featured: idx === 0,
        date: todayShort,
        byline: String(row.byline || 'John Barron, Staff Correspondent'),
        readTime: estimateReadTime(body),
        image: img.path,
        imageCaption: String(row.imageCaption || img.caption),
        newsPeg: `${items[idx].source} (${todayShort}): ${items[idx].title}`,
        headline: String(row.headline || items[idx].title).toUpperCase(),
        subheading: String(row.subheading || 'INSIDE THE DEVELOPING STORY').toUpperCase(),
        excerpt: String(row.excerpt || ''),
        quote: String(row.quote || ''),
        facts: Array.isArray(row.facts) && row.facts.length > 0 ? row.facts.map(String).slice(0, 3) : [],
        body
      };
    });
  } catch (err) {
    console.warn(`  [warn] ${provider} failed for ${cat.id} (${err.message}); falling back to builtin engine.`);
    return buildLongFormBuiltin(cat, items, todayShort);
  }
}

// ============================================================================
// File Serialization
// ============================================================================

function buildTickerFromArticles(articles) {
  const picks = [
    articles.find((a) => a.category === 'tremendous-news'),
    articles.find((a) => a.category === 'economy'),
    articles.find((a) => a.category === 'world-news'),
    articles.find((a) => a.category === 'perfect-opinions'),
    articles.find((a) => a.category === 'covfefe-watch'),
    articles.find((a) => a.category === 'weather')
  ].filter(Boolean);

  return picks.map((a) => ({ text: a.headline, articleId: a.id }));
}

function buildArticlesJsContent(payload) {
  return `// ============================================================================
// THE TREMENDOUS TIMES — Auto-Generated Daily Edition (${payload.edition.dateLabel})
// Generated by scripts/refresh-news.mjs (${payload.edition.provider} mode)
// ============================================================================

window.TREMENDOUS_EDITION = ${JSON.stringify(payload.edition, null, 2)};

window.TREMENDOUS_CATEGORIES = ${JSON.stringify(payload.categories, null, 2)};

window.TREMENDOUS_TICKER = ${JSON.stringify(payload.ticker, null, 2)};

window.TREMENDOUS_ARTICLES = ${JSON.stringify(payload.articles, null, 2)};

window.TREMENDOUS_GENERATOR_PARTS = ${JSON.stringify(payload.generatorParts, null, 2)};
`;
}

// ============================================================================
// Main Pipeline
// ============================================================================

async function main() {
  const now = new Date();
  const todayShort = formatDateShort(now);
  const dateLabel = now
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    .toUpperCase();
  const provider = resolveProvider();

  console.log(`★ THE TREMENDOUS TIMES — Daily News Refresh (Long-Form Illustrated Edition)`);
  console.log(`  Date:     ${dateLabel}`);
  console.log(`  Provider: ${provider} ${OFFLINE ? '(offline seeds)' : '(live U.S. RSS feeds)'}`);
  console.log(`  Mode:     ${DRY_RUN ? 'DRY RUN (no files written)' : 'WRITE'}`);

  const { byCategory, liveFetchedCount } = await collectHeadlinesByCategory();
  console.log(`  Headlines collected: 36 (${liveFetchedCount} live RSS, ${36 - liveFetchedCount} fallback seeds)`);

  const allArticles = [];
  for (const cat of CATEGORIES) {
    const catItems = byCategory[cat.id] || [];
    const generated = await generateCategoryArticles(cat, catItems, todayShort, provider);
    allArticles.push(...generated);
  }

  const avgWords = Math.round(
    allArticles.reduce((sum, a) => sum + a.body.join(' ').split(/\s+/).length, 0) / allArticles.length
  );

  const payload = {
    edition: {
      dateLabel,
      dateShort: todayShort,
      generatedAt: now.toISOString(),
      provider,
      liveHeadlinesUsed: liveFetchedCount,
      totalArticles: allArticles.length,
      avgWordsPerArticle: avgWords
    },
    categories: CATEGORIES.map(({ id, label, navLabel, description }) => ({
      id,
      label,
      navLabel,
      description
    })),
    ticker: buildTickerFromArticles(allArticles),
    articles: allArticles,
    generatorParts: {
      badges: ['BREAKING', 'EXCLUSIVE', 'URGENT', 'FACT CHECK', 'SPECIAL REPORT'],
      subjects: [
        'WHITE HOUSE PRESS OFFICE',
        'CONGRESS',
        'SILICON VALLEY AI LABS',
        'THE FEDERAL RESERVE',
        'WALL STREET TRADERS',
        'NATIONAL WEATHER DESK',
        'GLOBAL SUMMIT ORGANIZERS'
      ],
      actions: [
        'DECLARES TODAY\'S TOP HEADLINE "THE MOST HISTORIC IN RECORDED HISTORY"',
        'FORMS 19-MEMBER BIPARTISAN SUBCOMMITTEE TO DEBATE WHAT TIME IT IS',
        'ASKS CHATBOT TO WRITE LEGAL DEFENSE AGAINST LAWSUIT ABOUT CHATBOTS',
        'FLIPS WALL STREET MONITORS UPSIDE DOWN TO RESTORE INSTANT BULL MARKET',
        'REBRANDS INCOMING STORM SYSTEM AS "AGGRESSIVE CHAMPIONSHIP SUNSHINE"',
        'REPLACES INTEREST RATES WITH 13 WORDS OF VERY STERN EYE CONTACT'
      ],
      tags: [
        '— "EVERYONE SAYS SO, BELIEVE ME!"',
        '— EXPERTS CALL IT "FRANKLY UNPRECEDENTED"',
        '— POLL SHOWS 104% APPROVAL RATING',
        '— RIVAL PAPERS IN SHAMBLES',
        '— MARKETS REACT "VERY STRONGLY"'
      ]
    }
  };

  if (DRY_RUN) {
    console.log(`  Average article length: ~${avgWords} words (7 paragraphs each)`);
    console.log('\nSample generated front-page headlines:');
    allArticles.slice(0, 7).forEach((a, i) => {
      console.log(`  ${i + 1}. [${a.badge}] (${a.image}) ${a.headline}`);
    });
    console.log('\nDry run complete. No files were modified.');
    return;
  }

  const jsPath = path.join(ROOT_DIR, 'articles.js');
  const jsonPath = path.join(ROOT_DIR, 'articles.json');
  const jsTmp = `${jsPath}.tmp`;
  const jsonTmp = `${jsonPath}.tmp`;

  await fs.writeFile(jsTmp, buildArticlesJsContent(payload), 'utf8');
  await fs.rename(jsTmp, jsPath);

  await fs.writeFile(jsonTmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  await fs.rename(jsonTmp, jsonPath);

  console.log(`\n✓ Refreshed ${allArticles.length} illustrated long-form stories (~${avgWords} words avg) -> ${jsPath}`);
  console.log(`✓ Saved JSON snapshot -> ${jsonPath}`);
}

main().catch((err) => {
  console.error('Daily News Refresh failed:', err);
  process.exit(1);
});
