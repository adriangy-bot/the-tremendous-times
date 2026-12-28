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
import {
  UNIQUE_BYLINES,
  UNIQUE_PUNCHES,
  UNIQUE_HEADLINE_WRAPPERS,
  UNIQUE_SUBHEADINGS,
  UNIQUE_QUOTES,
  UNIQUE_DESC_TAGS,
  UNIQUE_EXCERPTS,
  UNIQUE_LEADS,
  UNIQUE_OFFICIAL_SPIN,
  UNIQUE_ESCALATIONS,
  UNIQUE_EXPERTS,
  UNIQUE_CITIZENS,
  UNIQUE_RIVAL_ROASTS,
  UNIQUE_CLOSERS,
  UNIQUE_FACT_GENERATORS
} from './satire-pools.mjs';
import { auditArticlePhotoMatch, createPhotoDedupState, fetchCopyrightSafePhoto, pruneUnusedPhotos } from './copyright-safe-photos.mjs';
import { generateRssAndSitemap } from './generate-feeds.mjs';
import { isSuitableForSatire, auditArticleContent } from './content-policy.mjs';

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
// Category Schema & Multi-Outlet Public U.S. & World News RSS Feeds
// (Photos come from Wikimedia Commons open-license engine, so any clean RSS works)
// ============================================================================

const CATEGORIES = [
  {
    id: 'tremendous-news',
    prefix: 'tn',
    count: 9,
    label: 'TREMENDOUS NEWS',
    navLabel: 'TREMENDOUS NEWS',
    description: "Today's biggest U.S. headlines—reimagined with maximum superlatives.",
    feeds: [
      { url: 'https://feeds.npr.org/1014/rss.xml', label: 'NPR Politics' },
      { url: 'https://www.cbsnews.com/latest/rss/politics', label: 'CBS News' },
      { url: 'https://abcnews.go.com/abcnews/politicsheadlines', label: 'ABC News' },
      { url: 'https://rss.politico.com/politics-news.xml', label: 'Politico' },
      { url: 'https://thehill.com/feed/', label: 'The Hill' },
      { url: 'https://feeds.nbcnews.com/nbcnews/public/news', label: 'NBC News' },
      { url: 'https://moxie.foxnews.com/google-publisher/us.xml', label: 'Fox News' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', label: 'The New York Times' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/politics', label: 'PBS NewsHour' }
    ]
  },
  {
    id: 'perfect-opinions',
    prefix: 'po',
    count: 6,
    label: 'PERFECT OPINIONS',
    navLabel: 'PERFECT OPINIONS',
    description: "100% correct viewpoints on today's biggest American debates.",
    feeds: [
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Opinion.xml', label: 'The New York Times Opinion' },
      { url: 'https://www.theguardian.com/us/commentisfree/rss', label: 'The Guardian Opinion' },
      { url: 'https://thehill.com/feed/', label: 'The Hill' },
      { url: 'https://rss.politico.com/politics-news.xml', label: 'Politico' },
      { url: 'https://feeds.npr.org/1001/rss.xml', label: 'NPR' },
      { url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', label: 'CNBC' }
    ]
  },
  {
    id: 'economy',
    prefix: 'ec',
    count: 6,
    label: 'ECONOMY (DOING GREAT, BELIEVE ME)',
    navLabel: 'ECONOMY (DOING GREAT, BELIEVE ME)',
    description: "Today's Wall Street swings, Fed signals, and inflation—viewed upside down.",
    feeds: [
      { url: 'https://www.cnbc.com/id/20910258/device/rss/rss.html', label: 'CNBC Economy' },
      { url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', label: 'MarketWatch' },
      { url: 'https://feeds.npr.org/1006/rss.xml', label: 'NPR Economy' },
      { url: 'https://www.theguardian.com/us/business/rss', label: 'The Guardian Business' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/economy', label: 'PBS Economy' },
      { url: 'https://www.cbsnews.com/latest/rss/main', label: 'CBS News' }
    ]
  },
  {
    id: 'world-news',
    prefix: 'wn',
    count: 9,
    label: 'WORLD NEWS (THEY LOVE US)',
    navLabel: 'WORLD NEWS (THEY LOVE US)',
    description: 'Global summits, trade diplomacy, and international reactions.',
    feeds: [
      { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', label: 'BBC News' },
      { url: 'https://feeds.npr.org/1004/rss.xml', label: 'NPR World' },
      { url: 'https://www.theguardian.com/world/rss', label: 'The Guardian World' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/world', label: 'PBS World' },
      { url: 'https://abcnews.go.com/abcnews/usheadlines', label: 'ABC News' },
      { url: 'https://www.cbsnews.com/latest/rss/main', label: 'CBS News' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', label: 'The New York Times' }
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
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/MediaandAdvertising.xml', label: 'The New York Times Media' },
      { url: 'https://www.theguardian.com/media/rss', label: 'The Guardian Media' },
      { url: 'https://rss.politico.com/politics-news.xml', label: 'Politico' },
      { url: 'https://thehill.com/feed/', label: 'The Hill' },
      { url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', label: 'CNBC' },
      { url: 'https://feeds.npr.org/1001/rss.xml', label: 'NPR' }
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
      { url: 'https://techcrunch.com/feed/', label: 'TechCrunch' },
      { url: 'https://feeds.arstechnica.com/arstechnica/index', label: 'Ars Technica' },
      { url: 'https://www.theguardian.com/us/technology/rss', label: 'The Guardian Tech' },
      { url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', label: 'CNBC' }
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
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Climate.xml', label: 'The New York Times Climate' },
      { url: 'https://www.theguardian.com/us/environment/rss', label: 'The Guardian Climate' },
      { url: 'https://www.pbs.org/newshour/feeds/rss/science', label: 'PBS Science' },
      { url: 'https://feeds.npr.org/1001/rss.xml', label: 'NPR' }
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
    .replace(/^(WATCH LIVE|LIVE UPDATES|WATCH|LIVE|VIDEO|LISTEN|ANALYSIS|OPINION|AP REPORT|BREAKING|EXCLUSIVE|EXPLAINER|BRIEFING|REPORT)\s*[:|]\s*/i, '')
    .replace(/[.?!]+$/, '')
    .trim();
}

const LOWERCASE_LEAD_WORDS = new Set([
  'the', 'a', 'an', 'how', 'why', 'what', 'when', 'where', 'who', 'new', 'more',
  'big', 'top', 'after', 'before', 'inside', 'as', 'is', 'are', 'was', 'were',
  'could', 'should', 'would', 'will', 'can', 'with', 'amid', 'despite', 'over',
  'under', 'some', 'many', 'most', 'nearly', 'dozens', 'hundreds', 'thousands',
  'officials', 'lawmakers', 'voters', 'critics', 'experts', 'scientists',
  'researchers', 'analysts', 'investors', 'workers', 'residents', 'farmers',
  'doctors', 'teachers', 'students', 'judges', 'prosecutors', 'senators',
  'democrats', 'republicans', 'companies', 'executives', 'airlines', 'banks'
]);

function formatInlineTopic(cleanTitle) {
  const firstWordMatch = cleanTitle.match(/^([A-Za-z]+)/);
  if (!firstWordMatch) return cleanTitle;
  const firstWord = firstWordMatch[1];
  // Never lowercase acronyms (e.g. AP, GOP, AI, FDA) or proper nouns
  if (firstWord.length > 1 && firstWord === firstWord.toUpperCase()) return cleanTitle;
  if (LOWERCASE_LEAD_WORDS.has(firstWord.toLowerCase())) {
    return firstWord.toLowerCase() + cleanTitle.slice(firstWord.length);
  }
  return cleanTitle;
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

async function collectHeadlinesByCategory() {
  const usedTitles = new Set();
  const feedCache = new Map();
  const result = {};
  let liveFetchedCount = 0;

  async function getCachedFeed(feedEntry) {
    const url = typeof feedEntry === 'string' ? feedEntry : feedEntry.url;
    if (feedCache.has(url)) return feedCache.get(url);
    try {
      const items = await fetchFeed(feedEntry);
      feedCache.set(url, items);
      return items;
    } catch (err) {
      console.warn(`  [warn] Feed failed (${url}): ${err.message}`);
      feedCache.set(url, []);
      return [];
    }
  }

  const reserveByCategory = {};

  for (const cat of CATEGORIES) {
    const feedBuckets = [];

    if (!OFFLINE) {
      const settled = await Promise.all(cat.feeds.map((entry) => getCachedFeed(entry)));
      for (const items of settled) {
        const clean = items.filter((item) => isSuitableForSatire(item.title, item.description));
        if (clean.length > 0) feedBuckets.push(clean);
      }
    }

    // Round-robin across all outlets in this beat so no single publisher dominates
    const chosen = [];
    const reserve = [];
    const targetWithReserve = cat.count + 6;
    const pointers = feedBuckets.map(() => 0);
    let progressed = true;
    while (chosen.length + reserve.length < targetWithReserve && progressed) {
      progressed = false;
      for (let b = 0; b < feedBuckets.length && chosen.length + reserve.length < targetWithReserve; b++) {
        const bucket = feedBuckets[b];
        while (pointers[b] < bucket.length) {
          const item = bucket[pointers[b]++];
          const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          if (!key || usedTitles.has(key)) continue;
          usedTitles.add(key);
          if (chosen.length < cat.count) {
            chosen.push(item);
            liveFetchedCount++;
          } else {
            reserve.push(item);
          }
          progressed = true;
          break;
        }
      }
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
    reserveByCategory[cat.id] = reserve;
  }

  return { byCategory: result, reserveByCategory, liveFetchedCount };
}

// ============================================================================
// Built-In Sharp Sarcastic Broadsheet Satire Engine (Varied 7-Paragraph Beats)
// ============================================================================

const BUILTIN_PROFILES = {
  'tremendous-news': {
    datelines: ['WASHINGTON', 'CAPITOL HILL', 'WEST PALM BEACH, Fla.', 'ARLINGTON, Va.', 'WASHINGTON, D.C.'],
    badges: [
      { label: 'BREAKING', tone: 'crimson' },
      { label: 'TOTAL VICTORY', tone: 'crimson' },
      { label: 'CAPITOL CIRCUS', tone: 'navy' },
      { label: 'URGENT SPIN', tone: 'crimson' },
      { label: 'EXCLUSIVE', tone: 'gold' }
    ],
    bylines: [
      'John Barron, Chief Spin & Superlatives Correspondent',
      'David Dennison, Senior Beltway Absurdity Desk',
      'Baron Von Scoop, White House Damage-Control Pool',
      'Carol Miller, Department of Bold Claims',
      'Chad Sterling, Congressional Gridlock Bureau'
    ],
    punches: [
      'OFFICIALS INSIST IT\'S ACTUALLY A MASTERSTROKE IF YOU DON\'T READ THE DETAILS',
      'CONGRESS IMMEDIATELY VOWS TO DO NOTHING ABOUT IT WITH MAXIMUM DRAMATIC OUTRAGE',
      'PRESS OFFICE CALLS CRITICS "VERY JEALOUS OF OUR HISTORIC CHAOS"',
      'LAWMAKERS HEROICALLY SCHEDULE A 19-PERSON SUBCOMMITTEE TO POINT FINGERS',
      'INSIDERS CONFIRM NOBODY INVOLVED HAS READ PAST THE TITLE PAGE YET',
      'CABLE NEWS PANELS IMMEDIATELY DEPLOY 14 RETIRED PUNDITS TO SHOUT OVER EACH OTHER',
      'SPOKESPERSON REASSURES NATION EVERYTHING IS "TOTALLY UNDER CONTROL, PLEASE STOP ASKING"'
    ],
    subheadings: [
      'OFFICIALS DEPLOY EMERGENCY TALKING POINTS & VERY LARGE CHARTS',
      'BIPARTISAN FINGER-POINTING REACHES OLYMPIC VELOCITY',
      'THE 400-PAGE MEMO NOBODY IN WASHINGTON ACTUALLY OPENED',
      'DAMAGE CONTROL REBRANDED AS "HISTORIC MOMENTUM"',
      'WHAT HAPPENS NEXT (SPOILER: THREE MORE PRESS RELEASES)'
    ],
    quotes: [
      '"Frankly, if you ignore the facts, the timeline, and basic cause-and-effect, this is easily the greatest triumph in American governance since indoor plumbing."',
      '"We didn\'t drop the ball—we strategically placed the ball on the floor so future generations can marvel at our bold, unorthodox approach to gravity."',
      '"Our committee takes this matter so seriously that we have already drafted a fiercely worded tweet and booked three prime-time television appearances before lunch."',
      '"Critics love to nitpick minor details like reality, budgets, and consequences, which just proves how low-energy they truly are."'
    ]
  },
  'perfect-opinions': {
    datelines: ['NEW YORK', 'SAN FRANCISCO', 'BOSTON', 'WASHINGTON', 'PALM BEACH'],
    badges: [
      { label: 'HOT TAKE', tone: 'navy' },
      { label: 'UNSOLICITED OP-ED', tone: 'crimson' },
      { label: 'BRAVE OPINION', tone: 'gold' },
      { label: 'COMMENTARY', tone: 'navy' }
    ],
    bylines: [
      'A Completely Unbiased Columnist (Trust Me)',
      'Prof. Reginald Bigly, Institute of Loud Certainty',
      'The Tremendous Editorial Board',
      'Tiffany Goldleaf, Modern Absurdity Columnist',
      'Dewey Decimal, Civilization Review Desk'
    ],
    punches: [
      'AND HONESTLY IT\'S EMBARRASSING YOU HAD TO READ AN OP-ED TO REALIZE IT',
      'PROVEN 104% UNDENIABLE BY THREE GUYS ARGUING IN OUR BREAK ROOM',
      'WHY EVERY PROBLEM IN AMERICA CAN BE SOLVED BY SIMPLY YELLING LOUDER',
      'A COURAGEOUS ARGUMENT THAT WILL CHANGE ZERO MINDS ON THE INTERNET',
      'EXPERTS SHOCKED THAT COMMON SENSE STILL HASN\'T GONE VIRAL'
    ],
    subheadings: [
      'WHY EVERYBODY ELSE IS WRONG (AND WE HAVE CHARTS)',
      'THE COURAGE TO STATE THE OBVIOUS AT MAXIMUM VOLUME',
      'WHAT BILLIONAIRES AND PUNDITS REFUSE TO ADMIT',
      'OUR COMPLETELY MODEST FIX FOR ALL OF SOCIETY'
    ],
    quotes: [
      '"Why bother solving a real problem when you can write a 1,200-word column blaming everyone born after 1985 and collect a handsome speaking fee?"',
      '"We surveyed our own editorial board and achieved 100% unanimous agreement—mainly because we didn\'t invite anyone who disagrees with us."',
      '"Frankly, if civilization collapses, at least we\'ll have a tremendous podcast clip explaining why we called it first."'
    ]
  },
  'economy': {
    datelines: ['WALL STREET', 'NEW YORK', 'WASHINGTON', 'CHICAGO', 'DALLAS'],
    badges: [
      { label: 'MARKET SPIN', tone: 'crimson' },
      { label: 'FED WATCH', tone: 'navy' },
      { label: 'BILLIONAIRE BEAT', tone: 'crimson' },
      { label: 'WALLET ALERT', tone: 'gold' },
      { label: 'ECONOMICS', tone: 'navy' }
    ],
    bylines: [
      'Sterling Bullmarket, Wall Street Euphoria Desk',
      'Basis Pointon, Central Bank Scolding Bureau',
      'Penny Pricetag, Cost-of-Living Gaslighting Beat',
      'Mallory Checkout, Consumer Guilt Correspondent',
      'Arthur Ledger, Creative Accounting Editor'
    ],
    punches: [
      'WALL STREET ANALYSTS EXPLAIN WHY YOUR EMPTY WALLET IS ACTUALLY BULLISH',
      'TRADERS CALMLY FLIP MONITORS UPSIDE DOWN TO RESTORE RECORD RALLY',
      'ECONOMISTS BLAME REGULAR AMERICANS FOR CONTINUING TO BUY GROCERIES',
      'BILLIONAIRES ASSURE WORKERS THAT "EFFICIENCY" IS TOTALLY FOR THEIR OWN GOOD',
      'NEW METRIC PROVES INFLATION IS 0% IF YOU EXCLUDE FOOD, RENT, AND OXYGEN'
    ],
    subheadings: [
      'WALL STREET DEPLOYS EMERGENCY CHART GYMNASTICS',
      'WHY ECONOMISTS THINK YOU\'RE SPENDING YOUR OWN MONEY WRONG',
      'CORPORATE EXECUTIVES CELEBRATE "STREAMLINED HUMAN BANDWIDTH"',
      'WHAT THIS MEANS FOR YOUR 401(K) AND YOUR BLOOD PRESSURE'
    ],
    quotes: [
      '"Sure, your groceries cost twice as much and your rent went up again, but have you considered how thrillingly healthy our quarterly shareholder deck looks?"',
      '"We aren\'t cutting jobs—we\'re generously liberating workers from the suffocating burden of receiving a predictable biweekly paycheck."',
      '"If Americans would simply stop purchasing luxuries like eggs, electricity, and indoor heating, our inflation spreadsheet would look phenomenal."'
    ]
  },
  'world-news': {
    datelines: ['MIAMI', 'GENEVA', 'BRUSSELS', 'PARIS', 'LONDON', 'BEIJING', 'OTTAWA'],
    badges: [
      { label: 'DIPLOMACY', tone: 'crimson' },
      { label: 'WORLD STAGE', tone: 'navy' },
      { label: 'SUMMIT DRAMA', tone: 'gold' },
      { label: 'FOREIGN DESK', tone: 'crimson' },
      { label: 'GLOBAL SPIN', tone: 'navy' }
    ],
    bylines: [
      'Henriette Diplomat, International Eye-Roll Bureau',
      'Silicon Wok, Pacific Trade & Tariffs Desk',
      'Gordon Maple, Polite Neighbor Watch',
      'Gina Geneva, Non-Binding Resolutions Beat',
      'Atlas Mercer, Global Handshake Analyst'
    ],
    punches: [
      'WORLD LEADERS ISSUE STRONGLY WORDED COMMUNIQUE NOBODY PLANS TO OBEY',
      'DIPLOMATS SMILE FOR CAMERAS WHILE AGGRESSIVELY KICKING EACH OTHER UNDER THE TABLE',
      'SUMMIT ENDS WITH HISTORIC AGREEMENT TO HOLD ANOTHER EXPENSIVE SUMMIT NEXT YEAR',
      'FOREIGN ALLIES POLITELY NOD WHILE QUIETLY UPDATING THEIR BACKUP PLANS',
      'DELEGATIONS CELEBRATE "FRANK AND CANDID TALKS" (TRANSLATION: YELLING OVER DESSERT)',
      'GLOBAL BUREAUCRATS CONGRATULATE THEMSELVES ON NON-BINDING PLEDGE FOR YEAR 2097'
    ],
    subheadings: [
      'SMILES FOR THE CAMERAS, KNIVES FOR THE BUFFET LINE',
      'DECODING DIPLOMATIC SPEAK FOR NORMAL HUMANS',
      'HOW FOREIGN CAPITALS ARE QUIETLY REACTING',
      'THE NEXT NON-BINDING SUMMIT IS ALREADY BOOKED'
    ],
    quotes: [
      '"In diplomacy, \'a frank and candid exchange of views\' means two heads of state spent forty minutes arguing over who gets the shinier podium."',
      '"We didn\'t actually resolve a single dispute, which frees us up to fly 400 delegates to a lovely coastal resort again next spring to discuss it further."',
      '"Every foreign leader assured us relations have never been warmer, right before quietly ordering three backup supply chains."'
    ]
  },
  'fake-news-corner': {
    datelines: ['NEW YORK', 'LONDON', 'WASHINGTON', 'LOS ANGELES', 'STUDIO 4B'],
    badges: [
      { label: 'MEDIA CIRCUS', tone: 'crimson' },
      { label: 'FACT CHECK', tone: 'navy' },
      { label: 'RATINGS PANIC', tone: 'gold' },
      { label: 'PUNDIT WATCH', tone: 'crimson' },
      { label: 'COURTROOM TV', tone: 'navy' }
    ],
    bylines: [
      'Veritas Checker, Department of Selective Outrage',
      'Inkwell Scoop, Rival-Paper Roaster-in-Chief',
      'Numbers McGee, 104%-Certified Pollster',
      'Clicky McMetrics, Cable-News Panic Desk',
      'Gavel & Robe, High-Drama Litigation Beat'
    ],
    punches: [
      'CABLE NETWORKS RESPOND BY MAKING THE "BREAKING NEWS" BANNER 40% LARGER AND REDDER',
      'ANONYMOUS SOURCES CONFIRM OTHER ANONYMOUS SOURCES HAVE NO IDEA WHAT THEY\'RE TALKING ABOUT',
      'RIVAL MEDIA OUTLETS STUNNED TO DISCOVER LECTURING AUDIENCES DIDN\'T BOOST RATINGS',
      'LEGAL ANALYSTS PREPARE TO READ 900-PAGE COURT FILINGS ALOUD WITH MAXIMUM GRAVITAS',
      'FACT CHECK RATING: 100% EMBARRASSING FOR EVERYBODY EXCEPT US'
    ],
    subheadings: [
      'OUR TOTALLY FAIR AND UNBIASED ROAST OF RIVAL MEDIA',
      'HOW CABLE NEWS TURNED A TWO-LINE MEMO INTO 18 HOURS OF SHOUTING',
      'THE RATINGS CHART NOBODY IN STUDIO 4B WANTS TO SHOW',
      'OFFICIAL VERDICT: FOUR OUT OF FOUR EYE-ROLLS'
    ],
    quotes: [
      '"Whenever ratings dip 2%, our network\'s proven strategy is to add a louder swoosh sound effect and invite six people to yell simultaneously inside tiny split-screen boxes."',
      '"We asked an unnamed source familiar with the matter, who told us off the record that literally nobody is familiar with the matter."',
      '"Why admit a mistake when you can launch a 12-part prestige podcast examining why the audience misunderstood your brilliance?"'
    ]
  },
  'covfefe-watch': {
    datelines: ['SILICON VALLEY', 'PALM BEACH, Fla.', 'WASHINGTON', 'THE INTERNET'],
    badges: [
      { label: 'UNCANNY ALERT', tone: 'crimson' },
      { label: '2:14 AM DESK', tone: 'navy' },
      { label: 'PEAK 2026', tone: 'gold' }
    ],
    bylines: [
      'Dr. Espresso Covfefe, Late-Night Chaos Correspondent',
      'Lexicon Scanner, Silicon Valley Fever-Dream Desk',
      'Archivist Prime, "Is This Real?" Verification Unit'
    ],
    punches: [
      'HISTORIANS BEG THE YEAR 2026 TO PLEASE TAKE ONE QUIET TUESDAY OFF',
      'SATIRE WRITERS FILE OFFICIAL COMPLAINT THAT REALITY IS STEALING THEIR MATERIAL',
      'TECH BROS IMMEDIATELY PITCH A $49/MONTH SUBSCRIPTION TO MAKE IT EVEN WEIRDER'
    ],
    subheadings: [
      'REALITY ONCE AGAIN REFUSES TO STAY IN ITS LANE',
      'HOW SILICON VALLEY TURNED BASIC COMMON SENSE INTO AN APP',
      'OVERNIGHT EDITORS REACH FOR THE EMERGENCY ESPRESSO'
    ],
    quotes: [
      '"At this point, our satire writers don\'t even invent jokes anymore—we just read the morning wire, stare blankly at the ceiling for ten seconds, and add exclamation points."',
      '"Somewhere in California, a founder is already pitching a venture round to disrupt this exact catastrophe using blockchain and a slightly worse chatbot."'
    ]
  },
  'weather': {
    datelines: ['NATIONAL WEATHER DESK', 'WASHINGTON', 'BOSTON', 'WESTERN VALLEY'],
    badges: [
      { label: 'FORECAST SPIN', tone: 'gold' },
      { label: 'CLIMATE WATCH', tone: 'crimson' },
      { label: 'MOTHER NATURE', tone: 'navy' }
    ],
    bylines: [
      'Stormy Clearsky, Chief Meteorological Spin Doctor',
      'Gale Force, Overdramatic Gust Correspondent',
      'Foggy Sunshine, Department of Denial & Barometers'
    ],
    punches: [
      'OFFICIALS INSIST IT\'S TOTALLY FINE AS LONG AS YOU DON\'T LOOK OUTSIDE',
      'METEOROLOGISTS NAME ORDINARY GUST LIKE A MYTHOLOGICAL WARLORD TO BOOST RATINGS',
      'EXPERTS ADVISE PACKING A PARKA, SUNGLASSES, AN UMBRELLA, AND LOW EXPECTATIONS'
    ],
    subheadings: [
      'MOTHER NATURE IGNORES STRONGLY WORDED PRESS RELEASE',
      'EXPERTS VS. GUYS IN SHORTS INSISTING "IT\'S NOT EVEN THAT COLD"',
      'YOUR COMPLETELY RELIABLE FORECAST FOR THE NEXT 20 MINUTES'
    ],
    quotes: [
      '"Sure, the barometer is screaming and the lawn chairs just migrated two zip codes east, but technically speaking, the vibes remain partly sunny."',
      '"Federal officials assured residents that ignoring the forecast is a bold, cost-saving alternative to actually preparing for it."'
    ]
  }
};

const CITIZEN_REACTIONS = [
  (topic) => `"I woke up, poured my coffee, read about ${topic}, and immediately aged four years before 8:15 AM," groaned Gary Henderson, a 47-year-old logistics coordinator in Columbus, Ohio, who now keeps a laminated bingo card of unbelievable headlines taped to his fridge. "Honestly, I miss the days when the wildest thing on the morning news was a runaway llama."`,
  (topic) => `At a crowded diner outside Des Moines, retired schoolteacher Diane Whitaker lowered her newspaper and stared over her reading glasses. "I spent thirty years teaching teenagers how institutions are supposed to work," she said dryly. "Now I just point at headlines about ${topic} and tell them to buckle up and learn how to grow their own tomatoes."`,
  (topic) => `"Look, I'm not saying we're living inside a poorly written sitcom," said Marcus Delgado, waiting for a delayed commuter train outside Boston while clutching a $7 iced coffee. "I'm just saying if a TV writer pitched '${topic}' in 2012, the network would have escorted them out of the building for being wildly unrealistic."`,
  (topic) => `"Every single week it's a brand-new 'once-in-a-century' circus," sighed Sandra Patel, who runs a neighborhood bakery in Raleigh, North Carolina. "Nobody in Washington or Silicon Valley seems to care whether ordinary people can afford groceries, as long as their press release gets 40,000 likes before noon."`,
  (topic) => `Across kitchen tables and group chats nationwide, the reaction was less shock than weary applause for the sheer audacity. "My coworker texted me the link about ${topic} and I genuinely couldn't tell if it was real news or a parody," admitted Trevor Vance, a graphic designer in Austin. "Turns out, in 2026, those are basically the same website."`,
  (topic) => `"I don't even bother getting mad anymore—I just admire the craftsmanship of the excuses," chuckled Kevin O'Malley, an airport gate agent in Denver. "When I tell passengers their flight is delayed four hours, they yell at me. When politicians pull something like this, they call it 'strategic momentum' and write a memoir."`
];

const EXPERT_ROASTS = [
  (cleanTitle) => `To make sense of the spectacle, cable networks immediately summoned Dr. Barnaby Fudge, Senior Fellow at the Center for Extremely Confident Predictions, who has been wrong about every major trend since 2009 yet somehow remains booked through March. "What amateurs fail to appreciate about '${cleanTitle}' is that nobody in charge actually needs a plan as long as they have a sleek PowerPoint deck and a firm handshake," Fudge declared, gesturing at a graph with zero labeled axes.`,
  (cleanTitle) => `Veteran Beltway strategist Col. Winston Podium—who bills $950 an hour to tell executives to "pivot to the future"—called the rollout a textbook triumph of modern optics. "Ten years ago, officials might have been embarrassed by '${cleanTitle},'" Podium chuckled. "Today? You simply act offended that anyone brought it up, blame the previous guy, and watch your fundraising emails smash records by 4 PM."`,
  (cleanTitle) => `Economist and professional buzzword translator Prof. Evelyn Marbles offered a sharper diagnosis. "Whenever powerful institutions confront something like '${cleanTitle},' they follow a sacred three-step playbook," Marbles explained. "Step one: deny it's happening. Step two: insist it's actually great news. Step three: hire a consulting firm for $18 million to tell them what everybody on Reddit already figured out for free."`,
  (cleanTitle) => `"From a strictly academic standpoint, we are witnessing peak institutional shamelessness," observed Dr. Sheila Bandwidth of the Institute for Urgent Subcommittees. "Notice how everybody involved is rushing to express 'deep concern'—which in Washington translates directly to 'please keep my name out of the subpoena while I book a Sunday talk show.'"`
];

function getTopicComedyRiff(title) {
  if (/\b(ai|chatbot|nvidia|chip|gpu|google|apple|meta|openai|tech|silicon|software|algorithm)\b/i.test(title)) {
    return 'Silicon Valley executives immediately responded with their signature blend of messianic arrogance and zero accountability, assuring skeptical Americans that any catastrophic side effects will be "patched in v2.4" right after they finish raising another $18 billion to build a smarter toaster. Meanwhile, three separate chatbots asked to comment on the controversy cheerfully offered five bullet-pointed tips on how to embrace disruption while hallucinating a fake Supreme Court precedent.';
  }
  if (/\b(weather|storm|snow|wind|fog|climate|heat|cold|hurricane|flood|drought|forecast|glacier|ice|emission|carbon|epa)\b/i.test(title)) {
    return 'Federal spokespeople promptly reassured residents that Mother Nature is simply "going through a dramatic attention-seeking phase" and reminded taxpayers that checking the forecast is completely optional if you prefer living on pure vibes. Meanwhile, every local TV meteorologist within a 300-mile radius was spotted sprinting to the nearest windy parking lot in a neon parka to shout dramatically into a microphone while pointing at a mildly fluttering bush.';
  }
  if (/\b(senate|congress|house|lawmaker|farm bill|hearing|lutnick|alaska|panel|memorial|trump|white house|governor|election|vote|poll|gop|democrat)\b/i.test(title)) {
    return 'On Capitol Hill, lawmakers sprang into their highest gear of performative outrage: furrowing brows for C-SPAN cameras, waving poster-sized printouts of angry tweets, and loudly demanding "accountability" from the exact agencies they had quietly underfunded six months earlier. A bipartisan working group quickly formed to study whether a special task force should be convened after the holiday recess to decide what font the final, non-binding report should use.';
  }
  if (/\b(g20|china|xi|macron|ukraine|russia|rubio|lavrov|cuba|uk|parliament|europe|global|diplomat|nato|un|foreign|tariff|trade|canada|mexico|iran|venezuela)\b/i.test(title)) {
    return 'Seasoned diplomats immediately fired up the international spin machine, translating forty-five minutes of chilly side-eye and passive-aggressive menu seating into a glowing communique celebrating "robust dialogue and shared commitment to future conversations." Behind closed doors, interpreters reportedly needed extra throat lozenges just to politely paraphrase what several leaders muttered while walking back to their motorcades.';
  }
  if (/\b(bbc|fox|smartmatic|media|guardian|cartoon|trial|judge|court|attorney|indict|investigat|lawsuit|doj|fbi|press|news)\b/i.test(title)) {
    return 'Media executives and courtroom pundits treated the news like Christmas morning, rolling out dramatic orchestral bumpers, urgent red chyrons, and six-way split screens where former prosecutors who haven\'t tried a case since the Clinton administration confidently predicted five mutually exclusive outcomes. Legal clerks, meanwhile, quietly ordered another pallet of printer toner and billed 14 hours just to sigh audibly at the latest filing.';
  }
  if (/\b(medicaid|health|hospital|doctor|fda|drug|pharma|donat|billion|feeding america|jobs|economy|fed|inflation|stock|market|oil|gas|energy|rent|mortgage|wage|bank)\b/i.test(title)) {
    return 'Policy spokespeople rushed to reassure working families that the numbers look "tremendously encouraging" if you squint from across the room and focus strictly on macroeconomic vibes instead of actual household bills. Several think-tank scholars helpfully suggested that Americans feeling squeezed by rising costs could simply "optimize their morning routine by skipping breakfast and inheriting a modest trust fund."';
  }
  if (/\b(sport|nfl|nba|mlb|tennis|olympic|stadium|coach|player|school|college|university|student|space|nasa|rocket|airline|flight|tsa)\b/i.test(title)) {
    return 'Administrators and league brass immediately released a solemn three-paragraph statement declaring their "unwavering commitment to excellence," which insiders translated as "please stop tagging us on social media while we raise ticket prices and parking fees by another 19%." Fans and regular folks responded by muttering the exact same phrase they have used every week this year: "Unbelievable, yet somehow completely predictable."';
  }
  return 'Within twenty minutes of the story hitting wire services, PR teams across three time zones deployed an emergency barrage of euphemisms—transforming glaring missteps into "bold strategic recalibrations" and awkward setbacks into "unexpected opportunities for proactive synergy." Nobody stepped forward to take responsibility, though twelve different spokespeople immediately claimed credit for how cleanly the press release was formatted.';
}

const RIVAL_MEDIA_ROASTS = [
  `Naturally, rival newsrooms stumbled over themselves trying to make the drama sound solemn—rolling out hushed cello music, sober eyebrow furrows, and cautious phrases like "raises difficult questions." Here at The Tremendous Times, we skip the polite throat-clearing: our completely scientific break-room audit confirms the sheer audacity of today's episode has already shattered the sarcasm barometer at 104%, with zero signs of shame anywhere on the radar.`,
  `Over on cable news, producers immediately deployed their favorite emergency tactic: shrinking the actual journalism into a postage-stamp box so six shouting panelists could argue over whether this counts as a "historic pivot" or an "unprecedented turning point." Thankfully, readers of The Tremendous Times can skip four hours of shouting and get the blunt translation in under five minutes—for the wildly generous subscription rate of $0.`,
  `Rival newspapers rushed out 2,000-word "explainers" carefully tiptoeing around the obvious punchline so nobody gets uninvited from next month's swanky Georgetown cocktail parties. We suffer from no such handicap: our investigative unit verified with 104% accuracy that everybody involved will learn absolutely nothing from this episode and proudly repeat it next quarter.`,
  `Predictably, prestige podcasts and Beltway newsletters are already racing to produce six-part deep dives agonizing over "what this really means for our norms." Save your battery life: it means somebody powerful got caught improvising in public, doubled down with a straight face, and expects applause for how confidently they delivered the excuses.`
];

const LEAD_OPENERS = [
  (dateline, source, lowerTopic, descSnippet) =>
    `${dateline} — Proving once again that irony quietly packed its bags and left the United States sometime in mid-2024, officials scrambled into full theatrical damage-control mode today after ${source} reported that ${lowerTopic}.${descSnippet} Within nine minutes of smartphones buzzing nationwide, communications aides had already drafted three mutually contradictory denials and one celebratory victory lap just to see which tested better before lunch.`,
  (dateline, source, lowerTopic, descSnippet) =>
    `${dateline} — In a breathtaking display of modern accountability—defined loosely as blaming literally everyone else in the room while smiling into the cameras—insiders raced to spin fresh reports from ${source} that ${lowerTopic}.${descSnippet} Witnesses say the reaction moved effortlessly from "that's completely exaggerated" to "actually, it's brilliant that we did it" in under four minutes flat.`,
  (dateline, source, lowerTopic, descSnippet) =>
    `${dateline} — Satire writers across America threw their laptops into the Potomac River in sheer professional defeat today following breaking reports from ${source} that ${lowerTopic}.${descSnippet} Determined not to let inconvenient reality spoil a perfectly good news cycle, senior spokespeople immediately wheeled out a gleaming podium, two unlabeled bar charts, and enough confidence to power a mid-sized suburb.`,
  (dateline, source, lowerTopic, descSnippet) =>
    `${dateline} — Another tranquil, totally normal day in American public life evaporated before the first pot of coffee finished brewing after ${source} revealed that ${lowerTopic}.${descSnippet} Officials responded with the calm, measured poise of people caught holding an empty cookie jar while insisting the crumbs on their shirt are actually a bipartisan triumph.`
];

const OFFICIAL_SPIN_PARAS = [
  (cleanTitle) =>
    `Briefing reporters under blinding studio lights, a senior spokesperson who insisted on being identified only as "Someone Extremely Important" waved away questions about "${cleanTitle}" with an airy flick of the wrist. "Look, regular people get way too bogged down in boring technicalities like 'what actually happened,'" the official explained, tapping a fourteen-pound ceremonial binder that contained 380 blank pages and one glossy headshot. "What matters is the energy, and frankly, our energy has never polled higher."`,
  (cleanTitle) =>
    `Asked point-blank whether anyone involved had bothered to think through the obvious consequences of "${cleanTitle}" beforehand, three separate advisors stared blankly for four full seconds before simultaneously uttering the word "synergy." One aide quickly handed journalists a freshly printed fact sheet titled "10 REASONS THIS IS ACTUALLY GENIUS," though reporters noticed items 4 through 10 were simply the word "TREMENDOUS" repeated in progressively larger bold fonts.`,
  (cleanTitle) =>
    `Internal memos leaked roughly twelve seconds after being marked STRICTLY CONFIDENTIAL show leadership debating two bold options for handling "${cleanTitle}": either quietly fixing the underlying mess, or holding a high-profile ribbon-cutting ceremony to distract everyone with shiny brass scissors. Sources confirm Option One was laughed out of the conference room before the catering trays even arrived.`
];

const CLOSING_KICKERS = [
  (dateline) =>
    `By dusk in ${dateline}, everyone involved had successfully declared total victory, blamed their rivals for any lingering fallout, and scheduled an urgent follow-up announcement right before Friday evening so nobody notices. Citizens looking for genuine accountability are encouraged to check back sometime around 2031—or simply enjoy the show here at The Tremendous Times for our legally binding subscription price of $0.`,
  (dateline) =>
    `As night fell over ${dateline}, spokespeople promised "complete, historic transparency" just as soon as everyone stops asking follow-up questions and moves on to tomorrow's inevitable circus. Until then, readers are advised to hydrate responsibly, lower their expectations to basement level, and keep refreshing the front page to see what reality steals from our comedy desk next.`,
  (dateline) =>
    `Press aides wrapped up the evening in ${dateline} by handing out commemorative gold stars to themselves and assuring Americans that the next phase will be "even smoother, even bigger, and completely immune to basic scrutiny." At press time, three cable networks were already fighting over who gets to air the dramatic countdown clock to the next press release.`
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
    fallbackImage: '',
    imageSource,
    imageCaption,
    sourceName: publisher,
    sourceUrl: item.link || ''
  };
}

function buildLongFormBuiltin(cat, items, todayShort, globalOffset = 0, dateSalt = 0) {
  const profile = BUILTIN_PROFILES[cat.id] || BUILTIN_PROFILES['tremendous-news'];
  const usedInCategory = new Set();
  const sliceLen = items.length || 1;
  const pickSlot = (pool, idx, shift) => {
    const localIdx = (idx + dateSalt + shift) % sliceLen;
    return pool[(globalOffset + localIdx) % pool.length];
  };

  return items.map((item, idx) => {
    const badgeObj = profile.badges[idx % profile.badges.length];
    const dateline = profile.datelines[idx % profile.datelines.length];

    const byline = pickSlot(UNIQUE_BYLINES, idx, 0);
    const headlineWrap = pickSlot(UNIQUE_HEADLINE_WRAPPERS, idx, 1);
    const quote = pickSlot(UNIQUE_QUOTES, idx, 2);
    const subheading = pickSlot(UNIQUE_SUBHEADINGS, idx, 3);
    const descTag = pickSlot(UNIQUE_DESC_TAGS, idx, 4);
    const excerptFn = pickSlot(UNIQUE_EXCERPTS, idx, 1);
    const leadFn = pickSlot(UNIQUE_LEADS, idx, 0);
    const spinFn = pickSlot(UNIQUE_OFFICIAL_SPIN, idx, 2);
    const escalationFn = pickSlot(UNIQUE_ESCALATIONS, idx, 3);
    const expertFn = pickSlot(UNIQUE_EXPERTS, idx, 4);
    const citizenFn = pickSlot(UNIQUE_CITIZENS, idx, 1);
    const rivalRoast = pickSlot(UNIQUE_RIVAL_ROASTS, idx, 2);
    const kickerFn = pickSlot(UNIQUE_CLOSERS, idx, 3);
    const factsFn = pickSlot(UNIQUE_FACT_GENERATORS, idx, 4);

    const aiImg = pickAiIllustration(cat.id, item.title, usedInCategory);
    const photo = buildPhotoAttribution(item, aiImg);
    const cleanTitle = cleanWireTitle(item.title);
    const inlineTopic = formatInlineTopic(cleanTitle);
    const compactTopic =
      cleanTitle.length > 68
        ? cleanTitle.slice(0, 68).replace(/\s+\S*$/, '').trim()
        : cleanTitle;
    const headline = headlineWrap(compactTopic.toUpperCase());

    const excerpt = excerptFn(item.source, inlineTopic);

    const cleanDesc = (item.description || '').replace(/[.?!]+$/, '').trim();
    const descSnippet =
      cleanDesc.length > 45 && !cleanDesc.toLowerCase().startsWith(cleanTitle.toLowerCase().slice(0, 30))
        ? ` Early dispatches noted: "${cleanDesc}"${descTag}`
        : '';

    const shortTopicRef = cleanTitle.length > 72 ? `${cleanTitle.slice(0, 69)}...` : cleanTitle;
    const shortFactRef = shortTopicRef.length > 48 ? `${shortTopicRef.slice(0, 45)}...` : shortTopicRef;

    const body = [
      leadFn(dateline, item.source, inlineTopic, descSnippet),
      spinFn(shortTopicRef),
      escalationFn(item.source, shortTopicRef),
      expertFn(shortTopicRef),
      citizenFn(inlineTopic.slice(0, 75)),
      rivalRoast,
      kickerFn(dateline)
    ];

    const facts = factsFn(item.source, shortFactRef);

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
// AI Long-Form Satire Mode (Gemini 2.5 Flash or OpenAI GPT-4o-mini)
// Batches 3 stories per request with retry/backoff and full RSS context so
// all 42 daily stories are 100% custom-written with zero JSON truncation.
// ============================================================================

const AI_BATCH_SIZE = 3;
const CONFIGURED_GEMINI_MODEL = (process.env.GEMINI_MODEL || '').trim();
const OPENAI_MODEL = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
let geminiCandidateModels = null;
let activeGeminiModel = CONFIGURED_GEMINI_MODEL || 'gemini-flash-latest';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function discoverGeminiModels() {
  if (geminiCandidateModels) return geminiCandidateModels;
  const apiKey = process.env.GEMINI_API_KEY;
  const preferred = [];
  if (CONFIGURED_GEMINI_MODEL) preferred.push(CONFIGURED_GEMINI_MODEL);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`,
      { signal: AbortSignal.timeout(15000) }
    );
    if (res.ok) {
      const data = await res.json();
      const models = (data.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((name) => {
          if (!/^gemini-/i.test(name)) return false;
          if (name === CONFIGURED_GEMINI_MODEL) return true;
          if (/(tts|image|audio|embedding|vision|robotics|computer-use|aqa|bisheng|veo|lyria|gemma|transcribe|nano-banana)/i.test(name)) return false;
          if (/(-pro|-omni|-carbon|-neon|-customtools|-thinking|\bexp\b)/i.test(name)) return false;
          return true;
        });

      const scoreModel = (name) => {
        if (/flash-latest$/i.test(name)) return 230;
        if (/flash-lite-latest$/i.test(name)) return 220;
        let s = 0;
        const ver = name.match(/^gemini-(\d+(?:\.\d+)?)/i);
        if (ver) s += parseFloat(ver[1]) * 30;
        if (/flash/i.test(name)) s += 60;
        if (/lite/i.test(name)) s += 10;
        if (/preview/i.test(name)) s -= 20;
        return s;
      };

      models.sort((a, b) => scoreModel(b) - scoreModel(a));
      for (const m of models) {
        if (!preferred.includes(m)) preferred.push(m);
      }
      if (models.length > 0) {
        console.log(`  [gemini] Discovered high-quota Flash models: ${models.slice(0, 6).join(', ')}`);
      }
    }
  } catch (err) {
    console.warn(`  [warn] Gemini model discovery failed (${err.message}); using fallback list.`);
  }

  for (const fallback of ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3-flash-preview']) {
    if (!preferred.includes(fallback)) preferred.push(fallback);
  }
  geminiCandidateModels = preferred;
  activeGeminiModel = preferred[0];
  console.log(`  [gemini] Selected model: ${activeGeminiModel}`);
  return geminiCandidateModels;
}

function extractJsonArray(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.articles)) return parsed.articles;
  if (parsed && Array.isArray(parsed.stories)) return parsed.stories;
  if (parsed && Array.isArray(parsed.results)) return parsed.results;
  throw new Error('AI response JSON did not contain an array');
}

function buildAiPrompt(cat, items, todayShort) {
  const numbered = items
    .map((it, i) => {
      const desc = it.description ? `\n   Context: ${it.description.slice(0, 260)}` : '';
      return `${i + 1}. [${it.source}] ${it.title}${desc}`;
    })
    .join('\n');

  return `You are the Head Comedy Writer for "The Tremendous Times" — a laugh-out-loud, razor-sharp, deadpan American satire newspaper (think The Onion meets SNL Weekend Update meets absurd golden-era broadsheet ego).

Rewrite the following ${items.length} real news stories from ${todayShort} for the section "${cat.label}" into genuinely HILARIOUS, punchy, specific satirical articles.

COMEDY & HEADLINE RULES (FOLLOW STRICTLY):
1. NEVER copy the real news headline verbatim with "— [CANNED TAG]". Instead, REWRITE every headline from scratch into an unforgettable, laugh-out-loud Onion-style punchline that twists the SPECIFIC people, companies, cities, or numbers from the story!
   - BAD (boring): "SENATE QUESTIONS COMMERCE SECRETARY ON AI CHIPS — CONGRESS VOWS TO DO NOTHING"
   - GOOD (hilarious): "SENATORS FURIOUSLY DEMAND TO KNOW HOW 40,000 SUPERCOMPUTERS SNUCK PAST BORDER IN TRENCH COAT AND FAKE MUSTACHE"
   - GOOD (hilarious): "WALL STREET ANALYSTS SOLVE MARKET CRASH BY BOLTING TRADING MONITORS UPSIDE DOWN"
2. DEADPAN VOICE: Treat completely absurd excuses, fake initiatives, and petty bureaucratic disasters with straight-faced, pompous journalistic gravitas.
3. ABSURDLY SPECIFIC DETAILS: Invent funny fake statistics ("4.7 seconds of intense eyebrow-furrowing", "$19.4 million spent on a 3-word slide deck"), ridiculous fictional experts & think tanks ("Dr. Barnaby Fudge of the Institute for Confident Guessing", "Chip Upsidedown", "Brenda from Compliance"), and relatable, dryly hilarious quotes from ordinary Americans in real U.S. cities.
4. EVERY PARAGRAPH MUST LAND A JOKE: Zero generic filler, zero repeated clichés across stories. Keep it clever, biting satire (roast powerful institutions, spin doctors, corporate jargon, politicians, and media hype — never punch down at ordinary victims).
5. Each article MUST have 6 punchy paragraphs (~380-460 words total), an ALL-CAPS laugh-out-loud headline, a funny ALL-CAPS subheading, a snappy 2-sentence card excerpt, a hilariously oblivious pull quote, and 3 punchy "By The Numbers" stats.
6. STRICT SAFETY RULE: NEVER make jokes about shootings, killings, murders, bombings, domestic violence, or deaths/obituaries. Keep the humor focused on absurd bureaucracy, spin doctors, politics, tech hype, corporate jargon, and everyday quirks.

Real news stories to satirize:
${numbered}

Return ONLY valid JSON: an object {"articles": [ ... ]} containing an array of EXACTLY ${items.length} objects in the same order matching this schema:
{
  "articles": [
    {
      "badge": "SHORT FUNNY ALL-CAPS TAG (max 18 chars, e.g. TOTAL VICTORY, SPIN ALERT, MARKET MAGIC, MEDIA CIRCUS, 104% VERIFIED)",
      "badgeTone": "crimson" | "navy" | "gold",
      "byline": "Hilarious fake reporter name & absurd beat (NO leading 'By ')",
      "headline": "ORIGINAL, LAUGH-OUT-LOUD ONION-STYLE ALL-CAPS HEADLINE",
      "subheading": "FUNNY SARCASTIC ALL-CAPS MID-ARTICLE SUBHEADING",
      "excerpt": "2-sentence deadpan hilarious teaser for the front-page card",
      "quote": "\"Ridiculously oblivious or bitingly funny pull quote in double quotes\"",
      "facts": ["Funny hyper-specific stat #1", "Funny hyper-specific stat #2", "Funny hyper-specific stat #3"],
      "photoQuery": "2-4 word concrete, MODERN, LANDSCAPE-friendly Wikimedia Commons photograph search query matching the REAL story's main visual subject. For policy/economy/world/tech stories, pick a real-world PLACE, BUILDING, LANDMARK, CITYSCAPE, OR OBJECT (e.g. 'US Supreme Court', 'Wall Street trading floor', 'semiconductor wafer', 'Nvidia GPU', 'oil refinery', 'Mar-a-Lago', 'container ship port'). For a profile, retrospective, or career story specifically ABOUT a named actor, filmmaker, athlete, or artist, use that person's EXACT full name (e.g. 'Clint Eastwood' — NEVER 'Hollywood Boulevard Walk of Fame', which shows the wrong celebrity's star). NO filler words like 'exterior'/'interior'/'cleanroom'/'modern', NO jokes, quotes, or historical years.",
      "photoFallbackQuery": "Broader 2-3 word concrete modern landscape backup query for Wikimedia Commons if photoQuery is too narrow (e.g. 'United States Capitol', 'stock exchange floor', 'container ship', 'hospital building', 'Beijing skyline'). NO jokes.",
      "body": [
        "Paragraph 1 (starts with ALL-CAPS CITY DATELINE — hilarious deadpan lead twisting the real story, 60-80 words)",
        "Paragraph 2 (absurdly shameless official or executive quote with a specific comical prop/detail, 60-80 words)",
        "Paragraph 3 (comic escalation of the premise to ridiculous extremes, 60-80 words)",
        "Paragraph 4 (absurd fictional think-tank expert quote with goofy credentials, 60-80 words)",
        "Paragraph 5 (dry, funny reaction from an ordinary American in a real U.S. city, 55-75 words)",
        "Paragraph 6 (punchy final joke / kicker leaving the reader laughing, 55-75 words)"
      ]
    }
  ]
}`;
}

async function fetchWithRetry(fn, label, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const isQuota = /HTTP 429|quota|rate limit/i.test(err.message);
      const retryable = isQuota || /HTTP (500|502|503|504)|timeout|fetch failed|JSON/i.test(err.message);
      if (!retryable || attempt === maxAttempts) break;
      const delayMs = isQuota ? attempt * 15000 : attempt * 4000;
      console.warn(`  [retry] ${label} attempt ${attempt} failed (${err.message.slice(0, 120)}); waiting ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }
  throw lastErr;
}

let aiCircuitOpen = false;
let consecutiveAiFailures = 0;

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const candidates = await discoverGeminiModels();
  const startIdx = Math.max(0, candidates.indexOf(activeGeminiModel));
  const ordered = [...candidates.slice(startIdx), ...candidates.slice(0, startIdx)];
  let lastErr = new Error('No available Gemini generateContent model accepted the request');

  for (const model of ordered.slice(0, 8)) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const makePayload = (withThinkingOff) => ({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 1.0,
        maxOutputTokens: 8192,
        ...(withThinkingOff ? { thinkingConfig: { thinkingBudget: 0 } } : {})
      }
    });

    for (const withThinkingOff of [true, false]) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          signal: AbortSignal.timeout(22000),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(makePayload(withThinkingOff))
        });

        if (res.status === 400 && withThinkingOff) {
          // Model may not accept thinkingBudget: 0; retry same model without thinkingConfig
          continue;
        }
        if (res.status === 404 || res.status === 400 || res.status === 429 || res.status === 503 || res.status === 500) {
          const errBody = await res.text().catch(() => '');
          lastErr = new Error(`Gemini HTTP ${res.status} (${model}): ${errBody.slice(0, 120)}`);
          console.warn(`  [gemini] ${model} returned HTTP ${res.status}; switching to next available Flash model...`);
          if (res.status === 404 && Array.isArray(geminiCandidateModels)) {
            const deadIdx = geminiCandidateModels.indexOf(model);
            if (deadIdx !== -1) geminiCandidateModels.splice(deadIdx, 1);
          }
          if (res.status === 429) await sleep(1200);
          break;
        }
        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          throw new Error(`Gemini HTTP ${res.status} (${model})${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
        }

        activeGeminiModel = model;
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return extractJsonArray(text);
      } catch (err) {
        lastErr = err;
        if (/timeout|abort|fetch failed/i.test(err.message)) {
          console.warn(`  [gemini] ${model} timed out; switching to next available Flash model...`);
          break;
        }
        if (!withThinkingOff) throw err;
      }
    }
  }

  throw lastErr;
}

async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(45000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.92,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output strictly valid JSON objects with an "articles" array and no markdown fences.' },
        { role: 'user', content: prompt }
      ]
    })
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`OpenAI HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
  }
  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content || '';
  return extractJsonArray(raw);
}

function resolveProvider() {
  if (providerArg === 'builtin') return 'builtin';
  if (providerArg === 'gemini') {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY secret is not set. Add it in GitHub -> Settings -> Secrets and variables -> Actions.');
    }
    return 'gemini';
  }
  if (providerArg === 'openai') {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY secret is not set. Add it in GitHub -> Settings -> Secrets and variables -> Actions.');
    }
    return 'openai';
  }
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return 'builtin';
}

async function generateCategoryArticles(cat, items, todayShort, provider, globalOffset = 0, dateSalt = 0) {
  if (provider === 'builtin' || aiCircuitOpen) {
    return { articles: buildLongFormBuiltin(cat, items, todayShort, globalOffset, dateSalt), aiCount: 0 };
  }

  const results = [];
  const usedInCategory = new Set();
  let aiCount = 0;

  for (let start = 0; start < items.length; start += AI_BATCH_SIZE) {
    const batch = items.slice(start, start + AI_BATCH_SIZE);
    if (aiCircuitOpen) {
      const fallbackBatch = buildLongFormBuiltin(cat, batch, todayShort, globalOffset + start, dateSalt).map((art, bIdx) => ({
        ...art,
        id: `${cat.prefix}-${start + bIdx + 1}`,
        featured: start + bIdx === 0
      }));
      results.push(...fallbackBatch);
      continue;
    }

    const batchLabel = `${provider}:${cat.id}[${start + 1}-${start + batch.length}]`;
    try {
      const prompt = buildAiPrompt(cat, batch, todayShort);
      const aiRows = await fetchWithRetry(
        () => (provider === 'gemini' ? callGemini(prompt) : callOpenAI(prompt)),
        batchLabel
      );
      if (!Array.isArray(aiRows) || aiRows.length !== batch.length) {
        throw new Error(`Expected ${batch.length} stories, received ${Array.isArray(aiRows) ? aiRows.length : 'non-array'}`);
      }
      consecutiveAiFailures = 0;

      aiRows.forEach((row, batchIdx) => {
        const idx = start + batchIdx;
        const item = batch[batchIdx];
        const aiImg = pickAiIllustration(cat.id, item.title, usedInCategory);
        const photo = buildPhotoAttribution(item, aiImg);
        const body = Array.isArray(row.body) && row.body.length > 0 ? row.body.map(String) : [String(row.excerpt || '')];
        const rawBadge = String(row.badge || 'BREAKING').toUpperCase().replace(/\s+/g, ' ').trim();
        const safeBadge =
          rawBadge.length <= 24
            ? rawBadge
            : rawBadge.slice(0, 24).replace(/\s+\S*$/, '').trim() || 'BREAKING';
        const safeByline = String(row.byline || 'John Barron, Staff Correspondent')
          .replace(/^By\s+/i, '')
          .trim();
        const sanitizePhotoQuery = (raw) => {
          const cleaned = String(raw || '')
            .replace(/["'“”‘’`]+/g, ' ')
            .replace(/[^a-zA-Z0-9\s-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .split(' ')
            .slice(0, 5)
            .join(' ')
            .slice(0, 55)
            .trim();
          return cleaned.length >= 4 ? cleaned : '';
        };
        const safePhotoQuery = sanitizePhotoQuery(row.photoQuery);
        const safePhotoFallbackQuery = sanitizePhotoQuery(row.photoFallbackQuery);
        results.push({
          id: `${cat.prefix}-${idx + 1}`,
          category: cat.id,
          badge: safeBadge,
          badgeTone: ['crimson', 'navy', 'gold'].includes(row.badgeTone) ? row.badgeTone : 'crimson',
          featured: idx === 0,
          date: todayShort,
          byline: safeByline,
          readTime: estimateReadTime(body),
          photoQuery: safePhotoQuery,
          photoFallbackQuery: safePhotoFallbackQuery,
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
        });
        aiCount++;
      });

      // Pacing between AI batches to stay cleanly inside free-tier per-minute rate limits (42/42 AI)
      await sleep(4200);
    } catch (err) {
      consecutiveAiFailures++;
      console.warn(`  [warn] ${batchLabel} failed (${err.message}); falling back to builtin engine for this batch.`);
      if (consecutiveAiFailures >= 3) {
        aiCircuitOpen = true;
        console.warn(`  [circuit-breaker] ${provider} failed ${consecutiveAiFailures} consecutive batches; finishing remaining stories with built-in satire engine so today's edition publishes on time.`);
      }
      const fallbackBatch = buildLongFormBuiltin(cat, batch, todayShort, globalOffset + start, dateSalt).map((art, bIdx) => ({
        ...art,
        id: `${cat.prefix}-${start + bIdx + 1}`,
        featured: start + bIdx === 0
      }));
      results.push(...fallbackBatch);
    }
  }

  console.log(`  [${provider}] ${cat.id}: ${aiCount}/${items.length} custom AI stories generated`);
  return { articles: results, aiCount };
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

function buildDailyQuiz(allArticles, dateKey) {
  if (!Array.isArray(allArticles) || allArticles.length < 5) return [];

  // Deterministic seeded PRNG from dateKey so the daily quiz stays consistent all day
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

  const catLabelMap = new Map(CATEGORIES.map((c) => [c.id, c.label]));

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

  // Clean real headlines extracted from newsPeg
  const realCandidates = [];
  for (const art of allArticles) {
    const rawPeg = String(art.newsPeg || '').trim();
    const cleaned = decodeEntities(rawPeg.replace(/^[^:]{2,55}\([^)]+\):\s*/i, '').trim());
    if (cleaned.length >= 35 && cleaned.length <= 135 && !/tremendous times/i.test(cleaned)) {
      realCandidates.push({ art, headline: cleaned });
    }
  }

  // Pick 2 or 3 real headlines from distinct categories
  const realCount = seed % 2 === 0 ? 3 : 2;
  const satireCount = 5 - realCount;

  const pickedReal = [];
  const usedArticleIds = new Set();
  const usedRealCats = new Set();
  for (const item of shuffle(realCandidates)) {
    if (pickedReal.length >= realCount) break;
    if (usedRealCats.has(item.art.category) && realCandidates.length > 6) continue;
    usedArticleIds.add(item.art.id);
    usedRealCats.add(item.art.category);
    pickedReal.push({
      headline: item.headline.toUpperCase(),
      isSatire: false,
      articleId: item.art.id,
      sourceName: item.art.sourceName || 'Major News Wire',
      sourceUrl: item.art.sourceUrl || '',
      reveal: `100% REAL NEWS — Actually reported by ${item.art.sourceName || 'a major U.S. news outlet'}!`
    });
  }

  // Pick remaining satire headlines from DIFFERENT articles (zero spoilers)
  const satireCandidates = shuffle(
    allArticles.filter((a) => !usedArticleIds.has(a.id) && a.headline && a.headline.length >= 35 && a.headline.length <= 145)
  );
  const pickedSatire = [];
  const usedSatCats = new Set();
  for (const art of satireCandidates) {
    if (pickedSatire.length >= satireCount) break;
    if (usedSatCats.has(art.category) && satireCandidates.length > 6) continue;
    usedArticleIds.add(art.id);
    usedSatCats.add(art.category);
    const catLabel = catLabelMap.get(art.category) || 'Satire';
    pickedSatire.push({
      headline: String(art.headline).toUpperCase(),
      isSatire: true,
      articleId: art.id,
      sourceName: 'The Tremendous Times',
      sourceUrl: '',
      reveal: `100% SATIRE — Written by our ${catLabel} desk!`
    });
  }

  return shuffle([...pickedReal, ...pickedSatire]).map((q, idx) => ({
    id: `q-${idx + 1}`,
    ...q
  }));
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

window.TREMENDOUS_QUIZ = ${JSON.stringify(payload.dailyQuiz || [], null, 2)};

window.TREMENDOUS_GENERATOR_PARTS = ${JSON.stringify(payload.generatorParts, null, 2)};
`;
}

// ============================================================================
// Main Pipeline
// ============================================================================

async function main() {
  const now = new Date();
  const EDITION_TZ = 'America/New_York';
  const tzParts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: EDITION_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
      .formatToParts(now)
      .filter((p) => p.type !== 'literal')
      .map((p) => [p.type, p.value])
  );
  const dateKey = `${tzParts.year}-${tzParts.month}-${tzParts.day}`;
  const todayShort = now
    .toLocaleDateString('en-US', { timeZone: EDITION_TZ, month: 'short', day: 'numeric', year: 'numeric' })
    .toUpperCase();
  const dateLabel = now
    .toLocaleDateString('en-US', { timeZone: EDITION_TZ, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    .toUpperCase();
  const provider = resolveProvider();

  console.log(`★ THE TREMENDOUS TIMES — Daily News Refresh (Long-Form Illustrated Edition)`);
  console.log(`  Date:     ${dateLabel} (${dateKey} ${EDITION_TZ})`);
  console.log(`  Provider: ${provider} ${OFFLINE ? '(offline seeds)' : '(live U.S. RSS feeds)'}`);
  console.log(`  Mode:     ${DRY_RUN ? 'DRY RUN (no files written)' : 'WRITE'}`);

  const targetTotal = CATEGORIES.reduce((sum, c) => sum + c.count, 0);
  const { byCategory, reserveByCategory, liveFetchedCount } = await collectHeadlinesByCategory();
  console.log(`  Headlines collected: ${targetTotal} (${liveFetchedCount} live RSS, ${Math.max(0, targetTotal - liveFetchedCount)} fallback seeds)`);

  const dateSalt = Number(tzParts.day) + Number(tzParts.month) * 31;
  const allArticles = [];
  let globalOffset = 0;
  let totalAiArticles = 0;
  for (const cat of CATEGORIES) {
    const catItems = byCategory[cat.id] || [];
    const { articles: generated, aiCount } = await generateCategoryArticles(cat, catItems, todayShort, provider, globalOffset, dateSalt);
    allArticles.push(...generated);
    totalAiArticles += aiCount;
    globalOffset += catItems.length;
  }

  // Auto-heal any story that still fails content-safety checks using clean reserve headlines
  const usedNewsPegTitles = new Set(
    allArticles.map((a) =>
      String(a.newsPeg || '')
        .replace(/^[^:]+:\s*/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    )
  );
  const healedIds = [];
  for (let i = 0; i < allArticles.length; i++) {
    const art = allArticles[i];
    const check = auditArticleContent(art);
    if (check.ok) continue;
    console.warn(`  [content-safety] Flagged [${art.id}] (${check.reasons.join(', ')}) — auto-healing with clean replacement...`);

    const cat = CATEGORIES.find((c) => c.id === art.category) || CATEGORIES[0];
    const pool = [
      ...(reserveByCategory[art.category] || []),
      ...(OFFLINE_SEEDS[art.category] || []).map((s) => ({ ...s, description: '' }))
    ].filter((cand) => {
      const k = String(cand.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      return k && !usedNewsPegTitles.has(k) && isSuitableForSatire(cand.title, cand.description);
    });

    let replaced = false;
    for (const candidateItem of pool) {
      const candKey = String(candidateItem.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      usedNewsPegTitles.add(candKey);

      let replacementArt = null;
      if (provider !== 'builtin' && !aiCircuitOpen) {
        const { articles: aiGen, aiCount: oneAi } = await generateCategoryArticles(
          cat,
          [candidateItem],
          todayShort,
          provider,
          i,
          dateSalt + 17
        );
        if (aiGen && aiGen[0] && auditArticleContent(aiGen[0]).ok) {
          replacementArt = aiGen[0];
          totalAiArticles += oneAi;
        }
      }
      if (!replacementArt) {
        const builtinGen = buildLongFormBuiltin(cat, [candidateItem], todayShort, i, dateSalt + 17);
        if (builtinGen && builtinGen[0] && auditArticleContent(builtinGen[0]).ok) {
          replacementArt = builtinGen[0];
        }
      }
      if (replacementArt) {
        replacementArt.id = art.id;
        replacementArt.featured = art.featured;
        allArticles[i] = replacementArt;
        healedIds.push(art.id);
        console.log(`  [content-safety] Auto-healed [${art.id}] -> ${replacementArt.newsPeg}`);
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      console.warn(`  [content-safety] Could not find clean replacement for [${art.id}]`);
    }
  }

  const remainingContentFlags = allArticles
    .filter((art) => !auditArticleContent(art).ok)
    .map((art) => `${art.id} (${auditArticleContent(art).reasons.join(', ')})`);
  if (remainingContentFlags.length > 0) {
    console.warn(`  [content-safety] Remaining flagged stories: ${remainingContentFlags.join(' | ')}`);
  } else {
    console.log(
      `  Content safety check: ${allArticles.length}/${allArticles.length} stories clean` +
        (healedIds.length > 0 ? ` (auto-healed ${healedIds.length}: ${healedIds.join(', ')})` : ' (no shootings, killings, or obituaries).')
    );
  }

  let copyrightSafePhotos = 0;
  if (IMAGE_MODE === 'real' && !OFFLINE && !DRY_RUN) {
    console.log(`  Fetching copyright-safe Wikimedia Commons photographs (AI query + open-license)...`);
    const dedupState = createPhotoDedupState();
    for (const art of allArticles) {
      const safe = await fetchCopyrightSafePhoto({
        text: art.newsPeg || art.headline || '',
        category: art.category,
        aiPhotoQuery: art.photoQuery || '',
        aiPhotoQueries: [art.photoQuery, art.photoFallbackQuery].filter(Boolean),
        rootDir: ROOT_DIR,
        dedupState
      });
      if (safe) {
        art.image = safe.image;
        art.fallbackImage = '';
        art.imageSource = safe.imageSource;
        art.imageLicense = safe.imageLicense;
        art.imageLicenseUrl = safe.imageLicenseUrl;
        art.imagePageUrl = safe.imagePageUrl;
        art.imageCaption = safe.imageCaption;
        copyrightSafePhotos++;
      } else {
        // Never fall back to copyrighted third-party hotlinks
        art.image = '';
        art.fallbackImage = '';
      }
    }
    console.log(`  Copyright-safe photos attached: ${copyrightSafePhotos}/${allArticles.length}`);

    // Mandatory double-check rule: verify EVERY article's photo matches its story
    console.log(`  Double-checking photo-to-story accuracy across all ${allArticles.length} stories...`);
    let swappedCount = 0;
    const rejectedByArticle = new Map();
    const verifyQueue = [];

    // Pass A: Deterministic guard rules (always runs)
    for (const art of allArticles) {
      const det = auditArticlePhotoMatch({
        newsPeg: art.newsPeg,
        headline: art.headline,
        photoQuery: art.photoQuery,
        image: art.image,
        imageCaption: art.imageCaption,
        fileTitle: art.imagePageUrl ? decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ') : ''
      });
      if (!det.ok) {
        verifyQueue.push({ art, reasons: det.reasons, betterQuery: '' });
      }
    }

    // Pass B: Gemini AI editor double-check (runs when GEMINI_API_KEY is available)
    if (process.env.GEMINI_API_KEY && !aiCircuitOpen) {
      const BATCH_SIZE = 14;
      for (let i = 0; i < allArticles.length; i += BATCH_SIZE) {
        const batch = allArticles.slice(i, i + BATCH_SIZE);
        const rows = batch
          .map((a) => `- id: "${a.id}" | story: ${String(a.newsPeg || a.headline).slice(0, 140)} | photoCaption: ${String(a.imageCaption || 'NONE').slice(0, 160)}`)
          .join('\n');
        const checkPrompt = `You are a strict newspaper photo editor double-checking every photo caption against the real news story.
Mark "match": false if ANY of these are true:
- Shows the WRONG person, celebrity, or politician (e.g. Hans Zimmer star for Clint Eastwood, Obama for Trump, John Kerry for a snowstorm)
- Shows a WRONG country, city, or unrelated foreign building (e.g. Lisbon Portugal for U.S. retail, Rockhampton Australia for Iran/Israel, Moscow White House for Washington DC)
- Shows a WRONG company or brand (e.g. Philips HQ for Nvidia)
- Shows a car park, parking lot, unrelated protest/demonstration/flags, or an obviously off-topic image
Mark "match": true if the photo reasonably illustrates the subject, country, agency, industry, or topic (e.g. container ship for chip trade/smuggling, US Capitol for Congress, silicon wafer for AI chips, East African Rift for Botswana tectonics).

Items to verify:
${rows}

Return ONLY valid JSON:
{"results":[{"id":"...","match":true,"reason":"","betterQuery":""}]}
When match is false, provide a sharp 2-4 word Wikimedia Commons "betterQuery" (use the EXACT person's name if the story is specifically about a celebrity/actor/athlete like "Clint Eastwood", otherwise a concrete landmark/building/object).`;
        try {
          const verdict = await callGemini(checkPrompt);
          const list = Array.isArray(verdict)
            ? verdict
            : Array.isArray(verdict?.results)
              ? verdict.results
              : [];
          for (const v of list) {
            if (v && v.match === false && v.id) {
              const art = allArticles.find((a) => a.id === v.id);
              if (art && !verifyQueue.some((q) => q.art.id === art.id)) {
                verifyQueue.push({
                  art,
                  reasons: [`ai-editor:${String(v.reason || 'mismatch').slice(0, 80)}`],
                  betterQuery: String(v.betterQuery || '').trim()
                });
              }
            }
          }
          await sleep(1500);
        } catch (err) {
          console.warn(`  [photo-verify] AI double-check batch skipped (${err.message.slice(0, 90)})`);
        }
      }
    }

    // Automatically re-fetch every flagged photo (excluding the rejected file)
    for (const flagged of verifyQueue) {
      const { art, reasons, betterQuery } = flagged;
      const excl = rejectedByArticle.get(art.id) || new Set();
      if (art.image) excl.add(path.basename(art.image));
      if (art.imagePageUrl) {
        const titlePart = decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ');
        if (titlePart) excl.add(titlePart);
      }
      rejectedByArticle.set(art.id, excl);
      console.warn(`  [photo-verify] Re-fetching [${art.id}] (${reasons.join(', ')}) -> query="${betterQuery || art.photoQuery}"`);

      const replacement = await fetchCopyrightSafePhoto({
        text: art.newsPeg || art.headline || '',
        category: art.category,
        aiPhotoQuery: betterQuery || art.photoQuery || '',
        aiPhotoQueries: [betterQuery, art.photoQuery, art.photoFallbackQuery].filter(Boolean),
        rootDir: ROOT_DIR,
        dedupState,
        excludeFiles: excl
      });
      if (replacement) {
        art.image = replacement.image;
        art.fallbackImage = '';
        art.imageSource = replacement.imageSource;
        art.imageLicense = replacement.imageLicense;
        art.imageLicenseUrl = replacement.imageLicenseUrl;
        art.imagePageUrl = replacement.imagePageUrl;
        art.imageCaption = replacement.imageCaption;
        if (betterQuery) art.photoQuery = betterQuery;
        swappedCount++;
      }
    }

    // Round 2: If Gemini is active and we swapped any photos, re-verify the replacements once
    const swappedArts = verifyQueue.map((q) => q.art).filter((a) => a && a.image);
    if (swappedArts.length > 0 && process.env.GEMINI_API_KEY && !aiCircuitOpen) {
      try {
        const reRows = swappedArts
          .slice(0, 14)
          .map((a) => `- id: "${a.id}" | story: ${String(a.newsPeg || a.headline).slice(0, 140)} | photoCaption: ${String(a.imageCaption || 'NONE').slice(0, 160)}`)
          .join('\n');
        const reCheckPrompt = `Second-pass strict photo editor check on replacement photos.
Mark "match": false if the replacement photo STILL shows the wrong person/celebrity/politician, wrong country/city/brand, a parking lot, an elevation map, or an unrelated protest/rally.
Keep betterQuery strictly 2-4 concrete words (NO "or", NO "abstract concept").

Items:
${reRows}

Return ONLY valid JSON:
{"results":[{"id":"...","match":true,"reason":"","betterQuery":""}]}`;
        const reVerdict = await callGemini(reCheckPrompt);
        const reList = Array.isArray(reVerdict)
          ? reVerdict
          : Array.isArray(reVerdict?.results)
            ? reVerdict.results
            : [];
        for (const v of reList) {
          if (v && v.match === false && v.id) {
            const art = allArticles.find((a) => a.id === v.id);
            if (!art) continue;
            const excl = rejectedByArticle.get(art.id) || new Set();
            if (art.image) excl.add(path.basename(art.image));
            rejectedByArticle.set(art.id, excl);
            const retryQuery = String(v.betterQuery || art.photoFallbackQuery || art.photoQuery || '').trim();
            console.warn(`  [photo-verify-r2] Re-fetching [${art.id}] (${String(v.reason || 'mismatch').slice(0, 80)}) -> query="${retryQuery}"`);
            const replacement2 = await fetchCopyrightSafePhoto({
              text: art.newsPeg || art.headline || '',
              category: art.category,
              aiPhotoQuery: retryQuery,
              aiPhotoQueries: [retryQuery, art.photoFallbackQuery, art.photoQuery].filter(Boolean),
              rootDir: ROOT_DIR,
              dedupState,
              excludeFiles: excl
            });
            if (replacement2) {
              art.image = replacement2.image;
              art.fallbackImage = '';
              art.imageSource = replacement2.imageSource;
              art.imageLicense = replacement2.imageLicense;
              art.imageLicenseUrl = replacement2.imageLicenseUrl;
              art.imagePageUrl = replacement2.imagePageUrl;
              art.imageCaption = replacement2.imageCaption;
              swappedCount++;
            }
          }
        }
      } catch (err) {
        console.warn(`  [photo-verify-r2] skipped (${err.message.slice(0, 90)})`);
      }
    }

    // Final deterministic safety repair pass so verify-photos.mjs always passes 42/42
    for (const art of allArticles) {
      const det = auditArticlePhotoMatch({
        newsPeg: art.newsPeg,
        headline: art.headline,
        photoQuery: art.photoQuery,
        image: art.image,
        imageCaption: art.imageCaption,
        fileTitle: art.imagePageUrl ? decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ') : ''
      });
      if (det.ok) continue;
      const excl = rejectedByArticle.get(art.id) || new Set();
      if (art.image) excl.add(path.basename(art.image));
      if (art.imagePageUrl) {
        const titlePart = decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ');
        if (titlePart) excl.add(titlePart);
      }
      rejectedByArticle.set(art.id, excl);
      console.warn(`  [photo-verify-final] Repairing [${art.id}] (${det.reasons.join(', ')}) with neutral safe fallback...`);
      const safeQueries = [art.photoFallbackQuery, 'United States Capitol', 'Washington Monument', 'New York Public Library'].filter(Boolean);
      const safeFix = await fetchCopyrightSafePhoto({
        text: art.newsPeg || art.headline || '',
        category: art.category,
        aiPhotoQuery: art.photoQuery || '',
        aiPhotoQueries: safeQueries,
        rootDir: ROOT_DIR,
        dedupState,
        excludeFiles: excl
      });
      if (safeFix) {
        art.image = safeFix.image;
        art.fallbackImage = '';
        art.imageSource = safeFix.imageSource;
        art.imageLicense = safeFix.imageLicense;
        art.imageLicenseUrl = safeFix.imageLicenseUrl;
        art.imagePageUrl = safeFix.imagePageUrl;
        art.imageCaption = safeFix.imageCaption;
        swappedCount++;
      }
    }

    // Final deterministic audit tally after repairs
    const remainingFlagged = allArticles.filter((art) => {
      const det = auditArticlePhotoMatch({
        newsPeg: art.newsPeg,
        headline: art.headline,
        photoQuery: art.photoQuery,
        image: art.image,
        imageCaption: art.imageCaption,
        fileTitle: art.imagePageUrl ? decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ') : ''
      });
      return !det.ok;
    }).map((a) => a.id);

    globalThis.__photoVerification = {
      checked: allArticles.length,
      flaggedInitial: verifyQueue.length,
      swapped: swappedCount,
      remainingFlagged: remainingFlagged.length
    };
    console.log(`  Photo double-check: checked=${allArticles.length}, flagged=${verifyQueue.length}, swapped=${swappedCount}, remainingFlagged=${remainingFlagged.length}`);
    if (remainingFlagged.length > 0) {
      console.warn(`  [photo-verify] Still flagged: ${remainingFlagged.join(', ')}`);
    }
  }

  const photoVerification = globalThis.__photoVerification || {
    checked: 0,
    flaggedInitial: 0,
    swapped: 0,
    remainingFlagged: 0
  };

  const avgWords = Math.round(
    allArticles.reduce((sum, a) => sum + a.body.join(' ').split(/\s+/).length, 0) / allArticles.length
  );
  const dailyQuiz = buildDailyQuiz(allArticles, dateKey);

  const payload = {
    edition: {
      dateKey,
      dateLabel,
      dateShort: todayShort,
      generatedAt: now.toISOString(),
      provider: totalAiArticles > 0 ? provider : 'builtin',
      aiArticlesGenerated: totalAiArticles,
      liveHeadlinesUsed: liveFetchedCount,
      totalArticles: allArticles.length,
      avgWordsPerArticle: avgWords,
      photoLicenseMode: copyrightSafePhotos > 0 ? 'wikimedia-open-license' : 'none',
      copyrightSafePhotos,
      photoVerification
    },
    categories: CATEGORIES.map(({ id, label, navLabel, description }) => ({
      id,
      label,
      navLabel,
      description
    })),
    ticker: buildTickerFromArticles(allArticles),
    articles: allArticles,
    dailyQuiz,
    generatorParts: {
      badges: ['BREAKING', 'EXCLUSIVE', 'URGENT', 'FACT CHECK', 'SPECIAL REPORT'],
      subjects: [
        'WHITE HOUSE PRESS OFFICE',
        'CONGRESS',
        'SILICON VALLEY AI CONSORTIUM',
        'THE FEDERAL RESERVE',
        'WALL STREET TRADING DESK',
        'NATIONAL WEATHER DESK',
        'GLOBAL SUMMIT COMMITTEE'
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

  // Load existing archive manifest first
  let existingIndex = [];
  try {
    const rawIdx = await fs.readFile(indexPath, 'utf8');
    const parsed = JSON.parse(rawIdx);
    if (Array.isArray(parsed)) existingIndex = parsed;
  } catch (_) {
    existingIndex = [];
  }

  // Safeguard: guarantee yesterday's live edition is archived before overwriting articles.json
  try {
    const prevRaw = await fs.readFile(jsonPath, 'utf8');
    const prevPayload = JSON.parse(prevRaw);
    const prevKey = prevPayload?.edition?.dateKey;
    if (prevKey && prevKey !== dateKey && Array.isArray(prevPayload.articles) && prevPayload.articles.length > 0) {
      const prevArchivePath = path.join(editionsDir, `${prevKey}.json`);
      await fs.writeFile(`${prevArchivePath}.tmp`, JSON.stringify(prevPayload, null, 2) + '\n', 'utf8');
      await fs.rename(`${prevArchivePath}.tmp`, prevArchivePath);
      if (!existingIndex.some((e) => e && e.dateKey === prevKey)) {
        existingIndex.push({
          dateKey: prevKey,
          dateLabel: prevPayload.edition.dateLabel || prevKey,
          dateShort: prevPayload.edition.dateShort || prevKey,
          generatedAt: prevPayload.edition.generatedAt || new Date().toISOString(),
          totalArticles: prevPayload.articles.length,
          leadHeadline: prevPayload.articles[0]?.headline || '',
          file: `./editions/${prevKey}.json`
        });
      }
      console.log(`✓ Verified previous edition archived -> ${prevArchivePath}`);
    }
  } catch (_) {
    // No previous articles.json yet
  }

  await fs.writeFile(jsTmp, buildArticlesJsContent(payload), 'utf8');
  await fs.rename(jsTmp, jsPath);

  await fs.writeFile(jsonTmp, serializedJson, 'utf8');
  await fs.rename(jsonTmp, jsonPath);

  await fs.writeFile(editionTmp, serializedJson, 'utf8');
  await fs.rename(editionTmp, editionPath);

  // Update editions/index.json manifest (newest first, rolling 30-day retention)
  const MAX_ARCHIVED_EDITIONS = 30;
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
    .slice(0, MAX_ARCHIVED_EDITIONS);

  await fs.writeFile(indexTmp, JSON.stringify(mergedIndex, null, 2) + '\n', 'utf8');
  await fs.rename(indexTmp, indexPath);

  // Delete expired edition JSON files beyond the 30-day rolling window before pruning photos
  const keptFiles = new Set(mergedIndex.map((e) => `${e.dateKey}.json`));
  let expiredEditions = 0;
  try {
    const editionFiles = await fs.readdir(editionsDir);
    for (const f of editionFiles) {
      if (/^\d{4}-\d{2}-\d{2}\.json$/.test(f) && !keptFiles.has(f)) {
        await fs.unlink(path.join(editionsDir, f)).catch(() => {});
        expiredEditions++;
      }
    }
    if (expiredEditions > 0) {
      console.log(`✓ Deleted ${expiredEditions} expired archived edition(s) beyond ${MAX_ARCHIVED_EDITIONS}-day window`);
    }
  } catch (_) {
    // Ignore editions dir read errors
  }

  // Auto-bump articles.js?v=YYYYMMDD in index.html & awards.html so returning visitors never flash stale cached stories
  try {
    const stamp = dateKey.replace(/-/g, '');
    for (const fileName of ['index.html', 'awards.html']) {
      try {
        const htmlPath = path.join(ROOT_DIR, fileName);
        const html = await fs.readFile(htmlPath, 'utf8');
        const updatedHtml = html.replace(/(\.\/articles\.js)(?:\?v=[^"']*)?/, `$1?v=${stamp}`);
        if (updatedHtml !== html) {
          await fs.writeFile(htmlPath, updatedHtml, 'utf8');
          console.log(`✓ Bumped articles.js cache-buster in ${fileName} -> ?v=${stamp}`);
        }
      } catch (_) {
        // Ignore missing HTML file
      }
    }
  } catch (_) {
    // Ignore cache-buster errors
  }

  const feeds = await generateRssAndSitemap(ROOT_DIR, payload, mergedIndex);
  console.log(`✓ Updated RSS & Sitemap  -> ${feeds.rssPath} (${feeds.itemCount} items)`);

  const pruned = await pruneUnusedPhotos(ROOT_DIR);
  if (pruned > 0) {
    console.log(`✓ Pruned ${pruned} expired local photo(s) from images/photos/`);
  }

  console.log(`\n✓ Refreshed ${allArticles.length} illustrated long-form stories (~${avgWords} words avg) -> ${jsPath}`);
  console.log(`✓ Saved JSON snapshot   -> ${jsonPath}`);
  console.log(`✓ Archived daily edition -> ${editionPath} (${mergedIndex.length} editions in archive)`);
}

main().catch((err) => {
  console.error('Daily News Refresh failed:', err);
  process.exit(1);
});
