# Photo-to-Story Matching & Pre-Publish Double-Check Rule

Every edition of **The Tremendous Times** must pass strict photo accuracy checks **before** it is committed or published to GitHub Pages.

## Mandatory Rules

1. **Match the REAL Story (`newsPeg`), Never the Satire Joke**
   - Photo queries and topic matchers always evaluate the real news headline (`newsPeg`), never fictional joke words from the satirical headline (e.g., an *"Atlantic Ocean"* joke in a refugee story must never trigger a wildlife photo).
   - For profile/retrospective stories specifically **about a named celebrity, actor, filmmaker, athlete, or artist**, search their **exact full name** (e.g., `Clint Eastwood` — never `Hollywood Boulevard Walk of Fame`, which returns the wrong celebrity's star).

2. **Real, Modern, Landscape, Copyright-Safe Photos Only**
   - Sources are strictly **Wikimedia Commons** open licenses (`Public Domain`, `CC0`, `CC BY`, `CC BY-SA`) with full local JPEG copies under `images/photos/` and clickable attribution on every story.
   - Block paintings, drawings, architectural designs, elevation/bathymetry maps, locator maps, logos, vintage B&W scans (when modern photos exist), car parks/parking lots, and unrelated protests/rallies.

3. **No Wrong People, Countries, or Brands**
   - Reject photos showing a different famous politician/celebrity than named in the story (e.g., no Obama/Kerry/Zimmer on unrelated stories).
   - Reject photos from unrelated foreign countries or cities (e.g., no Tokyo/Hitachi storefront for a Silicon Valley story, no Lisbon for U.S. retail, no Moscow White House for Washington, D.C., no Scotland airport for a U.S. storm).
   - Reject photos featuring an unrelated corporate brand (e.g., no Philips HQ for Nvidia).

4. **Mandatory Double-Check Before Publish**
   - **During refresh ([scripts/refresh-news.mjs](scripts/refresh-news.mjs)):** Every article is checked deterministically via `auditArticlePhotoMatch()`, then **AI-reviewed** against its photo caption by Gemini Flash (`Pass B`). Any flagged photo is automatically replaced using a sharper query (excluding the rejected file), and **every replacement photo is re-checked a second time** before saving.
   - **Pre-publish gate ([scripts/verify-photos.mjs](scripts/verify-photos.mjs)):** Runs automatically as a **blocking step** in `.github/workflows/daily-news-refresh.yml` before `git commit` / `git push`, and can be run locally anytime with:
     ```bash
     npm run verify:photos
     ```
   - If **even one** story fails (missing file, invalid JPEG, duplicate photo, missing credit, or mismatch rule), publishing is **blocked** (`exit 1`) until fixed.
