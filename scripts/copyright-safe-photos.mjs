/**
 * THE TREMENDOUS TIMES — Copyright-Safe Real Photography Engine
 *
 * Searches Wikimedia Commons for genuine, landscape JPEG camera photographs
 * released under commercial- & parody-safe open licenses ONLY:
 *   - Public Domain (PD / PD-USGov / CC0)
 *   - Creative Commons Attribution (CC BY)
 *   - Creative Commons Attribution-ShareAlike (CC BY-SA)
 *
 * Strictly rejects non-commercial (NC), no-derivatives (ND), fair-use,
 * paintings, drawings, logos, maps, scans, and portraits.
 *
 * Downloads 960px optimized local copies into ./images/photos/ with a polite
 * User-Agent so GitHub Pages serves every photo reliably (zero hotlink/429
 * blocks) while displaying full photographer credit, license badge, and a
 * direct verification link to the Wikimedia Commons file page.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php';
const BOT_USER_AGENT =
  'TheTremendousTimesBot/1.0 (https://adriangy-bot.github.io/the-tremendous-times/; open-license-photo-fetcher)';

const SAFE_LICENSE_RE =
  /^(Public domain|PD\b|PD-|CC0\b|CC[- ]BY(?:[- ]SA)?\s*[0-9.]*)/i;
const UNSAFE_LICENSE_RE =
  /(NC|ND|Non-free|Fair use|Copyrighted|All rights reserved|Restricted|GFDL-only|Permission)/i;

const NON_PHOTO_RE =
  /\b(painting|oil on canvas|engraving|etching|lithograph|woodcut|watercolor|drawing|illustration|poster|stamp|postage|map of|locator map|coat of arms|flag of|logo|wordmark|seal of|signature|document|press release|page \d+|scanned|scan of|caricature|cartoon|sketch|diagram|chart|graph|screenshot|icon|emblem|medal|coin|banknote|book cover|newspaper front page|frontpage|sheet music|portrait painting|bust of|engraved|plan of|blueprint|floorplan|comic|svg|pdf|tiff)\b/i;

// Ordered topic matchers: first matching rule(s) provide crisp Wikimedia search queries
const TOPIC_QUERIES = [
  { re: /\blincoln memorial\b/i, queries: ['Lincoln Memorial Washington', 'National Mall Washington'] },
  { re: /\b(united nations|un ambassador|security council)\b/i, queries: ['United Nations General Assembly', 'United Nations headquarters'] },
  { re: /\b(sudan|sudanese|immigration|asylum|deport|border|refugee)\b/i, queries: ['US Customs border', 'Ellis Island Statue Liberty', 'Washington DC federal'] },
  { re: /\b(medicaid|medicare|healthcare|hospital|clinic|medical|doctor|maternity|pharmacy|drug|patient)\b/i, queries: ['hospital building USA', 'medical clinic doctor', 'pharmacy medicine'] },
  { re: /\b(farm bill|agriculture|farmer|crop|corn|soybean|livestock|pesticide|insecticide|bayer)\b/i, queries: ['corn field farm USA', 'tractor agriculture farm', 'Iowa farm harvest'] },
  { re: /\b(alaska|anchorage|juneau)\b/i, queries: ['Alaska State Capitol', 'Anchorage Alaska skyline', 'Alaska mountains'] },
  { re: /\b(nvidia|semiconductor|microchip|gpu|computing chips?|chip exports?|tsmc|intel)\b/i, queries: ['silicon wafer microchip', 'computer circuit board processor', 'server rack data center'] },
  { re: /\b(datacenter|data center|server farm)\b/i, queries: ['data center servers', 'server room racks', 'power plant electricity'] },
  { re: /\b(lake tahoe|forest service|national forest|wildfire|timber|national park|wildlife)\b/i, queries: ['Lake Tahoe California', 'Sierra Nevada forest', 'United States Forest Service'] },
  { re: /\b(tennis|college sports|ncaa|stadium|football|basketball|baseball|olympic|athlete)\b/i, queries: ['tennis court stadium', 'college stadium USA', 'US Open tennis court'] },
  { re: /\b(call cent|customer service|chatbot|openai|anthropic|claude|chatgpt|ai mode|ai search|artificial intelligence)\b/i, queries: ['computer office workspace', 'silicon valley tech', 'server room computer'] },
  { re: /\b(google|alphabet)\b/i, queries: ['Googleplex Mountain View', 'Google headquarters California', 'school classroom computer'] },
  { re: /\b(apple|genius bar|iphone|macbook)\b/i, queries: ['Apple Store retail', 'Apple Park Cupertino', 'laptop computer repair'] },
  { re: /\b(tiktok|european union|brussels|\beu\b|regulator)\b/i, queries: ['European Commission Brussels', 'European Parliament Brussels', 'smartphone hand screen'] },
  { re: /\b(philippine|manila|duterte)\b/i, queries: ['Philippine Senate Manila', 'Manila skyline Philippines', 'Malacanang Palace Manila'] },
  { re: /\b(house of lords|uk parliament|westminster|britain|british|burnham)\b/i, queries: ['Palace of Westminster London', 'Houses of Parliament London', 'London Big Ben'] },
  { re: /\b(\bbbc\b|licence fee|license fee|broadcasting house)\b/i, queries: ['BBC Broadcasting House London', 'television broadcast studio', 'radio microphone studio'] },
  { re: /\b(fox news|smartmatic|cable news|anchor|television|studio)\b/i, queries: ['television news studio', 'News Corp New York', 'broadcast camera studio'] },
  { re: /\b(guardian|newspaper|journalist|press|editorial|media|newsroom|substack)\b/i, queries: ['newspaper printing press', 'journalists press conference', 'newsstand newspapers'] },
  { re: /\b(cuba|havana)\b/i, queries: ['Havana Capitolio Cuba', 'Havana street Cuba', 'Cuba coastline Havana'] },
  { re: /\b(macron|france|paris|elysee)\b/i, queries: ['Elysee Palace Paris', 'Emmanuel Macron', 'Paris Arc de Triomphe'] },
  { re: /\b(ukraine|zelenskyy|kyiv|missile)\b/i, queries: ['Kyiv Independence Square', 'Ukraine parliament Kyiv', 'NATO Brussels headquarters'] },
  { re: /\b(russia|lavrov|kremlin|moscow)\b/i, queries: ['Moscow Kremlin Red Square', 'Russian Foreign Ministry Moscow', 'diplomacy flags summit'] },
  { re: /\b(china|xi jinping|beijing|taiwan)\b/i, queries: ['Great Hall of the People Beijing', 'Beijing skyline China', 'Shanghai financial district'] },
  { re: /\b(g20|summit|nato|diplomat|foreign minister|rubio|state department)\b/i, queries: ['G20 summit leaders', 'US Department of State Washington', 'international summit flags'] },
  { re: /\b(feeding america|food bank|philanthrop|donat|charity|mackenzie scott)\b/i, queries: ['food bank volunteers', 'supermarket grocery produce', 'community food distribution'] },
  { re: /\b(school|classroom|student|teacher|university|campus|education)\b/i, queries: ['university campus USA', 'classroom desks school', 'high school building USA'] },
  { re: /\b(wholesale|inflation|prices|grocery|energy prices|oil|gas|fuel|cpi|ppi|economy|jobs|labor)\b/i, queries: ['gas station fuel prices', 'cargo shipping port container', 'supermarket grocery aisle'] },
  { re: /\b(wall street|stock|dow|nasdaq|s&p|trader|market|investor|bank)\b/i, queries: ['New York Stock Exchange', 'Wall Street Manhattan', 'Federal Reserve Washington'] },
  { re: /\b(federal reserve|interest rate|treasury|powell|mortgage|recession)\b/i, queries: ['Federal Reserve Washington', 'US Treasury Building Washington', 'US dollar bills'] },
  { re: /\b(indict|trial|judge|court|supreme court|attorney general|lawsuit|legal|doj|fbi|prosecut)\b/i, queries: ['Supreme Court Washington', 'courthouse courtroom gavel', 'Department of Justice Washington'] },
  { re: /\b(senate|hearing|testif|congress|house|lawmaker|capitol|oversight|lutnick|commerce)\b/i, queries: ['United States Capitol Washington', 'US Senate chamber', 'Capitol Hill Washington'] },
  { re: /\b(white house|trump|oval office|executive order|press briefing|administration|mar-a-lago)\b/i, queries: ['White House Washington', 'White House press', 'Oval Office White House'] },
  { re: /\b(weather|storm|snow|blizzard|winter|wind|rain|climate|hurricane|flood|heat|drought|emissions|gas-powered)\b/i, queries: ['winter snowstorm city', 'storm clouds sky', 'power plant smokestacks'] },
  { re: /\b(space|nasa|rocket|spacex|satellite|aviation|airline|airport|flight|pentagon)\b/i, queries: ['NASA rocket launch', 'Pentagon Arlington Virginia', 'commercial airplane airport'] },
  { re: /\b(trade|tariff|port|cargo|shipping|truck|freight|supply chain)\b/i, queries: ['container ship port cargo', 'freight truck highway USA', 'Port of Los Angeles'] },
  { re: /\b(genius|opinion|war hawk|dove|essay|culture|philosophy|psycholog)\b/i, queries: ['Washington Monument dusk', 'Library of Congress interior', 'podium microphones press'] },
];

const CATEGORY_FALLBACK_QUERIES = {
  'tremendous-news': [
    'United States Capitol Washington',
    'White House Washington',
    'Supreme Court Washington',
    'Washington DC monuments',
    'US Congress Capitol Hill',
  ],
  'perfect-opinions': [
    'Library of Congress Washington',
    'podium microphones press',
    'Washington Monument Mall',
    'New York City skyline',
    'university lecture hall',
  ],
  economy: [
    'New York Stock Exchange',
    'Federal Reserve Washington',
    'container ship port cargo',
    'Wall Street Manhattan',
    'US Treasury Building Washington',
  ],
  'world-news': [
    'United Nations headquarters',
    'European Parliament Brussels',
    'Palace of Westminster London',
    'international flags summit',
    'US Department of State Washington',
  ],
  'fake-news-corner': [
    'newspaper printing press',
    'television broadcast studio',
    'press conference microphones',
    'newsroom journalism desk',
    'courthouse building USA',
  ],
  'covfefe-watch': [
    'data center servers',
    'silicon wafer microchip',
    'Silicon Valley California',
    'computer circuit board',
  ],
  weather: [
    'storm clouds landscape',
    'winter snow city street',
    'wind turbines energy',
    'national forest mountains',
  ],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripHtml(str) {
  return String(str || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeLicense(shortName, usageTerms) {
  const raw = stripHtml(shortName || usageTerms || '').trim();
  if (!raw) return null;
  if (UNSAFE_LICENSE_RE.test(raw)) return null;
  if (!SAFE_LICENSE_RE.test(raw)) return null;
  if (/^(Public domain|PD\b|PD-)/i.test(raw)) return 'Public Domain';
  if (/^CC0\b/i.test(raw)) return 'CC0 (Public Domain)';
  return raw.replace(/\s+/g, ' ');
}

function cleanArtist(rawArtist, rawCredit) {
  let artist = stripHtml(rawArtist || rawCredit || '');
  artist = artist
    .replace(/^Photo(?:graph)?\s*(?:by|:)\s*/i, '')
    .replace(/\s*\(talk\)/gi, '')
    .replace(/User:/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!artist || /^unknown$/i.test(artist) || artist.length < 2) {
    return 'Wikimedia Commons Contributor';
  }
  if (artist.length > 52) {
    artist = artist.slice(0, 49).trim() + '…';
  }
  return artist;
}

function cleanDescription(rawDesc, title) {
  let desc = stripHtml(rawDesc || '');
  if (!desc || desc.length < 12) {
    desc = String(title || '')
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
  }
  if (desc.length > 155) {
    desc = desc.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  }
  return desc;
}

function buildQueriesForArticle(text, category) {
  const hay = String(text || '');
  const list = [];
  for (const rule of TOPIC_QUERIES) {
    if (rule.re.test(hay)) {
      for (const q of rule.queries) {
        if (!list.includes(q)) list.push(q);
      }
    }
  }
  const catFallbacks = CATEGORY_FALLBACK_QUERIES[category] || CATEGORY_FALLBACK_QUERIES['tremendous-news'];
  for (const q of catFallbacks) {
    if (!list.includes(q)) list.push(q);
  }
  return list;
}

// Cache search results in memory during a single run so repeated queries cost 0 extra API calls
const searchCache = new Map();

async function searchWikimediaPhotos(query) {
  if (searchCache.has(query)) return searchCache.get(query);

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: '18',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '960',
    format: 'json',
  });

  try {
    const res = await fetch(`${WIKIMEDIA_API}?${params.toString()}`, {
      signal: AbortSignal.timeout(15000),
      headers: { 'User-Agent': BOT_USER_AGENT, Accept: 'application/json' },
    });
    if (!res.ok) {
      searchCache.set(query, []);
      return [];
    }
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const candidates = [];

    for (const page of pages) {
      const ii = page?.imageinfo?.[0];
      if (!ii) continue;
      if (ii.mime !== 'image/jpeg') continue;
      const w = Number(ii.width || 0);
      const h = Number(ii.height || 0);
      if (w < 800 || h < 450) continue;
      const ratio = w / h;
      if (ratio < 1.15 || ratio > 2.35) continue;

      const meta = ii.extmetadata || {};
      const license = normalizeLicense(meta.LicenseShortName?.value, meta.UsageTerms?.value);
      if (!license) continue;

      const title = String(page.title || '');
      const rawDesc = stripHtml(meta.ImageDescription?.value || '');
      const categories = stripHtml(meta.Categories?.value || '');
      const checkHay = `${title} ${rawDesc} ${categories}`;
      if (NON_PHOTO_RE.test(checkHay)) continue;

      // Prefer modern photographs with decent resolution and clear descriptions
      const thumbUrl = ii.thumburl || ii.url;
      if (!thumbUrl) continue;

      // Prefer upload.wikimedia.org canonical path if thumb.wikimedia.org returned
      const downloadUrl = thumbUrl.replace(/^https:\/\/thumb\.wikimedia\.org\//i, 'https://upload.wikimedia.org/');
      const pageUrl =
        ii.descriptionurl ||
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
      const licenseUrl =
        stripHtml(meta.LicenseUrl?.value || '') ||
        (license.startsWith('Public Domain') || license.startsWith('CC0')
          ? 'https://creativecommons.org/publicdomain/mark/1.0/'
          : 'https://creativecommons.org/licenses/');

      candidates.push({
        fileTitle: title,
        downloadUrl,
        fallbackDownloadUrl: thumbUrl,
        pageUrl,
        license,
        licenseUrl,
        artist: cleanArtist(meta.Artist?.value, meta.Credit?.value),
        description: cleanDescription(rawDesc, title),
        width: w,
        height: h,
      });
    }

    searchCache.set(query, candidates);
    await sleep(140);
    return candidates;
  } catch (err) {
    console.warn(`  [photos] Wikimedia search failed for "${query}": ${err.message}`);
    searchCache.set(query, []);
    return [];
  }
}

async function downloadPhotoLocally(candidate, photosDir) {
  const hash = crypto.createHash('sha1').update(candidate.fileTitle).digest('hex').slice(0, 12);
  const slug = candidate.fileTitle
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const filename = `${slug || 'photo'}-${hash}.jpg`;
  const absPath = path.join(photosDir, filename);
  const relPath = `./images/photos/${filename}`;

  try {
    const stat = await fs.stat(absPath);
    if (stat.size > 5000) {
      return relPath;
    }
  } catch (_) {
    // Not downloaded yet
  }

  const urlsToTry = [candidate.downloadUrl];
  if (candidate.fallbackDownloadUrl && candidate.fallbackDownloadUrl !== candidate.downloadUrl) {
    urlsToTry.push(candidate.fallbackDownloadUrl);
  }

  for (const url of urlsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(url, {
          signal: AbortSignal.timeout(20000),
          headers: { 'User-Agent': BOT_USER_AGENT, Accept: 'image/jpeg,image/*;q=0.9' },
        });
        if (res.status === 429) {
          await sleep(1200 * attempt);
          continue;
        }
        if (!res.ok) continue;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('image/')) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 5000) continue;

        await fs.mkdir(photosDir, { recursive: true });
        await fs.writeFile(absPath, buf);
        await sleep(220);
        return relPath;
      } catch (_) {
        await sleep(500);
      }
    }
  }

  return null;
}

/**
 * Finds and downloads a unique, topic-matched, copyright-safe Wikimedia Commons
 * photograph for a given article. Mutates `usedFiles` Set to prevent duplicates.
 */
export async function fetchCopyrightSafePhoto({ text, category, rootDir, usedFiles }) {
  const photosDir = path.join(rootDir, 'images', 'photos');
  const queries = buildQueriesForArticle(text, category);

  for (const query of queries) {
    const candidates = await searchWikimediaPhotos(query);
    for (const candidate of candidates) {
      if (usedFiles.has(candidate.fileTitle)) continue;
      const localPath = await downloadPhotoLocally(candidate, photosDir);
      if (!localPath) continue;

      usedFiles.add(candidate.fileTitle);
      const imageSource = `Photo: ${candidate.artist} · ${candidate.license} (Wikimedia Commons)`;
      const imageCaption = `${candidate.description} — Photo by ${candidate.artist} (${candidate.license}, via Wikimedia Commons).`;
      return {
        image: localPath,
        fallbackImage: '',
        imageSource,
        imageLicense: candidate.license,
        imageLicenseUrl: candidate.licenseUrl,
        imagePageUrl: candidate.pageUrl,
        imageCaption,
      };
    }
  }

  return null;
}

/**
 * Removes orphaned local photos in images/photos/ that are no longer referenced
 * by articles.json or any archived file in editions/*.json.
 */
export async function pruneUnusedPhotos(rootDir) {
  const photosDir = path.join(rootDir, 'images', 'photos');
  const editionsDir = path.join(rootDir, 'editions');
  const referenced = new Set();

  const collectFromJson = async (filePath) => {
    try {
      const data = JSON.parse(await fs.readFile(filePath, 'utf8'));
      for (const a of data.articles || []) {
        if (typeof a.image === 'string' && a.image.startsWith('./images/photos/')) {
          referenced.add(path.basename(a.image));
        }
      }
    } catch (_) {
      // Ignore unreadable files
    }
  };

  await collectFromJson(path.join(rootDir, 'articles.json'));
  try {
    const files = await fs.readdir(editionsDir);
    for (const f of files) {
      if (/^\d{4}-\d{2}-\d{2}\.json$/.test(f)) {
        await collectFromJson(path.join(editionsDir, f));
      }
    }
  } catch (_) {
    // Ignore missing editions dir
  }

  let removed = 0;
  try {
    const existing = await fs.readdir(photosDir);
    for (const f of existing) {
      if (f.endsWith('.jpg') && !referenced.has(f)) {
        await fs.unlink(path.join(photosDir, f)).catch(() => {});
        removed++;
      }
    }
  } catch (_) {
    // Ignore missing photos dir
  }
  return removed;
}
