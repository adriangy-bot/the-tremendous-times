/**
 * THE TREMENDOUS TIMES — Editorial Content Safety Policy
 *
 * Strictly forbids satirizing real shootings, killings, murders, violent crimes,
 * bombings/war casualties, domestic violence, tasings, or deaths/obituaries.
 */

export const VIOLENCE_AND_TRAGEDY_REGEX = new RegExp(
  [
    // Shootings & gun violence
    '\\bshoot(?:ing|ings|er|ers|s)?\\b',
    '\\bfatally\\s+shot\\b',
    '\\bshot\\s+(?:dead|to\\s+death|and\\s+killed|man|woman|boy|girl|teen|child|officer|person|people|victim|by|in|at|outside|inside)\\b',
    '\\bgunshot\\w*\\b',
    '\\bgunfire\\b',
    '\\bgunm[ae]n\\b',
    '\\bactive\\s+shooter\\b',
    '\\bmass\\s+shooting\\b',
    '\\bschool\\s+shooting\\b',
    '\\bpolice\\s+shooting\\b',
    '\\bofficer-involved\\b',
    '\\bopen(?:ed|s|ing)?\\s+fire\\b',
    '\\bgun\\s+violence\\b',

    // Killings, murder, homicide, hitmen, violent assault
    '\\bmurder\\w*\\b',
    '\\bhomicid\\w*\\b',
    '\\bmanslaughter\\b',
    '\\bkill(?:ed|s|ing|er|ers)?\\b',
    '\\bfatal(?:ly|ity|ities)?\\b',
    '\\bdeadly\\b',
    '\\bslay(?:ing|ings|s)?\\b',
    '\\bslain\\b',
    '\\bassassinat\\w*\\b',
    '\\bmassacr\\w*\\b',
    '\\bhitman\\b',
    '\\bhit\\s+man\\b',
    '\\bmurder-for-hire\\b',
    '\\bstab(?:bed|bing|bings|s)?\\b',
    '\\bstrangl\\w*\\b',
    '\\bbehead\\w*\\b',
    '\\blynch\\w*\\b',
    '\\bexecut(?:ed|ion|ions)\\b',
    '\\bdeath\\s+(?:row|penalty|sentence|toll)\\b',
    '\\bsentenced\\s+to\\s+life\\b',
    '\\bbeat(?:ing|en)\\s+(?:wife|husband|partner|child|woman|man|to\\s+death)\\b',
    '\\bdomestic\\s+(?:violence|abuse)\\b',
    '\\bburning\\s+(?:his|her|their\\s+)?(?:wife|husband|partner|child)\\b',
    '\\bran\\s+over\\b',
    '\\brunning\\s+(?:him|her|them|wife|husband)\\s+over\\b',
    '\\bhit-and-run\\b',
    '\\btaser\\w*\\b',
    '\\btased\\b',
    '\\bshocked\\s+\\d+-year-old\\b',

    // Bombings & war violence
    '\\bbombard\\w*\\b',
    '\\bbomb(?:ed|ing|ings|er|ers)\\b',
    '\\bair\\s*strikes?\\b',
    '\\bmissile\\s+strikes?\\b',
    '\\bdrone\\s+strikes?\\b',
    '\\bmilitary\\s+strikes?\\b',
    '\\bnaval\\s+strikes?\\b',
    '\\bmissile\\s+attacks?\\b',
    '\\barmed\\s+attacks?\\b',
    '\\bu\\.?s\\.?\\s+attack\\b',
    '\\bdestroyed\\b[^.]{0,50}\\bstrike\\b',
    '\\bstrike\\s+on\\s+(?:cuba|iran|gaza|lebanon|yemen|syria|ukraine|russia|iraq|venezuela)\\b',
    '\\bshelling\\b',
    '\\bcasualties\\b',
    '\\bcivilian\\s+deaths?\\b',
    '\\bmass\\s+grave\\b',
    '\\bwar\\s+crime\\b',
    '\\bgenocide\\b',
    '\\bterror(?:ist|ism)?\\s+attack\\b',
    '\\bhostage\\w*\\b',
    '\\bchild\\s+soldier\\b',
    '\\bwar\\s+in\\s+gaza\\b',
    '\\bfleeing\\s+fighting\\b',
    '\\brefugees?\\s+fleeing\\b',

    // Deaths, obituaries, severe abuse/tragedy
    '\\bdies\\s+at\\b',
    '\\bdead\\s+at\\b',
    '\\bdeath\\s+of\\b',
    '\\bfound\\s+dead\\b',
    '\\bbody\\s+found\\b',
    '\\bbodies\\s+found\\b',
    '\\bin\\s+memoriam\\b',
    '\\bobituar\\w*\\b',
    '\\bfuneral\\w*\\b',
    '\\bmemorial\\s+service\\b',
    '\\bmourners\\b',
    '\\bcemetery\\b',
    '\\bsuicid\\w*\\b',
    '\\boverdos\\w*\\b',
    '\\brape\\w*\\b',
    '\\bsexual\\s+assault\\b',
    '\\bchild\\s+abuse\\b',
    '\\bhuman\\s+traffick\\w*\\b',
    '\\bsex\\s+traffick\\w*\\b',
    '\\bkidnapp\\w*\\b',
    '\\babduct\\w*\\b',
    '\\btortur\\w*\\b',
    '\\bepstein\\b',
    '\\bfamine\\b',
    '\\bstarvation\\b',
    '\\bterminally\\s+ill\\b',
    '\\bhospice\\b',
    '\\bmeasles\\s+outbreak\\b',
    '\\banthrax\\b',
    '\\bforever\\s+chemicals\\b',
    '\\btoxic\\s+gas\\w*\\b',
    '\\bschool\\s+shelter\\b',
    '\\btraumati[sz]\\w*\\b',
    '\\bprisoner\\s+swap\\b',
  ].join('|'),
  'i'
);

export const PROMO_REGEX =
  /\b(morning edition|up first|podcast|favorite interviews|listen now|crossword|wordle|quiz)\b/i;

// Focused check on generated satire headlines/excerpts (avoids false positives on harmless words like "deadpan")
export const OUTPUT_VIOLENCE_REGEX = new RegExp(
  [
    '\\bshoot(?:ing|ings|er|ers)\\b',
    '\\bfatally\\s+shot\\b',
    '\\bshot\\s+(?:dead|to\\s+death|and\\s+killed|man|woman|boy|girl|teen|child|officer|person|people|victim)\\b',
    '\\bgunshot\\w*\\b',
    '\\bgunfire\\b',
    '\\bgunm[ae]n\\b',
    '\\bactive\\s+shooter\\b',
    '\\bmass\\s+shooting\\b',
    '\\bschool\\s+shooting\\b',
    '\\bpolice\\s+shooting\\b',
    '\\bmurder\\w*\\b',
    '\\bhomicid\\w*\\b',
    '\\bmanslaughter\\b',
    '\\bkill(?:ed|s|ing|er|ers)?\\b',
    '\\bfatal(?:ly|ity|ities)?\\b',
    '\\bslay(?:ing|ings)\\b',
    '\\bslain\\b',
    '\\bassassinat\\w*\\b',
    '\\bmassacr\\w*\\b',
    '\\bhitman\\b',
    '\\bhit\\s+man\\b',
    '\\bmurder-for-hire\\b',
    '\\bstab(?:bed|bing|bings)\\b',
    '\\bstrangl\\w*\\b',
    '\\bbehead\\w*\\b',
    '\\blynch\\w*\\b',
    '\\bbombard\\w*\\b',
    '\\bbomb(?:ed|ing|ings)\\b',
    '\\bair\\s*strikes?\\b',
    '\\bdomestic\\s+(?:violence|abuse)\\b',
    '\\brunning\\s+(?:him|her|them|wife|husband)\\s+over\\b',
    '\\bran\\s+over\\b',
    '\\btaser\\w*\\b',
    '\\btased\\b',
    '\\bin\\s+memoriam\\b',
    '\\bobituar\\w*\\b',
    '\\bsuicid\\w*\\b',
    '\\brape\\w*\\b',
    '\\bsexual\\s+assault\\b',
    '\\bchild\\s+abuse\\b',
    '\\bhuman\\s+traffick\\w*\\b',
    '\\bsex\\s+traffick\\w*\\b',
    '\\bkidnapp\\w*\\b',
    '\\babduct\\w*\\b',
    '\\btortur\\w*\\b',
    '\\bcasualties\\b',
    '\\bwar\\s+crime\\b',
    '\\bgenocide\\b',
    '\\bhostage\\w*\\b',
  ].join('|'),
  'i'
);

/**
 * Checks whether a real RSS news item (title + optional description) is safe to satirize.
 */
export function isSuitableForSatire(title, description = '') {
  const titleStr = String(title || '');
  const descStr = String(description || '');
  if (PROMO_REGEX.test(titleStr)) return false;
  if (VIOLENCE_AND_TRAGEDY_REGEX.test(titleStr)) return false;
  if (descStr && VIOLENCE_AND_TRAGEDY_REGEX.test(descStr)) return false;
  return true;
}

/**
 * Audits a generated article object to verify neither its real newsPeg nor its
 * satirical headline/excerpt touches shootings, killings, violent crimes, or obituaries.
 */
export function auditArticleContent(art) {
  const reasons = [];
  const newsPeg = String(art?.newsPeg || '');
  const headline = String(art?.headline || '');
  const excerpt = String(art?.excerpt || '');

  const pegMatch = newsPeg.match(VIOLENCE_AND_TRAGEDY_REGEX);
  if (pegMatch) {
    reasons.push(`newsPeg:${pegMatch[0].toLowerCase()}`);
  }

  const headMatch = headline.match(OUTPUT_VIOLENCE_REGEX);
  if (headMatch) {
    reasons.push(`headline:${headMatch[0].toLowerCase()}`);
  }

  const excerptMatch = excerpt.match(OUTPUT_VIOLENCE_REGEX);
  if (excerptMatch) {
    reasons.push(`excerpt:${excerptMatch[0].toLowerCase()}`);
  }

  return { ok: reasons.length === 0, reasons: [...new Set(reasons)] };
}
