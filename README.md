# The Tremendous Times

A satirical broadsheet news website featuring 7 sections, 36 stories, a breaking news ticker, interactive article reader with reactions, reader poll, satire headline generator, and an automated **Daily News Refresh** pipeline.

## Project Structure

- `index.html` — Broadsheet layout, masthead, modals, and footer
- `styles.css` — Red, white, navy, and gold newspaper stylesheet
- `articles.js` — Active 36-story satire catalog (auto-updated by the refresh script)
- `app.js` — Interactive frontend controller
- `scripts/refresh-news.mjs` — Automated Daily News Refresh script (Node.js 20+, zero dependencies)
- `scripts/verify-content.mjs` — Mandatory pre-publish content safety gate blocking shootings/killings/obituaries (`npm run verify:content`)
- `scripts/verify-photos.mjs` — Mandatory pre-publish photo-to-story double-check gate (`npm run verify:photos`)
- `PHOTO_RULES.md` — Photo matching and pre-publish verification rules
- `.github/workflows/daily-news-refresh.yml` — Scheduled GitHub Actions workflow (blocks publish if any photo check fails)

## Automated Daily News Refresh

### Run Manually

```bash
# Preview generated satire without modifying files
npm run refresh:dry

# Fetch today's top U.S. RSS headlines and update articles.js + articles.json
npm run refresh

# Test offline using built-in fallback headlines
npm run refresh:offline
```

### AI-Powered Satire Mode (Optional)

By default, `scripts/refresh-news.mjs` uses its built-in zero-dependency satire engine so it works without any API keys.

For custom AI-written satirical articles every morning, set either environment variable:

```bash
# Option A: Google Gemini (gemini-2.5-flash)
GEMINI_API_KEY=your_key_here npm run refresh

# Option B: OpenAI (gpt-4o-mini)
OPENAI_API_KEY=your_key_here npm run refresh
```

### Automatic Daily Schedule

1. **GitHub Actions (Recommended for GitHub Pages / Vercel / Netlify)**:
   - Push this folder to a GitHub repository.
   - Optionally add `GEMINI_API_KEY` or `OPENAI_API_KEY` under **Settings → Secrets and variables → Actions**.
   - `.github/workflows/daily-news-refresh.yml` automatically refreshes `articles.js` every day at **11:00 UTC (6:00 AM EST)** and commits the new edition (or click **Run workflow** manually in the Actions tab anytime).

2. **Linux / macOS Cron (Self-Hosted)**:
   ```cron
   0 6 * * * cd /path/to/the-tremendous-times && /usr/bin/node scripts/refresh-news.mjs >> refresh.log 2>&1
   ```
