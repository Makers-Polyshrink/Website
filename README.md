# Makers Polyshrink website

One-page site for Makers Polyshrink, manufacturer of PVC heat shrink sleeves in Valsad, Gujarat.

The built site is in `docs/` (one HTML file and one font), which is the folder GitHub Pages serves.

## Build

```
npm install
node tools/build.mjs      # writes docs/ and preview.html
node tools/serve.mjs      # serves docs/ at http://localhost:4173
```

`preview.html` is the same page with the font inlined, so it opens by double-click.

## Where things are

| File | What it holds |
| --- | --- |
| `src/index.html` | Page content and structure |
| `src/styles.css` | All styling |
| `src/main.js` | Shrink animation, sleeve sizer, quote form |
| `src/packs.js` | Pack shapes and the sleeve shrink geometry |
| `src/draw.mjs` | Builds the hero line-up and product drawings as SVG at build time |

## Before going live

- The page carries `<meta name="robots" content="noindex">` so the preview is not indexed. Remove it in `src/index.html` at launch.
- Customer names are not shown. Add them only once the customers have agreed.
- The sleeve sizer is an estimate: lay-flat width is half the widest circumference plus a 5 mm slip allowance.
