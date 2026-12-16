# Menopause India website

React 19 + Vite site, **prerendered at build time** (static HTML for every page, then hydrated in the browser).

Pages: Home, About, Learn (7 articles + 3 downloadable guides), Blogs (12 posts), Podcast (15 episode pages), Contact.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173 (client-side rendering, for development)
npm run build    # client build + SSR build + prerender → dist/ (one .html per page, 404.html, sitemap.xml, robots.txt)
npm run preview  # serve the built site locally
```

`npm run build` fails on purpose if two pages share a `<title>` or meta description, or if a page has neither.

## How prerendering works

- `src/routes.jsx` holds the routes and the list of indexable URLs (`staticPaths`).
- `src/entry-server.jsx` renders one URL to HTML with React Router's static handler.
- `scripts/prerender.mjs` renders every URL into `dist/<path>.html`, moves each page's `<title>`, meta, canonical and Open Graph tags into `<head>`, and writes `404.html`, `sitemap.xml` and `robots.txt`.
- `src/main.jsx` hydrates the prerendered HTML.
- Hosting: `vercel.json` (`cleanUrls`, `trailingSlash: false`). Unknown URLs get `404.html` with a real **404** status. There is deliberately no SPA catch-all rewrite.

## Configuration

The canonical domain defaults to `https://www.themenopauseindia.com` (`src/site.config.js`). See `.env.example` for optional overrides.

**Forms** POST JSON to `/api/contact` (`api/contact.js`, logic in `api/_lib/contact-core.js`), which validates the lead, checks spam signals (hidden honeypot field, fill time, origin, per-IP rate limit) and delivers it to the existing Google Sheet and/or Resend email inbox configured by server-side environment variables (see `.env.example`). It answers `{ "success": true }` or `{ "success": false, "message" }`. The production function's original source was never in Git; `docs/contact-api-recovery.md` explains the replacement and what must be checked before it goes live. Run its tests with `npm test`.

**Analytics:** the Google tag `GTM-MRN4WNCB` (GA4 `G-LZX7JEBMTK`) in `index.html`. Event reference: `docs/analytics-validation-report.md`.

## Editing content

- **Blogs:** `src/content/blogs.js`.
- **Learn articles:** `src/content/articles.js`.
- **Guides:** `src/content/guides.js` (PDFs in `public/guides/`).
- **Podcast episodes:** `src/content/episodes.js`. Add new episodes at the top. Guests, key questions, chapters and an optional edited `transcript` go there.
- **Cross-links** between blogs, Learn, episodes and guides: `src/content/related.js`.
- **Authors, dates and clinical reviewers** (optional, shown only when filled in) on any blog or article entry:
  `author: { name, role }`, `reviewedBy: { name, credentials, date }`, `datePublished: 'YYYY-MM-DD'`, `dateModified: 'YYYY-MM-DD'`.
  Blogs also accept `basedOn: '<episode-slug>'`, which adds "Draws on our podcast conversation with …" and a link to the episode. Set it only when the article genuinely draws on that interview.
- Guides (`src/content/guides.js`) accept `credit: { episode, text }`, shown on the Learn resource cards and related cards.
- `npm run trackers` regenerates the shared trackers in `docs/trackers/` from the content.
  Follow `docs/review-and-corrections-policy.md`. Never add a reviewer who has not actually reviewed the piece.

The sitemap and prerendered pages update on the next build.
