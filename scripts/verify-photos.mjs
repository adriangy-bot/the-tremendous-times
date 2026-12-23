#!/usr/bin/env node
/**
 * THE TREMENDOUS TIMES — Pre-Publish Photo Verification Gate
 *
 * Mandatory double-check run before any edition is committed/published.
 * Exits with code 1 (blocking publish) if ANY story fails:
 *   1. File exists locally inside ./images/photos/ and is a valid JPEG (>= 5 KB)
 *   2. Zero duplicate image paths across all stories in the edition
 *   3. Attribution metadata present (source, license, Wikimedia page URL, caption)
 *   4. Deterministic story-to-photo guard (auditArticlePhotoMatch):
 *      - No wrong celebrity Walk of Fame stars
 *      - No wrong named politicians / public figures
 *      - No unrelated foreign cities / countries
 *      - No wrong corporate brand storefronts / logos
 *      - No unrelated protest / parking lot / turkey-pardon photos
 *      - No bathymetry / elevation model maps
 *
 * Usage:
 *   node scripts/verify-photos.mjs
 *   node scripts/verify-photos.mjs --file=editions/2026-12-23.json
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditArticlePhotoMatch } from './copyright-safe-photos.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function isJpegHeader(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

export async function auditEditionPhotos(payload, rootDir = DEFAULT_ROOT) {
  const articles = Array.isArray(payload?.articles) ? payload.articles : [];
  const failures = [];
  const seenImages = new Map();

  if (articles.length === 0) {
    failures.push({ id: 'EDITION', reasons: ['no-articles-found'] });
    return { total: 0, passed: 0, uniqueImages: 0, failures };
  }

  for (const art of articles) {
    const reasons = [];
    const imgRel = String(art?.image || '').trim();

    if (!imgRel) {
      reasons.push('missing-image-path');
    } else {
      // Duplicate check
      const prevId = seenImages.get(imgRel);
      if (prevId) {
        reasons.push(`duplicate-image-with:${prevId}`);
      } else {
        seenImages.set(imgRel, art.id);
      }

      // Disk existence + valid JPEG check
      const absPath = path.resolve(rootDir, imgRel.replace(/^\.\//, ''));
      try {
        const stat = await fs.stat(absPath);
        if (stat.size < 5000) {
          reasons.push(`image-too-small:${stat.size}B`);
        } else {
          const fh = await fs.open(absPath, 'r');
          try {
            const head = Buffer.alloc(3);
            await fh.read(head, 0, 3, 0);
            if (!isJpegHeader(head)) reasons.push('invalid-jpeg-header');
          } finally {
            await fh.close();
          }
        }
      } catch (_) {
        reasons.push('image-file-missing-on-disk');
      }
    }

    // Attribution check
    if (!String(art?.imageSource || '').trim()) reasons.push('missing-imageSource');
    if (!String(art?.imageLicense || '').trim()) reasons.push('missing-imageLicense');
    if (!String(art?.imagePageUrl || '').trim()) reasons.push('missing-imagePageUrl');
    if (!String(art?.imageCaption || '').trim()) reasons.push('missing-imageCaption');

    // Story-to-photo semantic guard
    const fileTitle = art?.imagePageUrl
      ? decodeURIComponent(art.imagePageUrl.split('/wiki/')[1] || '').replace(/_/g, ' ')
      : '';
    const match = auditArticlePhotoMatch({
      newsPeg: art?.newsPeg || '',
      headline: art?.headline || '',
      photoQuery: art?.photoQuery || '',
      image: imgRel,
      imageCaption: art?.imageCaption || '',
      fileTitle,
    });
    if (!match.ok) {
      reasons.push(...match.reasons);
    }

    // Reject elevation maps / bathymetry lingering in caption
    if (/\b(bathymetry|elevation model|locator map)\b/i.test(`${fileTitle} ${art?.imageCaption || ''}`)) {
      reasons.push('non-photo-map-or-model');
    }

    if (reasons.length > 0) {
      failures.push({
        id: art.id,
        newsPeg: art.newsPeg || art.headline || '',
        image: imgRel,
        reasons: [...new Set(reasons)],
      });
    }
  }

  return {
    total: articles.length,
    passed: articles.length - failures.length,
    uniqueImages: seenImages.size,
    failures,
  };
}

async function main() {
  const fileArg = process.argv.slice(2).find((a) => a.startsWith('--file='));
  const targetRel = fileArg ? fileArg.slice('--file='.length) : 'articles.json';
  const targetAbs = path.resolve(DEFAULT_ROOT, targetRel);

  const raw = await fs.readFile(targetAbs, 'utf8');
  const payload = JSON.parse(raw);
  const result = await auditEditionPhotos(payload, DEFAULT_ROOT);

  console.log(
    `Photo Verification (${targetRel}): ${result.passed}/${result.total} passed | ${result.uniqueImages} unique local JPEGs | ${result.failures.length} failed`
  );

  if (result.failures.length > 0) {
    console.error('\nBLOCKED PUBLISH — Fix these photo-to-story mismatches first:');
    for (const f of result.failures) {
      console.error(`  - [${f.id}] ${f.reasons.join(', ')}`);
      console.error(`      story: ${String(f.newsPeg || '').slice(0, 110)}`);
      console.error(`      image: ${f.image}`);
    }
    process.exit(1);
  }

  console.log('✓ All stories passed pre-publish photo double-check.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error('Photo verification crashed:', err);
    process.exit(1);
  });
}
