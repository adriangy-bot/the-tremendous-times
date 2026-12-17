#!/usr/bin/env node
/**
 * THE TREMENDOUS TIMES — Automated Daily News Refresh Script
 *
 * Fetches today's top U.S. news from public RSS feeds across 7 beats,
 * transforms them into 36 Tremendous Times satirical articles (preserving the
 * exact 7/5/5/7/6/3/3 category counts), and regenerates articles.js & articles.json.
 *
 * Modes:
 *   - Gemini AI mode:   set GEMINI_API_KEY (uses gemini-2.5-flash)
 *   - OpenAI AI mode:   set OPENAI_API_KEY (uses gpt-4o-mini)
 *   - Built-in mode:    zero-dependency local satire engine (default fallback)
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
  GEMINI_API_KEY         Enables AI satire generation via Gemini 2.5 Flash
  OPENAI_API_KEY         Enables AI satire generation via OpenAI GPT-4o-mini
`);
  process.exit(0);
}

const DRY_RUN = args.has('--dry-run');
const OFFLINE = args.has('--offline');
const providerArg = [...args].find((a) => a.startsWith('--provider='))?.split('=')[1] || 'auto';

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

// Fallback seed headlines used only when --offline is passed or all RSS feeds are unreachable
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
// Lightweight Zero-Dependency RSS/Atom Parser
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

    // Google News appends " - Publisher Name" to titles
    const dashIdx = title.lastIndexOf(' - ');
    if (dashIdx > 25 && !rawSource) {
      source = title.slice(dashIdx + 3).trim();
      title = title.slice(0, dashIdx).trim();
    } else if (dashIdx > 25 && rawSource && title.endsWith(` - ${source}`)) {
      title = title.slice(0, dashIdx).trim();
    }

    if (!title || title.length < 18) continue;

    items.push({
      title,
      description: decodeXmlEntities(rawDesc).slice(0, 260),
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
        'User-Agent': 'TheTremendousTimesBot/1.0 (+https://tremendoustimes.local)'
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

// Automatically skip tragic violent crime, fatalities, obituaries, and podcast promos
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

    // Backfill from offline seeds if any feed was unreachable or short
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
// Built-In Zero-Dependency Satire Transformer
// ============================================================================

const BUILTIN_PROFILES = {
  'tremendous-news': {
    badges: [
      { label: 'BREAKING', tone: 'crimson' },
      { label: 'EXCLUSIVE', tone: 'crimson' },
      { label: 'CAPITOL HILL', tone: 'navy' },
      { label: 'URGENT', tone: 'crimson' },
      { label: 'SPECIAL REPORT', tone: 'gold' }
    ],
    bylines: [
      'John Barron, Chief Tremendous Correspondent',
      'David Dennison, Washington Desk',
      'Baron Von Scoop, White House Press Pool',
      'Carol Miller, National Affairs Beat',
      'Chad Sterling, Beltway Correspondent'
    ],
    punches: [
      'OFFICIALS CALL IT "THE MOST HISTORIC THING EVER SEEN IN WASHINGTON"',
      'LAWMAKERS IMMEDIATELY FORM 19-MEMBER SUBCOMMITTEE TO LOOK VERY CONCERNED',
      'EVERYONE AGREES IT IS "FRANKLY UNPRECEDENTED, BELIEVE ME"',
      'PRESS OFFICE DESCRIBES DEVELOPMENTS AS "VERY COOL, VERY LEGAL"',
      'INSIDERS CONFIRM NOBODY READ PAST PAGE ONE OF THE MEMO'
    ],
    quotes: [
      '"People are calling me from all over the country saying they have never seen a headline this tremendous."',
      '"We looked at the briefing binder, nodded very firmly, and immediately scheduled a victory lap."',
      '"Look, other nations wish they had drama with ratings this strong. Total blockbuster!"'
    ]
  },
  'perfect-opinions': {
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
      'Tiffany Goldleaf, Culture & Discourse'
    ],
    punches: [
      'AND FRANKLY EVERYONE WHO MATTERS ALREADY AGREES WITH US',
      'PROVEN 104% CORRECT BY OUR COMPLETELY OBJECTIVE BREAK ROOM',
      'EXPERTS BAFFLED THAT NOBODY THOUGHT OF THIS SOONER',
      'WHY EVERY MEETING ABOUT THIS COULD HAVE BEEN ONE ALL-CAPS POST'
    ],
    quotes: [
      '"When you strip away all the low-energy footnotes, the answer is obvious to anyone with tremendous common sense."',
      '"We asked three pundits and a golden retriever—unanimous agreement across the board."'
    ]
  },
  'economy': {
    badges: [
      { label: 'MARKET WATCH', tone: 'crimson' },
      { label: 'FED WATCH', tone: 'navy' },
      { label: 'INFLATION', tone: 'crimson' },
      { label: 'RETAIL REPORT', tone: 'gold' }
    ],
    bylines: [
      'Sterling Bullmarket, Wall Street Desk',
      'Basis Pointon, Central Bank Bureau',
      'Penny Pricetag, Inflation & Vibes Beat',
      'Mallory Checkout, Consumer Affairs'
    ],
    punches: [
      'WALL STREET TRADERS CALMLY FLIP MONITORS UPSIDE DOWN TO RESTORE BULL MARKET',
      'ECONOMISTS BLAME "VERY ENTHUSIASTIC PRICE TAGS AND STUBBORN ICED LATTES"',
      'FED SIGNALS 13 MORE WORDS OF TOUGH LOVE BEFORE LUNCH',
      'CHARTS GOING AT ANGLES MATHEMATICIANS PREVIOUSLY CALLED IMPOSSIBLE'
    ],
    quotes: [
      '"If you squint at the ticker and ignore every red number, this economy is practically soaring through the ceiling tiles."',
      '"We replaced boring decimals with pure Wall Street Vibes—markets immediately applauded."'
    ]
  },
  'world-news': {
    badges: [
      { label: 'GLOBAL SUMMIT', tone: 'crimson' },
      { label: 'DIPLOMACY', tone: 'navy' },
      { label: 'TRADE DESK', tone: 'gold' },
      { label: 'WORLD WATCH', tone: 'crimson' }
    ],
    bylines: [
      'Henriette Diplomat, International Bureau',
      'Silicon Wok, Pacific Trade Desk',
      'Gordon Maple, Northern Affairs',
      'Geneva Policy Correspondent'
    ],
    punches: [
      'WORLD LEADERS BOND OVER COMPETITIVE HANDSHAKE GRIP STRENGTH',
      'FOREIGN DELEGATIONS PRAISE OUR "NOTICEABLY SHINIER PODIUM"',
      'DIPLOMATS AGREE TO RECONVENING RIGHT AFTER SOMEONE FINDS THE EVITE',
      'GLOBAL COMMENTATORS CALL IT "THE GREATEST SUMMIT SINCE LAST TUESDAY"'
    ],
    quotes: [
      '"Every foreign leader pulled us aside during coffee break and whispered, \'Nobody throws a summit like you folks.\'"',
      '"Talks were very warm, very productive, and only slightly delayed by airport traffic."'
    ]
  },
  'fake-news-corner': {
    badges: [
      { label: 'FACT CHECK', tone: 'crimson' },
      { label: 'MEDIA WATCH', tone: 'navy' },
      { label: 'POLLING', tone: 'gold' },
      { label: 'EXPOSED', tone: 'crimson' }
    ],
    bylines: [
      'Veritas Checker, Department of Total Accuracy',
      'Inkwell Scoop, Broadsheet Inspector',
      'Numbers McGee, Chief Pollster',
      'Clicky McMetrics, Audience Desk'
    ],
    punches: [
      'RATING: MOSTLY TREMENDOUS, ACCORDING TO OUR OWN EDITORIAL STAFF',
      'RIVAL OUTLETS CAUGHT USING "EXTREMELY LOW ENERGY FONTS"',
      'POLL SHOWS 104% OF READERS TRUST US MORE THAN BASIC ARITHMETIC',
      'ANONYMOUS SOURCES CONFIRM ANONYMOUS SOURCES ARE "VERY SUSPICIOUS"'
    ],
    quotes: [
      '"We checked every single fact by asking everyone in our hallway—four out of four gold stars!"',
      '"Other papers charge you a paywall for gloom; we give you pure gold-starred satire for $0."'
    ]
  },
  'covfefe-watch': {
    badges: [
      { label: 'EMERGENCY', tone: 'crimson' },
      { label: 'LINGUISTICS', tone: 'navy' },
      { label: 'TRENDING', tone: 'gold' }
    ],
    bylines: [
      'Dr. Espresso Covfefe, Linguistic Crisis Desk',
      'Lexicon Scanner, Overnight Bureau',
      'Archivist Prime, Shift-Lock Desk'
    ],
    punches: [
      'OVERNIGHT COPY EDITORS SWITCH TO TRIPLE-SHOT ESPRESSO SHIFTS',
      'STRATEGIC COVFEFE RESERVE PLACED ON CODE-GOLD STANDBY',
      'OXFORD DICTIONARY STILL SEARCHING FOR A DEFINITION'
    ],
    quotes: [
      '"When midnight hits and the Shift key starts glowing, anything can enter the English language by sunrise."',
      '"Only a small group of people truly know what today\'s breaking covfefe means—and they aren\'t talking."'
    ]
  },
  'weather': {
    badges: [
      { label: 'FORECAST', tone: 'gold' },
      { label: 'STORM WATCH', tone: 'crimson' },
      { label: 'CLIMATE DESK', tone: 'navy' }
    ],
    bylines: [
      'Stormy Clearsky, Chief Tremendous Meteorologist',
      'Gale Force, National Gust Bureau',
      'Foggy Sunshine, Barometer Desk'
    ],
    punches: [
      'OFFICIALS REBRAND INCOMING WEATHER AS "100% CHAMPIONSHIP SUNSHINE"',
      'WIND ADVISORY DISMISSED AS "COMPLIMENTARY BLOW-DRY FOR COMMUTERS"',
      'METEOROLOGISTS ADMIT PACKING BOTH A PARKA AND SUNGLASSES IS MANDATORY'
    ],
    quotes: [
      '"Those aren\'t storm clouds—that\'s dramatic patriotic shading making our skies look extra cinematic!"',
      '"Frankly, our weather is doing an unbelievable job compared to Europe. Incredible work by the barometer."'
    ]
  }
};

function formatDateShort(dateObj) {
  return dateObj
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    .toUpperCase();
}

function buildSatireWithBuiltin(cat, items, todayShort) {
  const profile = BUILTIN_PROFILES[cat.id] || BUILTIN_PROFILES['tremendous-news'];

  return items.map((item, idx) => {
    const badgeObj = profile.badges[idx % profile.badges.length];
    const byline = profile.bylines[idx % profile.bylines.length];
    const punch = profile.punches[idx % profile.punches.length];
    const quote = profile.quotes[idx % profile.quotes.length];

    const cleanTitle = item.title.replace(/[.?!]+$/, '');
    const headline = `${cleanTitle.toUpperCase()} — ${punch}`;

    const excerpt =
      `Reacting swiftly to reports that ${cleanTitle.toLowerCase()}, officials unveiled a bold new talking point ` +
      `insisting everything is "going tremendously, possibly better than at any point in recorded broadsheet history."`;

    const body = [
      `WASHINGTON — Breaking developments rippled across cable news panels today following reports from ${item.source} that ${cleanTitle.toLowerCase()}.`,
      `Within minutes of the headline hitting wire services, insiders huddled around a gleaming mahogany podium to reassure Americans that the situation is actually "an unprecedented triumph" if you hold the chart under flattering lighting.`,
      `Analysts reached for comment noted that while ordinary citizens are still trying to process the news over morning coffee, Washington pundits have already scheduled six prime-time panels and a commemorative press release printed on extra-heavy cardstock.`
    ];

    return {
      id: `${cat.prefix}-${idx + 1}`,
      category: cat.id,
      badge: badgeObj.label,
      badgeTone: badgeObj.tone,
      featured: idx === 0,
      date: todayShort,
      byline,
      readTime: `${2 + (idx % 3)} MIN READ`,
      newsPeg: `${item.source} (${todayShort}): ${item.title}`,
      headline,
      excerpt,
      quote,
      body
    };
  });
}

// ============================================================================
// Optional AI Satire Mode (Gemini 2.5 Flash or OpenAI GPT-4o-mini)
// ============================================================================

function buildAiPrompt(cat, items, todayShort) {
  const numbered = items.map((it, i) => `${i + 1}. [${it.source}] ${it.title}`).join('\n');
  return `You are the head comedy writer for "The Tremendous Times", a playful, witty, clearly labeled U.S. satire broadsheet newspaper (like The Onion meets exaggerated superlative tabloid headlines).

Rewrite the following ${items.length} real U.S. news headlines from ${todayShort} for the section "${cat.label}" into sharp, original, funny satirical newspaper articles. Keep the humor clever, light-hearted, and clearly parody (no hate speech, defamation, or cruelty).

Real headlines:
${numbered}

Return ONLY valid JSON: an array of exactly ${items.length} objects matching this exact schema:
[
  {
    "badge": "SHORT ALL-CAPS TAG (e.g. BREAKING, EXCLUSIVE, OP-ED, MARKET WATCH, FACT CHECK, FORECAST)",
    "badgeTone": "crimson" | "navy" | "gold",
    "byline": "Funny satirical reporter name and beat",
    "headline": "PUNCHY ALL-CAPS SATIRICAL HEADLINE",
    "excerpt": "2-sentence witty newspaper summary excerpt",
    "quote": "\"Funny exaggerated pull quote in quotes\"",
    "body": ["Paragraph 1 with dateline", "Paragraph 2", "Paragraph 3"]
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
    return buildSatireWithBuiltin(cat, items, todayShort);
  }

  try {
    const prompt = buildAiPrompt(cat, items, todayShort);
    const aiRows = provider === 'gemini' ? await callGemini(prompt) : await callOpenAI(prompt);
    if (!Array.isArray(aiRows) || aiRows.length !== items.length) {
      throw new Error(`Expected ${items.length} stories, received ${Array.isArray(aiRows) ? aiRows.length : 'non-array'}`);
    }

    return aiRows.map((row, idx) => ({
      id: `${cat.prefix}-${idx + 1}`,
      category: cat.id,
      badge: String(row.badge || 'BREAKING').toUpperCase().slice(0, 20),
      badgeTone: ['crimson', 'navy', 'gold'].includes(row.badgeTone) ? row.badgeTone : 'crimson',
      featured: idx === 0,
      date: todayShort,
      byline: String(row.byline || 'John Barron, Staff Correspondent'),
      readTime: `${2 + (idx % 3)} MIN READ`,
      newsPeg: `${items[idx].source} (${todayShort}): ${items[idx].title}`,
      headline: String(row.headline || items[idx].title).toUpperCase(),
      excerpt: String(row.excerpt || ''),
      quote: String(row.quote || ''),
      body: Array.isArray(row.body) && row.body.length > 0 ? row.body.map(String) : [String(row.excerpt || '')]
    }));
  } catch (err) {
    console.warn(`  [warn] ${provider} failed for ${cat.id} (${err.message}); falling back to builtin engine.`);
    return buildSatireWithBuiltin(cat, items, todayShort);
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

  console.log(`★ THE TREMENDOUS TIMES — Daily News Refresh`);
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

  const payload = {
    edition: {
      dateLabel,
      dateShort: todayShort,
      generatedAt: now.toISOString(),
      provider,
      liveHeadlinesUsed: liveFetchedCount,
      totalArticles: allArticles.length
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
    console.log('\nSample generated front-page headlines:');
    allArticles.slice(0, 7).forEach((a, i) => {
      console.log(`  ${i + 1}. [${a.badge}] ${a.headline}`);
      console.log(`     Peg: ${a.newsPeg}`);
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

  console.log(`\n✓ Refreshed ${allArticles.length} stories -> ${jsPath}`);
  console.log(`✓ Saved JSON snapshot       -> ${jsonPath}`);
}

main().catch((err) => {
  console.error('Daily News Refresh failed:', err);
  process.exit(1);
});
