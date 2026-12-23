/**
 * THE TREMENDOUS TIMES — Copyright-Safe Real Photography Engine (Zero-Duplicate Edition)
 *
 * Searches Wikimedia Commons for genuine, landscape JPEG camera photographs
 * released under commercial- & parody-safe open licenses ONLY:
 *   - Public Domain (PD / PD-USGov / CC0)
 *   - Creative Commons Attribution (CC BY)
 *   - Creative Commons Attribution-ShareAlike (CC BY-SA)
 *
 * Multi-layer duplicate & quality protection:
 *   1. Rejects non-commercial (NC), no-derivatives (ND), fair-use, paintings,
 *      drawings, logos, maps, scans, and "derivative work" / cropped clones.
 *   2. Query diversity: rotates queries so unused queries always run first and
 *      no single Wikimedia query is reused within the same category (max 1/cat,
 *      max 2/edition).
 *   3. Filename stem & token-overlap deduplication: blocks burst/series photos
 *      (e.g., smokestack.jpg + smokestack1.jpg, 4x Putin G20, 5x Silicon Valley,
 *      3x NYSE entrance, 2x BBC Broadcasting House).
 *   4. Photographer diversity: blocks reusing the same photographer within a
 *      category.
 *
 * Downloads 960px optimized local copies into ./images/photos/ with a polite
 * User-Agent so GitHub Pages serves every photo reliably (zero hotlink/429
 * blocks) with full photographer credit, license badge, and Wikimedia link.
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
  /\b(painting|oil on canvas|engraving|etching|lithograph|woodcut|watercolor|drawing|illustration|poster|stamp|postage|map of|locator map|bathymetry|elevation model|coat of arms|flag of|logo|wordmark|seal of|signature|document|press release|page \d+|scanned|scan of|caricature|cartoon|sketch|diagram|chart|graph|screenshot|icon|emblem|medal|coin|banknote|book cover|newspaper front page|frontpage|sheet music|portrait painting|bust of|engraved|plan of|blueprint|floorplan|architectural drawing|architectural design|design for|elevation of|daguerreotype|stereograph|glass negative|halftone|wood engraving|engraved view|postcards?|comic|svg|pdf|tiff)\b/i;

const VINTAGE_ARCHIVE_RE =
  /\b(18\d{2}|19[0-5]\d|black and white|monochrome|bain news|harris & ewing|historic american buildings survey|\bhabs\b|library of congress prints)\b/i;

const PORTRAIT_HEADSHOT_RE =
  /\b(official portrait|headshot|mugshot|portrait of|close-?up portrait|speaking at podium)\b/i;

const DERIVATIVE_RE =
  /\b(derivative work|cropped|retouched|colorized|edited version|adjusted|re-?upload|copy of)\b/i;

const UNSUITABLE_PHOTO_RE =
  /\b(gunfire|terrorist|terrorism|terror attack|shooting|shot dead|fleeing|casualties|victims?|funeral|pay tribute|memorial service|killed|dead body|corpse|shellfire|nanking|massacre|bombing|explosion|wounded|bloodshed|cemetery|grave|coffin|mourn(?:ers|ing)|hostage|riot(?:s|ing)?|protest(?:ers?|ing)?|demonstrat(?:ion|ors?|ing)|pro-palestin\w*|gaza|hamas|intifada|rally|rallies|picket(?:ing|ers?)?|boycott|activists?|marchers?|placard|sit-in|vigil|car park|parking garage|parking lot)\b/i;

// Known named individuals who frequently appear in Wikimedia landmark/event photos.
// Reject a photo showing any of these people unless their surname appears in the story's newsPeg.
const NAMED_PEOPLE_GUARD = [
  { name: 'Barack Obama', photoRe: /\b(barack\s+obama|obama)\b/i, storyRe: /\bobama\b/i },
  { name: 'Valerie Jarrett', photoRe: /\bvalerie\s+jarrett?\b/i, storyRe: /\bjarrett?\b/i },
  { name: 'John Kerry', photoRe: /\b(john|secretary)[\s_-]+kerry\b/i, storyRe: /\bkerry\b/i },
  { name: 'Antony Blinken', photoRe: /\b(antony\s+blinken|blinken)\b/i, storyRe: /\bblinken\b/i },
  { name: 'Joe Biden', photoRe: /\b(joe\s+biden|biden)\b/i, storyRe: /\bbiden\b/i },
  { name: 'Kamala Harris', photoRe: /\bkamala\s+harris\b/i, storyRe: /\bharris\b/i },
  { name: 'Hillary Clinton', photoRe: /\bhillary\s+clinton\b/i, storyRe: /\bclinton\b/i },
  { name: 'George W. Bush', photoRe: /\bgeorge\s+w\.?\s+bush\b/i, storyRe: /\bbush\b/i },
  { name: 'Mike Pence', photoRe: /\bmike\s+pence\b/i, storyRe: /\bpence\b/i },
  { name: 'Emmanuel Macron', photoRe: /\bemmanuel\s+macron\b/i, storyRe: /\bmacron\b/i },
  { name: 'Volodymyr Zelenskyy', photoRe: /\bzelenskyy?\b/i, storyRe: /\bzelenskyy?\b/i },
  { name: 'Vladimir Putin', photoRe: /\bputin\b/i, storyRe: /\bputin\b/i },
  { name: 'Xi Jinping', photoRe: /\bxi\s+jinping\b/i, storyRe: /\b(xi\s+jinping|china|chinese)\b/i },
  { name: 'Hans Zimmer', photoRe: /\bhans\s+zimmer\b/i, storyRe: /\bzimmer\b/i },
];

// Foreign cities/countries that should never appear on unrelated U.S./other-country stories
const FOREIGN_PLACE_GUARD = [
  { label: 'Portugal / Lisbon', photoRe: /\b(lisbon|lisboa|portugal|paço de arcos)\b/i, storyRe: /\b(portugal|portuguese|lisbon|lisboa)\b/i },
  { label: 'Rockhampton, Australia', photoRe: /\b(rockhampton|queensland|australia)\b/i, storyRe: /\b(australia|australian|rockhampton|sydney|melbourne)\b/i },
  { label: 'Russia / Moscow', photoRe: /\b(moscow|russian white house|kremlin|st\.?\s*petersburg|russia)\b/i, storyRe: /\b(russia|russian|moscow|kremlin|putin)\b/i },
  { label: 'Ukraine / Kyiv', photoRe: /\b(kyiv|kiev|ukraine|ternopil)\b/i, storyRe: /\b(ukraine|ukrainian|kyiv|kiev|zelensky)\b/i },
  { label: 'Ottawa, Canada', photoRe: /\b(ottawa|parliament hill|st-laurent)\b/i, storyRe: /\b(canada|canadian|ottawa)\b/i },
  { label: 'Bali / Indonesia', photoRe: /\b(bali|indonesia|jakarta)\b/i, storyRe: /\b(bali|indonesia|indonesian)\b/i },
  { label: 'Morocco / Rabat', photoRe: /\b(morocco|rabat|maghrib)\b/i, storyRe: /\b(morocco|moroccan|rabat)\b/i },
  { label: 'Bangladesh / Sylhet', photoRe: /\b(bangladesh|sylhet|dhaka|tamabil)\b/i, storyRe: /\b(bangladesh|dhaka)\b/i },
  { label: 'Copenhagen / Denmark', photoRe: /\b(copenhagen|denmark|fælledparken|uefa euro)\b/i, storyRe: /\b(denmark|danish|copenhagen|uefa)\b/i },
  { label: 'Germany / Münster / Dresden', photoRe: /\b(münster|munster|dresden|berlin|germany)\b/i, storyRe: /\b(germany|german|berlin|dresden|munich|europe|eu)\b/i },
  { label: 'Japan / Tokyo', photoRe: /\b(tokyo|osaka|kyoto|yokohama|japan|japanese|sakuragawa|shibuya)\b/i, storyRe: /\b(japan|japanese|tokyo|osaka|kyoto)\b/i },
  { label: 'Brazil / São Paulo', photoRe: /\b(brazil|brasil|são paulo|sao paulo|rio de janeiro|secretaria da justi)/i, storyRe: /\b(brazil|brazilian|são paulo|sao paulo|rio)\b/i },
  { label: 'UK / BBC / Scotland / Wales', photoRe: /\b(sumburgh|shetland|scotland|wales|bangor|uk|united kingdom|(?<!new\s)england|britain|british|bbc\s+television)\b/i, storyRe: /\b(uk|britain|british|(?<!new\s)england|london|scotland|wales|bbc|downing street|parliament|burnham)\b/i },
  { label: 'Malaysia', photoRe: /\b(malaysia|port dickson|negeri sembilan|kuala lumpur)\b/i, storyRe: /\b(malaysia|malaysian|kuala lumpur)\b/i },
  { label: 'Italy / Spain / Netherlands / Sweden / Poland', photoRe: /\b(italy|italian|rome|milan|spain|spanish|madrid|barcelona|netherlands|dutch|amsterdam|sweden|swedish|stockholm|poland|polish|warsaw)\b/i, storyRe: /\b(italy|italian|rome|spain|spanish|madrid|netherlands|dutch|amsterdam|sweden|poland|warsaw|europe|eu)\b/i },
];

// Major corporate brands that must not appear in stories about a different company
const COMPANY_BRAND_GUARD = [
  { name: 'Philips', photoRe: /\bphilips\b/i, storyRe: /\bphilips\b/i },
  { name: 'Siemens', photoRe: /\bsiemens\b/i, storyRe: /\bsiemens\b/i },
  { name: 'Samsung', photoRe: /\bsamsung\b/i, storyRe: /\bsamsung\b/i },
  { name: 'Cummins', photoRe: /\bcummins\b/i, storyRe: /\bcummins\b/i },
  { name: 'Hitachi', photoRe: /\bhitachi\b/i, storyRe: /\bhitachi\b/i },
  { name: 'Sony', photoRe: /\bsony\b/i, storyRe: /\bsony\b/i },
  { name: 'Toshiba', photoRe: /\btoshiba\b/i, storyRe: /\btoshiba\b/i },
  { name: 'Panasonic', photoRe: /\bpanasonic\b/i, storyRe: /\bpanasonic\b/i },
];

const WALK_OF_FAME_RE = /\b(walk of fame|hollywood boulevard.*star|star.*hollywood boulevard)\b/i;

/**
 * Deterministic double-check rule: verifies a candidate Wikimedia photo
 * title/caption does NOT show the wrong celebrity, politician, Walk of Fame star,
 * foreign country, rival company, car park, or unrelated protest.
 */
export function auditArticlePhotoMatch({ newsPeg = '', headline = '', photoQuery = '', image = '', imageCaption = '', fileTitle = '' }) {
  const storyHay = `${newsPeg} ${photoQuery}`.trim();
  const storyLower = storyHay.toLowerCase();
  const photoHay = `${fileTitle} ${image} ${imageCaption}`.trim();
  const reasons = [];

  if (!image) {
    reasons.push('missing-image');
    return { ok: false, reasons };
  }

  // 1. Walk of Fame stars almost always show the WRONG celebrity unless the name matches
  if (WALK_OF_FAME_RE.test(photoHay)) {
    const starOwnerMatch = photoHay.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})(?:'s)?\s+(?:motion pictures\s+)?star\b/) ||
      photoHay.match(/hollywood[\s_-]+boulevard[,\s_-]+([A-Za-z]+[\s_-]+[A-Za-z]+)/i);
    if (!starOwnerMatch) {
      reasons.push('unverified-walk-of-fame-star');
    } else {
      const ownerTokens = starOwnerMatch[1].toLowerCase().split(/[\s_-]+/).filter((t) => t.length >= 4);
      const matchesStory = ownerTokens.length > 0 && ownerTokens.every((t) => storyLower.includes(t));
      if (!matchesStory) reasons.push(`wrong-walk-of-fame-star:${starOwnerMatch[1]}`);
    }
  }

  // 2. Named politicians / celebrities guard
  for (const person of NAMED_PEOPLE_GUARD) {
    if (person.photoRe.test(photoHay) && !person.storyRe.test(storyHay)) {
      reasons.push(`wrong-person:${person.name}`);
    }
  }

  // 3. Unrelated foreign place guard
  for (const place of FOREIGN_PLACE_GUARD) {
    if (place.photoRe.test(photoHay) && !place.storyRe.test(storyHay)) {
      reasons.push(`wrong-place:${place.label}`);
    }
  }

  // 4. Rival corporate brand guard
  for (const brand of COMPANY_BRAND_GUARD) {
    if (brand.photoRe.test(photoHay) && !brand.storyRe.test(storyHay)) {
      reasons.push(`wrong-company:${brand.name}`);
    }
  }

  // 5. Unrelated protest / car park guard
  if (/\b(protest|demonstrat|pro-palestin|gaza|hamas|rally|picket)\b/i.test(photoHay) &&
      !/\b(protest|demonstrat|palestin|gaza|hamas|rally|picket)\b/i.test(storyHay)) {
    reasons.push('unrelated-protest-photo');
  }
  if (/\b(car park|parking garage|parking lot)\b/i.test(photoHay) &&
      !/\b(park(?:ing)?|garage|traffic)\b/i.test(storyHay)) {
    reasons.push('unrelated-parking-photo');
  }
  if (/\b(turkeys?|thanksgiving)\b/i.test(photoHay) &&
      !/\b(turkeys?|thanksgiving|pardon)\b/i.test(storyHay)) {
    reasons.push('unrelated-turkey-photo');
  }

  // 6. Specific historical Texas post office shouldn't masquerade as Washington DC Red Cross HQ
  if (/victoria-tex/i.test(photoHay) && !/\bvictoria\b/i.test(storyHay)) {
    reasons.push('wrong-place:Victoria, Texas');
  }

  return { ok: reasons.length === 0, reasons };
}

const STOP_TOKENS = new Set([
  'file', 'jpg', 'jpeg', 'png', 'the', 'and', 'for', 'with', 'from', 'into', 'over',
  'under', 'near', 'view', 'photo', 'image', 'picture', 'building', 'city', 'street',
  'usa', 'united', 'states', 'new', 'york', 'washington', 'london', 'california',
  'national', 'center', 'centre', 'house', 'hall', 'office', 'room', 'day', 'night',
  'skyline', 'harbor', 'bridge', 'tower', 'park', 'road', 'highway', 'sunset', 'morning',
  'aerial', 'panorama', 'west', 'east', 'north', 'south', 'downtown', 'district',
  'international', 'american', 'federal', 'state',
  'in', 'on', 'at', 'of', 'to', 'by', 'as', 'an', 'or', 'de', 'la', 'el', 'al'
]);

// Rich, visually distinct topic matchers (split weather/snow from power plants!)
const TOPIC_QUERIES = [
  { re: /\blincoln memorial\b/i, queries: ['Lincoln Memorial', 'National Mall Washington', 'Reflecting Pool Washington'] },
  { re: /\b(united nations|un ambassador|security council)\b/i, queries: ['United Nations Headquarters New York', 'United Nations General Assembly', 'UN Security Council'] },
  { re: /\b(sudan|sudanese|immigration|asylum|deport|border|refugee)\b/i, queries: ['US Customs', 'Statue of Liberty', 'Ellis Island', 'US passport'] },
  { re: /\b(medicaid|medicare|healthcare|hospital|clinic|medical|doctor|maternity|pharmacy|drug|patient)\b/i, queries: ['hospital building', 'medical clinic', 'ambulance emergency', 'pharmacy interior'] },
  { re: /\b(farm bill|agriculture|farmer|crop|corn|soybean|livestock|pesticide|insecticide|bayer)\b/i, queries: ['corn field farm', 'tractor agriculture', 'wheat harvest combine', 'red barn farm'] },
  { re: /\b(alaska|anchorage|juneau)\b/i, queries: ['Anchorage Alaska', 'Alaska State Capitol', 'Denali Alaska mountains'] },
  { re: /\b(nvidia|semiconductor|microchip|gpu|computing chips?|chip exports?|tsmc|intel|ai chips?)\b/i, queries: ['semiconductor wafer', 'Nvidia GPU', 'integrated circuit microchip', 'computer processor cpu', 'electronic circuit board', 'printed circuit board'] },
  { re: /\b(datacenter|data center|server farm)\b/i, queries: ['server rack', 'supercomputer', 'power plant', 'electrical substation'] },
  { re: /\b(lake tahoe|forest service|national forest|wildfire|timber|national park|wildlife)\b/i, queries: ['Lake Tahoe', 'United States Forest Service', 'Redwood National Park', 'pine forest mountains'] },
  { re: /\b(wolf|wolves|osprey|bird|eagle|biology|mosquito|dna|genetics|species|conservation|chesapeake)\b/i, queries: ['osprey bird nest', 'bald eagle wildlife', 'gray wolf wildlife', 'biology laboratory microscope', 'Chesapeake Bay'] },
  { re: /\b(shipwreck|ocean|coastline|king tides?|coastal flooding)\b/i, queries: ['San Francisco Waterfront', 'Pacific Ocean waves', 'ocean coast cliffs', 'coastal marsh landscape'] },
  { re: /\b(tennis|college sports|ncaa|stadium|football|nfl|browns|giants|coach|quarterback|nba|mlb|nhl|soccer|golf|basketball|baseball|olympic|athlete)\b/i, queries: ['tennis court stadium', 'US Open tennis', 'college football stadium', 'NFL football stadium', 'basketball arena', 'baseball stadium'] },
  { re: /\b(microsoft|cyber|cybersecurity|hack\w*|breach|ransomware|meta|amazon|elon|musk|tesla|starship)\b/i, queries: ['cybersecurity code screen', 'server rack datacenter', 'SpaceX Starship launch', 'modern tech campus', 'laptop terminal code'] },
  { re: /\b(call cent|customer service|chatbot|openai|anthropic|claude|chatgpt|ai mode|ai search|artificial intelligence|\bai\b)\b/i, queries: ['computer office desk', 'server rack', 'robotics laboratory', 'laptop coffee desk', 'fiber optic cables', 'Silicon Valley'] },
  { re: /\b(google|alphabet)\b/i, queries: ['Googleplex', 'university campus USA', 'classroom desks', 'laptop computer screen'] },
  { re: /\b(apple|genius bar|iphone|macbook)\b/i, queries: ['Apple Park', 'Apple Store', 'MacBook laptop', 'electronics repair desk'] },
  { re: /\b(tiktok|european union|brussels|\beu\b|regulator)\b/i, queries: ['European Commission Brussels', 'European Parliament Brussels', 'smartphone hand', 'Brussels Grand Place'] },
  { re: /\b(philippine|manila|duterte)\b/i, queries: ['Philippine Senate', 'Manila skyline', 'Rizal Park Manila'] },
  { re: /\b(house of lords|uk parliament|westminster|britain|british|burnham)\b/i, queries: ['Palace of Westminster', 'Big Ben London', 'Downing Street London', 'House of Lords'] },
  { re: /\b(\bbbc\b|licence fee|license fee|broadcasting house)\b/i, queries: ['BBC Broadcasting House', 'radio studio microphone', 'television broadcast studio', 'London skyline Thames'] },
  { re: /\b(fox news|smartmatic|cable news|anchor|television|studio|streaming|paramount|maddow)\b/i, queries: ['television news studio', 'TV camera studio', 'Times Square Manhattan', 'broadcast control room'] },
  { re: /\b(newspaper|journalist|press freedom|editorial|newsroom|substack|unbought and unbossed)\b/i, queries: ['newspaper printing press', 'newsstand newspapers', 'press conference microphones', 'typewriter vintage'] },
  { re: /\b(cuba|havana)\b/i, queries: ['Capitolio Havana', 'Havana classic cars', 'Malecon Havana'] },
  { re: /\b(macron|france|paris|elysee)\b/i, queries: ['Elysee Palace Paris', 'Eiffel Tower Paris', 'Arc de Triomphe Paris', 'Emmanuel Macron'] },
  { re: /\b(ukraine|zelenskyy|kyiv|missile)\b/i, queries: ['Kyiv Maidan', 'Volodymyr Zelenskyy', 'NATO headquarters Brussels', 'Saint Sophia Kyiv'] },
  { re: /\b(russia|lavrov|kremlin|moscow)\b/i, queries: ['Moscow Kremlin', 'Red Square Moscow', 'Saint Basil Cathedral'] },
  { re: /\b(china|xi jinping|beijing|taiwan)\b/i, queries: ['Great Hall of the People', 'Beijing skyline', 'Shanghai Pudong', 'Forbidden City Beijing'] },
  { re: /\b(g20|summit|nato|diplomat|foreign minister|rubio|state department|iran|hormuz|mexico)\b/i, queries: ['US Department of State', 'international flags Geneva', 'diplomatic summit table', 'Palais des Nations Geneva', 'G20 summit'] },
  { re: /\b(veteran|pentagon|military|army|navy|air force|marines|defense)\b/i, queries: ['Pentagon Arlington', 'Arlington National Cemetery', 'US Navy ship', 'US Air Force aircraft'] },
  { re: /\b(feeding america|food bank|philanthrop|donat|charity|mackenzie scott)\b/i, queries: ['food bank', 'farmers market produce', 'supermarket grocery aisle'] },
  { re: /\b(school|classroom|student|teacher|university|campus|education)\b/i, queries: ['classroom desks', 'university campus USA', 'school bus yellow', 'library bookshelves'] },
  { re: /\b(snow|blizzard|winter|frost|cold|boston|rockies|freeze|ice storm|holiday travel)\b/i, queries: ['Boston winter snow', 'winter snow city street', 'snowy mountains Rockies', 'blizzard snowstorm', 'Seattle skyline rain', 'airport terminal winter'] },
  { re: /\b(rain|storm|hurricane|flood|wind|forecast|weather|heat|drought|el nino)\b/i, queries: ['thunderstorm lightning clouds', 'storm clouds sky', 'rainy city street', 'weather radar dome', 'coastline ocean waves'] },
  { re: /\b(emissions|gas-powered|power plant|coal|carbon|fossil|climate|energy|geothermal|solar|wind farm)\b/i, queries: ['power plant smokestacks', 'wind turbines landscape', 'solar panels array', 'natural gas refinery'] },
  { re: /\b(wholesale|energy prices|oil|gas prices|fuel|gasoline)\b/i, queries: ['gas station prices', 'oil refinery', 'cargo container ship', 'supermarket grocery'] },
  { re: /\b(wall street|stock|dow|nasdaq|s&p|trader|market|investor|bank|inflation|jobs|labor)\b/i, queries: ['New York Stock Exchange', 'Wall Street bull', 'Federal Reserve Washington', 'Manhattan Financial District', 'US dollar bills', 'construction crane skyline'] },
  { re: /\b(federal reserve|interest rate|treasury|powell|mortgage|recession)\b/i, queries: ['Federal Reserve Washington', 'US Treasury Building', 'US dollar bills', 'suburban neighborhood houses'] },
  { re: /\b(indict|trial|judge|court|supreme court|attorney general|lawsuit|legal|doj|fbi|prosecut|pardon)\b/i, queries: ['Supreme Court Washington', 'Department of Justice Washington', 'courthouse courtroom', 'federal courthouse New York', 'gavel law books'] },
  { re: /\b(gop|republican|democrat|campaign|voter|poll|rally|caucus|election|vance)\b/i, queries: ['United States Capitol', 'voting booth ballot', 'campaign rally flags', 'Capitol Hill Washington'] },
  { re: /\b(senate|hearing|testif|congress|house|lawmaker|capitol|oversight|lutnick|commerce)\b/i, queries: ['United States Capitol', 'Capitol Hill Washington', 'US Senate chamber', 'Herbert C Hoover Building', 'Washington DC aerial'] },
  { re: /\b(white house|trump|oval office|executive order|press briefing|administration|mar-a-lago)\b/i, queries: ['White House Washington', 'White House press', 'Washington Monument', 'Air Force One', 'Palm Beach Florida'] },
  { re: /\b(space|nasa|rocket|spacex|satellite|aviation|airline|airport|flight)\b/i, queries: ['NASA rocket launch', 'commercial airplane airport', 'Kennedy Space Center', 'SpaceX rocket pad'] },
  { re: /\b(trade|tariff|port|cargo|shipping|truck|freight|supply chain)\b/i, queries: ['container ship cargo', 'Port of Los Angeles', 'freight truck highway', 'freight train cargo'] },
  { re: /\b(genius|war hawk|dove|essay|culture|philosophy|psycholog|opinion|column|book)\b/i, queries: ['Library of Congress', 'Washington Monument', 'New York Public Library', 'podium microphones', 'coffee shop reading'] },
];

const CATEGORY_FALLBACK_QUERIES = {
  'tremendous-news': [
    'United States Capitol',
    'White House Washington',
    'Supreme Court Washington',
    'Washington Monument',
    'National Archives Washington',
    'Pentagon Arlington',
    'Lincoln Memorial',
    'Jefferson Memorial',
    'Capitol Hill Washington',
  ],
  'perfect-opinions': [
    'Library of Congress',
    'New York Public Library',
    'Washington Monument',
    'university lecture hall',
    'Brooklyn Bridge New York',
    'coffee shop reading',
  ],
  economy: [
    'New York Stock Exchange',
    'Federal Reserve Washington',
    'container ship cargo',
    'Manhattan Financial District',
    'US Treasury Building',
    'Port of Los Angeles',
  ],
  'world-news': [
    'United Nations Headquarters New York',
    'European Parliament Brussels',
    'Palace of Westminster',
    'Eiffel Tower Paris',
    'Palais des Nations Geneva',
    'US Department of State',
    'NATO headquarters Brussels',
    'Tokyo skyline',
    'Vienna City Hall',
    'Brandenburg Gate Berlin',
    'Sydney Opera House',
    'Colosseum Rome',
  ],
  'fake-news-corner': [
    'newspaper printing press',
    'television broadcast studio',
    'radio studio microphone',
    'press conference microphones',
    'Times Square Manhattan',
    'newsstand newspapers',
    'broadcasting microphone',
    'journalist camera',
    'magazine newsstand',
  ],
  'covfefe-watch': [
    'server rack',
    'computer motherboard',
    'Silicon Valley',
    'fiber optic cables',
    'laptop coffee desk',
    'circuit board closeup',
    'keyboard monitor desk',
    'satellite dish antenna',
  ],
  weather: [
    'winter snow city street',
    'thunderstorm lightning clouds',
    'snowy mountains Rockies',
    'wind turbines landscape',
    'solar panels array',
    'rainy city street',
    'rainbow storm sky',
    'autumn forest landscape',
    'coastal lighthouse waves',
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

/**
 * Normalizes a Wikimedia filename into:
 *   - canonicalStem: strips digits/extensions so "smokestack.jpg" & "smokestack1.jpg" collide
 *   - tokens: significant words for series/burst collision detection
 */
function analyzeFileIdentity(fileTitle) {
  const base = String(fileTitle || '')
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const canonicalStem = base
    .replace(/[^a-z]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = canonicalStem
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_TOKENS.has(w));

  return { canonicalStem, tokens };
}

function isSeriesDuplicate(candidate, state, category, relaxed = false) {
  if (state.files.has(candidate.fileTitle)) return true;

  const { canonicalStem, tokens } = analyzeFileIdentity(candidate.fileTitle);
  if (canonicalStem && state.stems.has(canonicalStem)) return true;

  if (relaxed) return false;

  // Check if candidate shares >= 2 significant words with any used file
  for (const prevTokens of state.tokenSets) {
    if (tokens.length >= 2 && prevTokens.size >= 2) {
      let overlap = 0;
      for (const t of tokens) {
        if (prevTokens.has(t)) overlap++;
      }
      if (overlap >= 2) return true;
    }
  }

  // Prevent reusing the exact same photographer inside the same category
  const catArtists = state.artistsByCategory.get(category);
  const artistKey = candidate.artist.toLowerCase();
  if (catArtists && artistKey !== 'wikimedia commons contributor' && catArtists.has(artistKey)) {
    return true;
  }

  return false;
}

function markPhotoUsed(candidate, query, state, category) {
  state.files.add(candidate.fileTitle);
  const { canonicalStem, tokens } = analyzeFileIdentity(candidate.fileTitle);
  if (canonicalStem) state.stems.add(canonicalStem);
  if (tokens.length > 0) state.tokenSets.push(new Set(tokens));

  state.queryCounts.set(query, (state.queryCounts.get(query) || 0) + 1);
  if (!state.queriesByCategory.has(category)) {
    state.queriesByCategory.set(category, new Set());
  }
  state.queriesByCategory.get(category).add(query);

  if (!state.artistsByCategory.has(category)) {
    state.artistsByCategory.set(category, new Set());
  }
  state.artistsByCategory.get(category).add(candidate.artist.toLowerCase());
}

/**
 * Creates a fresh deduplication state object for one newspaper edition.
 */
export function createPhotoDedupState() {
  return {
    files: new Set(),
    stems: new Set(),
    tokenSets: [],
    queryCounts: new Map(),
    queriesByCategory: new Map(),
    artistsByCategory: new Map(),
  };
}

const UNIVERSAL_BACKUPS = [
  'Washington DC skyline',
  'Capitol Reflecting Pool',
  'Chicago skyline river',
  'Golden Gate Bridge San Francisco',
  'Statue of Liberty',
  'Grand Central Terminal New York',
  'Philadelphia Independence Hall',
  'Smithsonian Castle Washington',
  'Boston Harbor skyline',
  'Seattle skyline',
];

function cleanAiPhotoQuery(raw) {
  const cleaned = String(raw || '')
    .replace(/["'“”‘’`]+/g, ' ')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 4) return '';
  const words = cleaned.split(' ').slice(0, 5);
  return words.join(' ').slice(0, 55).trim();
}

const AI_QUERY_FLUFF_RE = /\b(exterior|interior|modern|cleanroom|closeup|close-up|sunset|view|photo|architecture|glass)\b/gi;

function buildQueriesForArticle(text, category, aiPhotoQueryOrList = '') {
  const hay = String(text || '').replace(/^[^:]{3,45}\([^)]+\):\s*/i, '');
  const aiQueries = [];
  const topicQueries = [];
  const categoryQueries = [];
  const backupQueries = [];
  const seen = new Set();

  const rawAiList = Array.isArray(aiPhotoQueryOrList) ? aiPhotoQueryOrList : [aiPhotoQueryOrList];
  for (const rawAi of rawAiList) {
    const cleanedAi = cleanAiPhotoQuery(rawAi);
    if (!cleanedAi) continue;
    // Prefer fluff-free version first (Wikimedia rarely puts "exterior"/"cleanroom" in filenames)
    const stripped = cleanedAi.replace(AI_QUERY_FLUFF_RE, ' ').replace(/\s+/g, ' ').trim();
    if (stripped && stripped.length >= 4 && !seen.has(stripped)) {
      seen.add(stripped);
      aiQueries.push(stripped);
    }
    if (!seen.has(cleanedAi)) {
      seen.add(cleanedAi);
      aiQueries.push(cleanedAi);
    }
    const baseForTrim = stripped.length >= 4 ? stripped : cleanedAi;
    const aiWords = baseForTrim.split(' ');
    if (aiWords.length >= 4) {
      const shorter = aiWords.slice(0, 3).join(' ');
      if (shorter.length >= 4 && !seen.has(shorter)) {
        seen.add(shorter);
        aiQueries.push(shorter);
      }
    }
  }

  for (const rule of TOPIC_QUERIES) {
    if (rule.re.test(hay)) {
      for (const q of rule.queries) {
        if (!seen.has(q)) {
          seen.add(q);
          topicQueries.push(q);
        }
      }
    }
  }
  const catFallbacks = CATEGORY_FALLBACK_QUERIES[category] || CATEGORY_FALLBACK_QUERIES['tremendous-news'];
  for (const q of catFallbacks) {
    if (!seen.has(q)) {
      seen.add(q);
      categoryQueries.push(q);
    }
  }
  for (const backup of UNIVERSAL_BACKUPS) {
    if (!seen.has(backup)) {
      seen.add(backup);
      backupQueries.push(backup);
    }
  }
  return { aiQueries, topicQueries, categoryQueries, backupQueries };
}

// Cache successful search results in memory during a single run (never cache transient errors!)
const searchCache = new Map();

async function searchWikimediaPhotos(query) {
  if (searchCache.has(query)) return searchCache.get(query);

  const queryTokens = String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_TOKENS.has(w));

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: '40',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '800',
    maxlag: '5',
    format: 'json',
  });

  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${WIKIMEDIA_API}?${params.toString()}`, {
        signal: AbortSignal.timeout(15000),
        headers: { 'User-Agent': BOT_USER_AGENT, Accept: 'application/json' },
      });
      if (res.status === 429 || res.status >= 500) {
        const waitMs = 2500 * attempt;
        console.warn(`  [photos] Wikimedia HTTP ${res.status} for "${query}" (attempt ${attempt}/${maxAttempts}); waiting ${waitMs}ms...`);
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) {
        console.warn(`  [photos] Wikimedia HTTP ${res.status} for "${query}"`);
        return [];
      }
      const data = await res.json();
      if (data?.error) {
        const code = String(data.error.code || 'api-error');
        const transient = /too-busy|ratelimit|maxlag|timeout|readonly|internal_api_error/i.test(code);
        if (transient && attempt < maxAttempts) {
          const waitMs = 2500 * attempt;
          console.warn(`  [photos] Wikimedia API error "${code}" for "${query}" (attempt ${attempt}/${maxAttempts}); waiting ${waitMs}ms...`);
          await sleep(waitMs);
          continue;
        }
        console.warn(`  [photos] Wikimedia API error "${code}" for "${query}" — not caching`);
        return [];
      }
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => Number(a?.index ?? 9999) - Number(b?.index ?? 9999)
      );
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
        const rawArtist = stripHtml(meta.Artist?.value || '');
        const checkHay = `${title} ${rawDesc} ${categories}`;
        if (NON_PHOTO_RE.test(checkHay)) continue;
        if (DERIVATIVE_RE.test(`${title} ${rawDesc} ${rawArtist}`)) continue;
        if (UNSUITABLE_PHOTO_RE.test(checkHay)) continue;

        // Verify candidate actually relates to the query's main subject tokens
        const hayLower = checkHay.toLowerCase();
        let tokenMatches = 0;
        for (const tok of queryTokens) {
          if (hayLower.includes(tok)) tokenMatches++;
        }
        if (queryTokens.length >= 2 && tokenMatches === 0) continue;

        const thumbUrl = ii.thumburl || ii.url;
        if (!thumbUrl) continue;

        const rankIndex = Number(page?.index || 40);
        let qualityScore = Math.max(0, 45 - (rankIndex - 1) * 1.2) + tokenMatches * 14;
        if (ratio >= 1.35 && ratio <= 1.85) {
          qualityScore += 22;
        } else if ((ratio >= 1.2 && ratio < 1.35) || (ratio > 1.85 && ratio <= 2.1)) {
          qualityScore += 8;
        } else {
          qualityScore -= 10;
        }
        if (w >= 1600 && h >= 900) {
          qualityScore += 10;
        } else if (w >= 1200) {
          qualityScore += 5;
        }
        if (/\b20(1\d|2\d)\b/.test(`${title} ${categories}`)) {
          qualityScore += 10;
        }
        if (VINTAGE_ARCHIVE_RE.test(`${title} ${categories}`)) {
          qualityScore -= 38;
        }
        if (PORTRAIT_HEADSHOT_RE.test(checkHay)) {
          qualityScore -= 18;
        }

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
          qualityScore: Number(qualityScore.toFixed(2)),
        });
      }

      candidates.sort((a, b) => b.qualityScore - a.qualityScore);
      searchCache.set(query, candidates);
      await sleep(550);
      return candidates;
    } catch (err) {
      if (attempt < maxAttempts) {
        await sleep(2000 * attempt);
        continue;
      }
      console.warn(`  [photos] Wikimedia search failed for "${query}": ${err.message}`);
      return [];
    }
  }
  return [];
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

export { buildQueriesForArticle, isSeriesDuplicate, analyzeFileIdentity, searchWikimediaPhotos };

/**
 * Finds and downloads a unique, visually distinct, topic-matched, copyright-safe
 * Wikimedia Commons photograph for a given article.
 *
 * Strictly processes tiers in order so AI-chosen and topic-matched photos always
 * win over generic fallbacks:
 *   1. aiQueries (strict: max 1/cat, max 2/edition)
 *   2. topicQueries (strict: max 1/cat, max 2/edition)
 *   3. categoryQueries (strict: max 1/cat, max 2/edition)
 *   4. aiQueries + topicQueries (reuse allowed, strict dedup)
 *   5. categoryQueries (reuse allowed, strict dedup)
 *   6. backupQueries (strictly capped at max 2 uses per backup query per edition)
 *   7. relaxed safety net (exact file & stem dedup only, backup max 3/edition)
 */
export async function fetchCopyrightSafePhoto({ text, category, aiPhotoQuery = '', aiPhotoQueries = [], rootDir, usedFiles, dedupState, excludeFiles }) {
  const state = dedupState || (usedFiles && usedFiles.files ? usedFiles : createPhotoDedupState());
  if (usedFiles instanceof Set) {
    for (const f of usedFiles) state.files.add(f);
  }
  const excluded = excludeFiles instanceof Set ? excludeFiles : new Set();

  const photosDir = path.join(rootDir, 'images', 'photos');
  const combinedAiQueries = [...(Array.isArray(aiPhotoQueries) ? aiPhotoQueries : []), aiPhotoQuery].filter(Boolean);
  const { aiQueries, topicQueries, categoryQueries, backupQueries } = buildQueriesForArticle(text, category, combinedAiQueries);
  const catUsedQueries = state.queriesByCategory.get(category) || new Set();

  const sortByFreshness = (arr) =>
    [...arr].sort((a, b) => {
      const aCat = catUsedQueries.has(a) ? 1 : 0;
      const bCat = catUsedQueries.has(b) ? 1 : 0;
      if (aCat !== bCat) return aCat - bCat;
      return (state.queryCounts.get(a) || 0) - (state.queryCounts.get(b) || 0);
    });

  const passes = [
    { queries: sortByFreshness(aiQueries), maxPerCat: 1, maxPerEdition: 2, relaxed: false },
    { queries: sortByFreshness(topicQueries), maxPerCat: 1, maxPerEdition: 2, relaxed: false },
    { queries: [...sortByFreshness(aiQueries), ...sortByFreshness(topicQueries)], maxPerCat: Infinity, maxPerEdition: Infinity, relaxed: false },
    { queries: sortByFreshness(categoryQueries), maxPerCat: 1, maxPerEdition: 2, relaxed: false },
    { queries: sortByFreshness(categoryQueries), maxPerCat: Infinity, maxPerEdition: Infinity, relaxed: false },
    { queries: sortByFreshness(backupQueries), maxPerCat: 1, maxPerEdition: 2, relaxed: false },
    {
      queries: [
        ...sortByFreshness(aiQueries),
        ...sortByFreshness(topicQueries),
        ...sortByFreshness(categoryQueries),
        ...sortByFreshness(backupQueries),
      ],
      maxPerCat: Infinity,
      maxPerEdition: Infinity,
      backupCap: 3,
      relaxed: true,
    },
  ];
  const backupSet = new Set(backupQueries);

  for (const pass of passes) {
    for (const query of pass.queries) {
      if (pass.maxPerCat <= 1 && catUsedQueries.has(query)) continue;
      const limit = pass.backupCap && backupSet.has(query) ? pass.backupCap : pass.maxPerEdition;
      if ((state.queryCounts.get(query) || 0) >= limit) continue;

      const candidates = await searchWikimediaPhotos(query);
      for (const candidate of candidates) {
        if (excluded.has(candidate.fileTitle)) continue;
        if (isSeriesDuplicate(candidate, state, category, pass.relaxed)) continue;
        const audit = auditArticlePhotoMatch({
          newsPeg: text,
          photoQuery: query,
          image: candidate.fileTitle,
          imageCaption: candidate.description,
          fileTitle: candidate.fileTitle,
        });
        if (!audit.ok) continue;
        const localPath = await downloadPhotoLocally(candidate, photosDir);
        if (!localPath) continue;
        if (excluded.has(path.basename(localPath))) continue;

        markPhotoUsed(candidate, query, state, category);
        if (usedFiles instanceof Set) usedFiles.add(candidate.fileTitle);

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
