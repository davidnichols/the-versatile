# The Versatile

An explorer for one shape: the TH-pentagon, the convex pentagon Marjorie Rice used for the floor of the Mathematical Association of America lobby. It shows 64 different floors tiled by nothing but this pentagon.

A static site: Vite, no UI framework, no server.

## Run it

```bash
npm install
npm run dev        # local dev server
npm test           # geometry, floor and quilt-colour tests
npm run build      # production build into dist/
npm run og         # regenerate public/og-image.png and the icons
npm run drawing    # regenerate src/assets/template-drawing.svg from assets/template-drawing.pdf (needs poppler: brew install poppler)
```

## Layout

| Path | What it is |
|---|---|
| `index.html` | Page markup and metadata. |
| `src/geometry.js` | Pentagon corners, placing one pentagon, the 16 trio variants. |
| `src/floors.js` | The 64 floors in display order, with names, notes and URL slugs. |
| `src/data.json` | The 63 searched floors (output of `search/build.js`). |
| `src/quilt.js` | Quilt fabrics, CIELAB similarity, and the no-touching colour assignment. |
| `src/layout.js` | Every visible tile for a floor at a given view and tile size. |
| `src/render.js` | Colour modes, canvas painting, SVG output. |
| `src/exports.js` | PNG and SVG downloads of the floor and the poster. |
| `src/main.js` | UI wiring, routing, keyboard, theme. |
| `src/sections.js` | The story section's Instagram Reel and full-talk embeds, each loaded only when needed. |
| `assets/template-drawing.pdf` | The quilt template's manufacturing drawing (Fusion). Source for `src/assets/template-drawing.svg`. |
| `scripts/template-svg.js` | Converts that drawing to a themeable vector SVG. |
| `scripts/og-image.js` | Builds the social preview and icons from the page's own geometry. |
| `search/` | The exhaustive search that produced the floors. From inside `search/`: `node enumerate.js 28` (about 30 s), then `node build.js` (prints 63 and "type1 bad 0"). |

## Addresses

`#explore`, `#story`, `#make` and `#about` jump to the page sections. `#poster` opens the poster. Each floor has its own address: `#rosette`, `#rice-1995`, `#parallel-bond`, then `#floor-4` to `#floor-64`.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages. In the repository settings, set **Pages → Source** to **GitHub Actions**. The workflow passes the Pages address to the build as `VITE_SITE_URL`, so the canonical and social-preview URLs are absolute. For a custom domain, add it in the Pages settings.

## Statements that must stay accurate

- 64 is where the search stopped (24 tiles per repeat), not a fact about the tile. The family is infinite and includes floors that never repeat.
- The Rice 1995 floor is a reconstruction from a published description, not checked against a photo.
- "The Versatile" is only a title. The published name is TH-pentagon (Sugimoto and Araki).
