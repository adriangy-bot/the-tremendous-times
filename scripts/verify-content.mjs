#!/usr/bin/env node
/**
 * THE TREMENDOUS TIMES — Pre-Publish Content Safety Gate
 *
 * Mandatory double-check run before any edition is committed/published.
 * Exits with code 1 (blocking publish) if ANY story satirizes shootings,
 * killings, murders, violent crimes, bombings, domestic violence, or obituaries.
 *
 * Usage:
 *   node scripts/verify-content.mjs
 *   node scripts/verify-content.mjs --file=editions/2026-12-24.json
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditArticleContent } from './content-policy.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

async function main() {
  const fileArg = process.argv.slice(2).find((a) => a.startsWith('--file='));
  const targetRel = fileArg ? fileArg.slice('--file='.length) : 'articles.json';
  const targetAbs = path.resolve(DEFAULT_ROOT, targetRel);

  const raw = await fs.readFile(targetAbs, 'utf8');
  const payload = JSON.parse(raw);
  const articles = Array.isArray(payload?.articles) ? payload.articles : [];

  if (articles.length === 0) {
    console.error(`Content Safety Verification (${targetRel}): no articles found.`);
    process.exit(1);
  }

  const failures = [];
  for (const art of articles) {
    const check = auditArticleContent(art);
    if (!check.ok) {
      failures.push({
        id: art.id,
        newsPeg: art.newsPeg || '',
        headline: art.headline || '',
        reasons: check.reasons,
      });
    }
  }

  const passed = articles.length - failures.length;
  console.log(
    `Content Safety Verification (${targetRel}): ${passed}/${articles.length} passed | ${failures.length} failed`
  );

  if (failures.length > 0) {
    console.error('\nBLOCKED PUBLISH — Remove violent/shooting/killing/obituary stories:');
    for (const f of failures) {
      console.error(`  - [${f.id}] ${f.reasons.join(', ')}`);
      console.error(`      peg:      ${f.newsPeg.slice(0, 120)}`);
      console.error(`      headline: ${f.headline.slice(0, 120)}`);
    }
    process.exit(1);
  }

  console.log('✓ All stories passed content safety double-check (no shootings, killings, or obituaries).');
}

main().catch((err) => {
  console.error('Content safety verification crashed:', err);
  process.exit(1);
});
