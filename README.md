# The Holy Quran with English Translation (مصحف مع الترجمة الإنجليزية)

A fast, mobile-friendly, open web reader for **The Holy Quran with English Translation** (King Fahd / Quran Complex style page images), built as a lightweight static PWA.

> Read online, browse by page, switch themes (light/sepia/dark), zoom, and continue from your last reading position.

## Live / Source

- Website: https://10.com.ly/
- Repository: https://github.com/donking12/10.com.ly

## Page numbering (important)

This edition's PDF/images include **16 front-matter pages** (cover, contents, forewords).
Therefore:

```
image number = printed page + 16
printed page = image number - 16
```

- Printed **page 1 = Al-Fatihah = image 17** (the app starts here).
- Printed **page 66 = end of Al-Baqarah = image 82**.
- Printed **page 67 = Ali 'Imran = image 83**.
- Total reader pages: **1012** (images 17–1028).

The UI, the page input, the hash (`#page=66`) and the surah/juz index all use **printed page numbers**. The 16 front-matter images are intentionally not shown in the reader.

### Shared pages (in-page anchors)

Some short surahs share one printed page (e.g. Al-Falaq + An-Nas on page 941). For these, `data/surahs.json` includes an `anchor` (0–1) that scrolls to the surah heading within the page:

```json
{"number":114,"startPage":957,"printedPage":941,"anchor":0.49}
```

Pairs with anchors: 106 Quraysh, 108 Al-Kawthar, 110 An-Nasr, 112 Al-Ikhlas, 114 An-Nas.

The surah start pages in `data/surahs.json` were extracted from the book's printed **CONTENTS** table (front matter, images 0005–0009) and cross-checked against chapter-heading pages. See `data/index-extraction-report.md`. The mapping was independently confirmed against the publisher's official PDF (Sher Ali, Khatt-e-Manzoor 2021): https://files.alislam.cloud/pdf/Holy-Quran-English.pdf

## Reader modes

- **Single page (default):** shows one mushaf page at a time — click any surah in the index and you land exactly on its start page, with no scroll drift.
- **Continuous scroll (experimental):** all pages in one column; toggled from Settings.

## Features

- 📖 **1028 page images** (high-resolution scanned mushaf pages with English translation)
- ⚡ **Fast loading** with lazy loading + smart preloading of nearby pages
- 🌙 **Themes:** Light / Sepia / Dark (comfortable night reading)
- 🔍 **Zoom controls** (mobile + desktop)
- 🧭 **Navigation:** next/previous, go-to page, page slider/grid
- 📚 **Index drawer:** Surah list (Arabic + English names) + Juz quick jumps
- 💾 **Remembers last page** (localStorage) and restores reading position
- 📱 **PWA-ready** (manifest + service worker for app-like install/offline shell)
- 🖼️ **No image re-upload required:** uses existing hosted image URLs (Blogger/Google) as the image source

## Project structure

```text
.
├── index.html
├── manifest.json
├── sw.js
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       └── app.js
└── data/
    ├── pages.json      # Image URLs for each page (1028)
    ├── surahs.json     # Surah metadata (names, ayah counts, optional startPage)
    └── juz.json        # Juz quick-jump mapping (adjustable)
```

## How it works

- `data/pages.json` contains the ordered image URLs for the mushaf pages.
- The app renders pages progressively (lazy) to keep the first load fast.
- Blogger image URLs are requested with size hints (`/s1600/` etc.) to balance quality and speed.
- A service worker caches the app shell for faster repeat visits.

## Local development

Because this is a static site, you can run it with any static server:

```bash
# Python
python3 -m http.server 8080

# then open
http://localhost:8080
```

## Deploy

### GitHub Pages
1. Push to `main`
2. In repository settings, enable **Pages** from the `main` branch (root)
3. Your site will be published on GitHub Pages

### Cloudflare Pages (recommended for production)
- Connect the GitHub repository to Cloudflare Pages
- Framework preset: **None** (static)
- Build command: *(none)*
- Output directory: `/`

## Customization

- **Surah start pages:** edit `data/surahs.json` and set `startPage` for accurate surah jumping for this exact image edition.
- **Juz mapping:** edit `data/juz.json`.
- **Image source:** replace URLs in `data/pages.json` (or point to a CDN/R2 bucket) if you migrate hosting later.

## Roadmap

- [ ] Precise surah start-page mapping for this 1028-image edition
- [ ] Full-text search (surah/ayah/translation)
- [ ] Audio recitation + translation audio
- [ ] Tafsir panel
- [ ] Bookmarks & notes
- [ ] Better offline caching strategy for visited pages
- [ ] Accessibility & performance audits (Lighthouse)

## Credits / Notes

- Quran page images are currently referenced from their existing hosted source (Blogger/Google) as provided by the site owner.
- Please ensure you have the rights/permission to use and distribute the Quran images/translation content for your deployment.

## License

No license file is included yet. Add a license (e.g., MIT for code) and clarify content/image licensing before public redistribution.
