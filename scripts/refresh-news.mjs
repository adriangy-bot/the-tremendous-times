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
const IMAGE_MODE = [...args].find((a) => a.startsWith('--images='))?.split('=')[1] || 'real';

// ============================================================================
// Curated Bespoke AI Editorial Illustration Library (24 Unique 16:9 Artworks)
// 100% AI-generated broadsheet satire art — ZERO external real news photos.
// ============================================================================

const ILLUSTRATION_LIBRARY = [
  {
    id: 'senate-hearing',
    path: './images/senate-hearing.jpg',
    primary: /\b(testif\w*|hearing|subcommittee|oversight|senate committee|witness|grilled|questioned|lutnick)\b/i,
    secondary: /\b(senate|panel|probe|inquiry|senators?)\b/i,
    caption: 'AI editorial illustration: Lawmakers lean forward over a mahogany dais while an executive consults towering stacks of emergency folders.'
  },
  {
    id: 'farm-bill',
    path: './images/farm-bill.jpg',
    primary: /\b(farm\w*|agricultur\w*|crop\w*|corn|soybean\w*|ranch\w*|livestock|harvest)\b/i,
    secondary: /\b(rural|tractor|barn|midwest|food supply)\b/i,
    caption: 'AI editorial illustration: Washington lawmakers inspect an impossibly long farm bill scroll while heartland farmers look on amused.'
  },
  {
    id: 'healthcare-clinic',
    path: './images/healthcare-clinic.jpg',
    primary: /\b(medicaid|medicare|healthcare|health care|hospital\w*|clinic\w*|doctor\w*|medical|maternity|insurance|patient\w*|pharmacy|drug price\w*|vaccine\w*)\b/i,
    secondary: /\b(health|benefits|billing|care|doctor)\b/i,
    caption: 'AI editorial illustration: A neighborhood clinic front desk disappears beneath towering cliffs of healthcare paperwork.'
  },
  {
    id: 'memorial-monument',
    path: './images/memorial-monument.jpg',
    primary: /\b(memorial|monument|lincoln|promenade|statue|national mall|architect\w*|renovation|ballroom|museum|landmark)\b/i,
    secondary: /\b(marble|historic|panel|washington d\.c\.|federal panel)\b/i,
    caption: 'AI editorial illustration: Federal inspectors measure neoclassical marble steps with oversized golden tape measures.'
  },
  {
    id: 'sports-stadium',
    path: './images/sports-stadium.jpg',
    primary: /\b(sport\w*|tennis|football|basketball|baseball|soccer|olympic\w*|athlete\w*|ncaa|stadium|coach\w*|tournament|recruitment|championship|nfl|nba|mlb)\b/i,
    secondary: /\b(player\w*|team|league|trophy|game)\b/i,
    caption: 'AI editorial illustration: Referees wave oversized whistles across a college sports arena bursting with navy-and-crimson pennants.'
  },
  {
    id: 'tech-chips',
    path: './images/tech-chips.jpg',
    primary: /\b(nvidia|semiconductor\w*|microchip\w*|gpu\w*|computing chips?|ai chips?|stolen.*chips?|chip exports?|intel|tsmc)\b/i,
    secondary: /\b(chips?|silicon|processor\w*|trucks?|hardware)\b/i,
    caption: 'AI editorial illustration: Sleek freight trucks haul giant glowing golden microchips down a California highway chased by engineers.'
  },
  {
    id: 'school-classroom',
    path: './images/school-classroom.jpg',
    primary: /\b(school\w*|student\w*|teacher\w*|classroom\w*|education|campus\w*|university|college|homework|learning|ten commandments)\b/i,
    secondary: /\b(kids?|youth|class|principal|curriculum)\b/i,
    caption: 'AI editorial illustration: Retro desktop computers wearing tiny graduation caps raise robotic hands in an American classroom.'
  },
  {
    id: 'philanthropy-gift',
    path: './images/philanthropy-gift.jpg',
    primary: /\b(donat\w*|philanthrop\w*|charit\w*|feeding america|food bank|mackenzie scott|nonprofit\w*|gift|foundation|generous)\b/i,
    secondary: /\b(community|volunteer\w*|aid|grant|billion to)\b/i,
    caption: 'AI editorial illustration: Community volunteers celebrate a giant crimson-ribboned golden gift crate overflowing with fresh produce.'
  },
  {
    id: 'energy-geothermal',
    path: './images/energy-geothermal.jpg',
    primary: /\b(geothermal|fervo|solar|wind farm|nuclear|power grid|clean energy|renewable\w*|oil|gas|energy|electric\w*|utility|drilling|fuel)\b/i,
    secondary: /\b(power|plant|carbon|emission\w*|green)\b/i,
    caption: 'AI editorial illustration: A golden geothermal tower in a Western valley vents cheerful steam powering glowing skyline lightbulbs.'
  },
  {
    id: 'broadcast-tv',
    path: './images/broadcast-tv.jpg',
    primary: /\b(bbc|fox news|fox|cnn|msnbc|cbs|nbc|abc|tv|television|broadcast\w*|anchor\w*|bartiromo|smartmatic|licence fee|license fee|cable news|network)\b/i,
    secondary: /\b(studio|ratings|air|host|channel|video)\b/i,
    caption: 'AI editorial illustration: Animated television anchors gesture dramatically at pie charts beneath towering studio broadcast cameras.'
  },
  {
    id: 'ai-robots',
    path: './images/ai-robots.jpg',
    primary: /\b(ai|artificial intelligence|chatbot\w*|openai|anthropic|claude|chatgpt|meta|algorithm\w*|robot\w*|call cent\w*|genius bar|apple|google|software|cyber\w*|shredded)\b/i,
    secondary: /\b(tech|silicon valley|app|digital|data|model\w*|computer\w*|online)\b/i,
    caption: 'AI editorial illustration: Exceptionally polite corporate algorithms gather in navy suits to draft voluntary compliance scrolls.'
  },
  {
    id: 'wallstreet-charts',
    path: './images/wallstreet-charts.jpg',
    primary: /\b(dow|s&p|nasdaq|stock\w*|wall street|trader\w*|shares|rally|selloff|vix|crypto\w*|bitcoin|investor\w*|bull market|bear market|ipo)\b/i,
    secondary: /\b(market\w*|equity|finance|portfolio|index|earnings)\b/i,
    caption: 'AI editorial illustration: Wall Street floor traders demonstrate the 180-degree monitor inversion technique to restore bullish charts.'
  },
  {
    id: 'fed-vault',
    path: './images/fed-vault.jpg',
    primary: /\b(fed|federal reserve|interest rate\w*|inflation|ppi|cpi|warsh|powell|treasury|dollar|mortgage\w*|recession|central bank|yield\w*|gdp|monetary)\b/i,
    secondary: /\b(economy|economic|bank\w*|spending|jobs|tracker|wage\w*|payroll)\b/i,
    caption: 'AI editorial illustration: Central bankers carefully weigh America\'s iced-latte habit against traditional monetary restraint.'
  },
  {
    id: 'global-summit',
    path: './images/global-summit.jpg',
    primary: /\b(g20|summit|nato|united nations|diplomat\w*|macron|europe\w*|eu|britain|uk|canada|france|germany|ukraine|russia|zelenskyy|cuba|china|xi jinping|beijing|paris|foreign|allies|global|international)\b/i,
    secondary: /\b(world|miami|doral|treaty|embassy|ambassador|overseas|nations?)\b/i,
    caption: 'AI editorial illustration: Diplomats gather around an antique brass world globe ringed by international flags.'
  },
  {
    id: 'supreme-court',
    path: './images/supreme-court.jpg',
    primary: /\b(supreme court|scotus|indict\w*|judge\w*|justice\w*|court\w*|lawsuit\w*|sue\w*|suing|legal|attorney\w*|doj|trial\w*|appeal\w*|defamation|ruling\w*|oath|pardon\w*|criminal|ftc|settlement|investigati\w*)\b/i,
    secondary: /\b(law\w*|constitution\w*|case|verdict|gavel|jury)\b/i,
    caption: 'AI editorial illustration: Courthouse clerks balance an espresso machine atop towering winter dockets and leather law volumes.'
  },
  {
    id: 'capitol-clock',
    path: './images/capitol-clock.jpg',
    primary: /\b(congress\w*|house|speaker|lawmaker\w*|capitol|democrat\w*|republican\w*|fisa|deadline|shutdown|censure|senate race|election\w*|voting|ballot|bipartisan|parliament)\b/i,
    secondary: /\b(legislat\w*|committee|vote|budget|washington|hill|bill)\b/i,
    caption: 'AI editorial illustration: Lawmakers sprint past a ticking brass deadline clock on Capitol Hill carrying rolls of red tape.'
  },
  {
    id: 'space-rocket',
    path: './images/space-rocket.jpg',
    primary: /\b(space|spacex|starlink|rocket\w*|nasa|mars|orbit\w*|satellite\w*|aerospace|launch\w*|moon|airline\w*|aviation|flight\w*|airport\w*|pentagon|missile\w*)\b/i,
    secondary: /\b(sky|defense|jet|astronaut|planet)\b/i,
    caption: 'AI editorial illustration: Federal auditors affix a ceremonial crimson parking clamp to an orbital booster on the launchpad.'
  },
  {
    id: 'covfefe-desk',
    path: './images/covfefe-desk.jpg',
    primary: /\b(covfefe|midnight|late-night|social media|viral|timeline|2026|typo|uncanny|poster\w*|takeaway|signs? of the times|book\w*|dictionary)\b/i,
    secondary: /\b(post|night|coffee|language|trend\w*|internet)\b/i,
    caption: 'AI editorial illustration: Mysterious covfefe steam rises across a moonlit mahogany study as overnight editors stay alert.'
  },
  {
    id: 'winter-sunshine',
    path: './images/winter-sunshine.jpg',
    primary: /\b(weather|storm\w*|snow\w*|blizzard\w*|wind\w*|cold|winter|rain\w*|fog|el nino|forecast\w*|temperature\w*|hurricane\w*|heat|flood\w*|climate|drought|ice|boston|seattle|wildlife|bird\w*|extinct\w*|species|forest\w*|ocean\w*|glacier\w*)\b/i,
    secondary: /\b(environment|season\w*|sky|sunshine|wildfire|arctic|alaska|nature)\b/i,
    caption: 'AI editorial illustration: Meteorologists hold up a giant golden cardboard sun while winter gusts sweep across town.'
  },
  {
    id: 'media-press',
    path: './images/media-press.jpg',
    primary: /\b(media|press|journalist\w*|newspaper\w*|poll\w*|gallup|survey\w*|traffic|substack|cartoon\w*|fact check|editorial|guardian view|newsroom|reporter\w*)\b/i,
    secondary: /\b(news|headline\w*|publish\w*|magazine|reader\w*|article\w*)\b/i,
    caption: 'AI editorial illustration: Broadsheet inspectors deploy a giant brass magnifying glass across a swirling newsroom.'
  },
  {
    id: 'trade-ships',
    path: './images/trade-ships.jpg',
    primary: /\b(trade|tariff\w*|export\w*|import\w*|supply chain|port\w*|cargo|shipping|customs|freight|container\w*)\b/i,
    secondary: /\b(commerce|goods|factory|manufactur\w*|global trade)\b/i,
    caption: 'AI editorial illustration: Cargo ships haul towering golden crates into harbor under crimson cranes while diplomats wave.'
  },
  {
    id: 'grocery-cart',
    path: './images/grocery-cart.jpg',
    primary: /\b(grocery|groceries|bread|egg\w*|retail|shop\w*|consumer\w*|recall|food|diaper\w*|cost of living|supermarket|price tag\w*|store\w*|prices)\b/i,
    secondary: /\b(family|household|wallet|cart|market|buy\w*)\b/i,
    caption: 'AI editorial illustration: Shoppers marvel at a gold-trimmed grocery cart overflowing with fiercely priced staples.'
  },
  {
    id: 'opinion-podium',
    path: './images/opinion-podium.jpg',
    primary: /\b(opinion|op-ed|debate\w*|essay|psychologist\w*|therap\w*|genius|critic\w*|column\w*|viewpoint|knowledge|human|philosophy|culture|syndrome)\b/i,
    secondary: /\b(view|argument|ideas?|think|mind|why|should)\b/i,
    caption: 'AI editorial illustration: Commentators gather around a velvet opinion soapbox armed with antique brass megaphones.'
  },
  {
    id: 'whitehouse-podium',
    path: './images/whitehouse-podium.jpg',
    primary: /\b(white house|oval office|executive order|press secretary|press briefing|mar-a-lago|west palm beach|cabinet|veto|presidential)\b/i,
    secondary: /\b(president|trump|administration|florida|briefing|podium|federal)\b/i,
    caption: 'AI editorial illustration: Press pool correspondents lean forward with notepads before an extra-gilded briefing podium.'
  }
];

const CATEGORY_FALLBACK_IMAGE = {
  'tremendous-news': 'whitehouse-podium',
  'perfect-opinions': 'opinion-podium',
  'economy': 'wallstreet-charts',
  'world-news': 'global-summit',
  'fake-news-corner': 'media-press',
  'covfefe-watch': 'covfefe-desk',
  'weather': 'winter-sunshine'
};

function pickAiIllustration(catId, headlineTitle, usedInCategory) {
  const scored = ILLUSTRATION_LIBRARY.map((img) => {
    const pMatches = headlineTitle.match(new RegExp(img.primary.source, 'gi'));
    const sMatches = headlineTitle.match(new RegExp(img.secondary.source, 'gi'));
    const score = (pMatches ? pMatches.length * 4 : 0) + (sMatches ? sMatches.length : 0);
    return { img, score };
  }).sort((a, b) => b.score - a.score);

  const topScore = scored[0]?.score || 0;

  // Prefer an unused illustration ONLY if it is genuinely relevant (at least >= 4 and close to topScore)
  if (topScore >= 4) {
    const minAcceptable = Math.max(4, Math.ceil(topScore * 0.75));
    const bestUnused = scored.find((entry) => entry.score >= minAcceptable && !usedInCategory.has(entry.img.id));
    if (bestUnused) {
      usedInCategory.add(bestUnused.img.id);
      return bestUnused.img;
    }
    usedInCategory.add(scored[0].img.id);
    return scored[0].img;
  }

  // Secondary match when headline has moderate topical signal
  const secondaryUnused = scored.find((entry) => entry.score >= 2 && !usedInCategory.has(entry.img.id));
  if (secondaryUnused) {
    usedInCategory.add(secondaryUnused.img.id);
    return secondaryUnused.img;
  }

  if (topScore >= 2) {
    usedInCategory.add(scored[0].img.id);
    return scored[0].img;
  }

  // Clean category default when headline is completely general
  const defaultId = CATEGORY_FALLBACK_IMAGE[catId] || 'whitehouse-podium';
  const fallback = ILLUSTRATION_LIBRARY.find((img) => img.id === defaultId) || ILLUSTRATION_LIBRARY[0];
  usedInCategory.add(fallback.id);
  return fallback;
}

// ============================================================================
// Category Schema & Photo-Rich Public U.S. News RSS Feeds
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
      { url: 'https://www.pbs.org/newshour/feeds/rss/politics', label: 'PBS NewsHour' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml', label: 'NYT Politics' },
      { url: 'https://www.theguardian.com/us-news/us-politics/rss', label: 'The Guardian US' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/nation', label: 'PBS NewsHour' }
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
      { url: 'https://www.theguardian.com/us/commentisfree/rss', label: 'The Guardian Opinion' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml', label: 'NYT Tech' },
      { url: 'https://www.theguardian.com/us/technology/rss', label: 'The Guardian Tech' }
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
      { url: 'https://www.pbs.org/newshour/feeds/rss/economy', label: 'PBS Economy' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml', label: 'NYT Business' },
      { url: 'https://www.theguardian.com/us/business/rss', label: 'The Guardian Business' }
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
      { url: 'https://www.pbs.org/newshour/feeds/rss/world', label: 'PBS World' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', label: 'NYT World' },
      { url: 'https://www.theguardian.com/world/rss', label: 'The Guardian World' }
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
      { url: 'https://www.theguardian.com/media/rss', label: 'The Guardian Media' },
      { url: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml', label: 'BBC US' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/US.xml', label: 'NYT US' }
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
      { url: 'https://www.theguardian.com/us/technology/rss', label: 'The Guardian Tech' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/headlines', label: 'PBS NewsHour' },
      { url: 'https://www.theguardian.com/us-news/rss', label: 'The Guardian US' }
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
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Climate.xml', label: 'NYT Climate & Weather' },
      { url: 'https://www.theguardian.com/us/environment/rss', label: 'The Guardian Weather & Climate' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/science', label: 'PBS Science' }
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
    .replace(/^(WATCH LIVE|LIVE UPDATES|WATCH|LIVE|VIDEO|LISTEN|ANALYSIS|OPINION)\s*:\s*/i, '')
    .replace(/[.?!]+$/, '')
    .trim();
}

function extractBestStoryImage(block) {
  const candidates = [];
  const tagRegex = /<(?:media:content|media:thumbnail|enclosure)\b([^>]+)>/gi;
  let match;
  while ((match = tagRegex.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = attrs.match(/\burl=["']([^"']+)["']/i);
    if (!urlMatch) continue;
    let url = urlMatch[1].replace(/&amp;/g, '&').trim();
    if (!/^https?:\/\//i.test(url)) continue;
    if (/tracking|pixel|1x1|gravatar|avatar/i.test(url)) continue;

    // Upgrade BBC small thumbnails to crisp 800px wide images
    if (url.includes('ichef.bbci.co.uk/ace/standard/240/')) {
      url = url.replace('/240/', '/800/');
    }

    const widthMatch = attrs.match(/\bwidth=["'](\d+)["']/i);
    const width = widthMatch ? Number(widthMatch[1]) : 600;
    candidates.push({ url, width });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.width - a.width);
    return candidates[0].url;
  }

  const imgMatch = block.match(/<img[^>]+src=['"](https?:\/\/[^'"]+)['"]/i);
  if (imgMatch && !/tracking|pixel|1x1/i.test(imgMatch[1])) {
    return imgMatch[1].replace(/&amp;/g, '&').trim();
  }

  return '';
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
    const rawCredit = (block.match(/<media:credit\b[^>]*>([\s\S]*?)<\/media:credit>/i) || [])[1] || '';
    const rawMediaDesc = (block.match(/<media:description\b[^>]*>([\s\S]*?)<\/media:description>/i) || [])[1] || '';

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
      pubDate: decodeXmlEntities(rawDate),
      imageUrl: extractBestStoryImage(block),
      imageCredit: decodeXmlEntities(rawCredit),
      imageDesc: decodeXmlEntities(rawMediaDesc)
    });
  }

  return items;
}

async function fetchFeed(feedEntry) {
  const url = typeof feedEntry === 'string' ? feedEntry : feedEntry.url;
  const label = typeof feedEntry === 'string' ? new URL(url).hostname.replace(/^feeds\.|^www\./, '').toUpperCase() : feedEntry.label;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TheTremendousTimesBot/2.1 (+https://adriangy-bot.github.io/the-tremendous-times/)'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    return parseRssItems(xml, label);
  } finally {
    clearTimeout(timeout);
  }
}

const SENSITIVE_OR_PROMO_REGEX =
  /\b(murder|homicide|killed|kills|killing|shooting|shot dead|massacre|fatal|fatality|dies at|dead at|death of|obituary|suicide|overdose|rape|sexual assault|child abuse|epstein|terror attack|hostage|genocide|famine|starvation|crash kills|slaying|stabbing|casualties|anthrax|war in gaza|prisoner swap|detention|forever chemicals|toxic gas\w*|morning edition|up first|podcast|favorite interviews|listen now|crossword|wordle|quiz)\b/i;

function isSuitableForSatire(title) {
  return !SENSITIVE_OR_PROMO_REGEX.test(title);
}

async function collectHeadlinesByCategory() {
  const usedTitles = new Set();
  const usedPhotoUrls = new Set();
  const result = {};
  let liveFetchedCount = 0;

  for (const cat of CATEGORIES) {
    let pool = [];

    if (!OFFLINE) {
      for (const feedEntry of cat.feeds) {
        try {
          const items = await fetchFeed(feedEntry);
          pool.push(...items);
          const ready = IMAGE_MODE === 'real' ? pool.filter((i) => i.imageUrl).length : pool.length;
          if (ready >= cat.count * 3) break;
        } catch (err) {
          console.warn(`  [warn] Feed failed (${feedEntry.url || feedEntry}): ${err.message}`);
        }
      }
    }

    if (IMAGE_MODE === 'real') {
      pool.sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)));
    }

    const chosen = [];
    for (const item of pool) {
      if (!isSuitableForSatire(item.title)) continue;
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || usedTitles.has(key)) continue;
      if (IMAGE_MODE === 'real' && item.imageUrl && usedPhotoUrls.has(item.imageUrl)) continue;
      usedTitles.add(key);
      if (item.imageUrl) usedPhotoUrls.add(item.imageUrl);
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

function buildPhotoAttribution(item, aiImg) {
  const useReal = IMAGE_MODE === 'real' && Boolean(item.imageUrl);
  if (!useReal) {
    return {
      image: aiImg.path,
      fallbackImage: aiImg.path,
      imageSource: 'AI Editorial Illustration · The Tremendous Times',
      imageCaption: aiImg.caption,
      sourceName: item.source || 'U.S. News Wire',
      sourceUrl: item.link || ''
    };
  }

  const rawCredit = (item.imageCredit || '').replace(/^Photograph:\s*/i, '').trim();
  const publisher = item.source || 'News Wire';
  const imageSource = rawCredit
    ? rawCredit.toLowerCase().includes(publisher.toLowerCase())
      ? `Photo: ${rawCredit}`
      : `Photo: ${rawCredit} · ${publisher}`
    : `Photo: ${publisher}`;

  const desc = item.imageDesc && item.imageDesc.length > 18 ? `${item.imageDesc} ` : '';
  const imageCaption = `${desc}(${imageSource})`.trim();

  return {
    image: item.imageUrl,
    fallbackImage: aiImg.path,
    imageSource,
    imageCaption,
    sourceName: publisher,
    sourceUrl: item.link || ''
  };
}

function buildLongFormBuiltin(cat, items, todayShort) {
  const profile = BUILTIN_PROFILES[cat.id] || BUILTIN_PROFILES['tremendous-news'];
  const usedInCategory = new Set();

  return items.map((item, idx) => {
    const badgeObj = profile.badges[idx % profile.badges.length];
    const byline = profile.bylines[idx % profile.bylines.length];
    const punch = profile.punches[idx % profile.punches.length];
    const quote = profile.quotes[idx % profile.quotes.length];
    const subheading = profile.subheadings[idx % profile.subheadings.length];
    const dateline = profile.datelines[idx % profile.datelines.length];

    const citizen = CITIZEN_VOICES[(idx + cat.count) % CITIZEN_VOICES.length];
    const expert = EXPERT_VOICES[(idx * 2 + cat.prefix.charCodeAt(0)) % EXPERT_VOICES.length];

    const aiImg = pickAiIllustration(cat.id, item.title, usedInCategory);
    const photo = buildPhotoAttribution(item, aiImg);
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
      image: photo.image,
      fallbackImage: photo.fallbackImage,
      imageSource: photo.imageSource,
      imageCaption: photo.imageCaption,
      sourceName: photo.sourceName,
      sourceUrl: photo.sourceUrl,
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

    const usedInCategory = new Set();
    return aiRows.map((row, idx) => {
      const item = items[idx];
      const aiImg = pickAiIllustration(cat.id, item.title, usedInCategory);
      const photo = buildPhotoAttribution(item, aiImg);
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
        image: photo.image,
        fallbackImage: photo.fallbackImage,
        imageSource: photo.imageSource,
        imageCaption: photo.imageCaption,
        sourceName: photo.sourceName,
        sourceUrl: photo.sourceUrl,
        newsPeg: `${item.source} (${todayShort}): ${item.title}`,
        headline: String(row.headline || item.title).toUpperCase(),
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

  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const payload = {
    edition: {
      dateKey,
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
  const editionsDir = path.join(ROOT_DIR, 'editions');
  const editionPath = path.join(editionsDir, `${dateKey}.json`);
  const indexPath = path.join(editionsDir, 'index.json');
  const jsTmp = `${jsPath}.tmp`;
  const jsonTmp = `${jsonPath}.tmp`;
  const editionTmp = `${editionPath}.tmp`;
  const indexTmp = `${indexPath}.tmp`;

  const serializedJson = JSON.stringify(payload, null, 2) + '\n';

  await fs.mkdir(editionsDir, { recursive: true });

  await fs.writeFile(jsTmp, buildArticlesJsContent(payload), 'utf8');
  await fs.rename(jsTmp, jsPath);

  await fs.writeFile(jsonTmp, serializedJson, 'utf8');
  await fs.rename(jsonTmp, jsonPath);

  await fs.writeFile(editionTmp, serializedJson, 'utf8');
  await fs.rename(editionTmp, editionPath);

  // Update editions/index.json manifest (newest first, up to 60 days retained)
  let existingIndex = [];
  try {
    const rawIdx = await fs.readFile(indexPath, 'utf8');
    const parsed = JSON.parse(rawIdx);
    if (Array.isArray(parsed)) existingIndex = parsed;
  } catch (_) {
    existingIndex = [];
  }

  const entry = {
    dateKey,
    dateLabel,
    dateShort: todayShort,
    generatedAt: payload.edition.generatedAt,
    totalArticles: allArticles.length,
    leadHeadline: allArticles[0]?.headline || '',
    file: `./editions/${dateKey}.json`
  };

  const mergedIndex = [entry, ...existingIndex.filter((e) => e && e.dateKey !== dateKey)]
    .sort((a, b) => String(b.dateKey).localeCompare(String(a.dateKey)))
    .slice(0, 60);

  await fs.writeFile(indexTmp, JSON.stringify(mergedIndex, null, 2) + '\n', 'utf8');
  await fs.rename(indexTmp, indexPath);

  console.log(`\n✓ Refreshed ${allArticles.length} illustrated long-form stories (~${avgWords} words avg) -> ${jsPath}`);
  console.log(`✓ Saved JSON snapshot   -> ${jsonPath}`);
  console.log(`✓ Archived daily edition -> ${editionPath} (${mergedIndex.length} editions in archive)`);
}

main().catch((err) => {
  console.error('Daily News Refresh failed:', err);
  process.exit(1);
});
