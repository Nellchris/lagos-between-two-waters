# Lagos, Between Two Waters

A seven-page visual storybook. Static HTML/CSS/JS — no framework, no build step.
Open `index.html`, or push the folder and serve it with GitHub Pages (root).

- **Mobile:** one page per screen.
- **Desktop (≥1024px):** cover alone, then two-page spreads — 2·3, 4·5, 6·7.
- **Turn pages:** swipe, arrow keys (also space / page up / page down / home / end),
  click the left or right edge of the screen, or the arrows in the bottom corners.
- Deep links work: `index.html#p4`.
- Pages 1 and 5 are full-bleed: the image is the whole page and the type sits on it.
  Page 5 is the pivot in the story, so it reads differently from the framed pages.
- Page 7 keeps one credit line; the full attribution list is behind the "Credits"
  link, which opens over the image and closes again when the page turns.

## Imagery

All eight visuals are in place. `process-imagery.py` builds `images/` from the
GeoTIFFs and photographs in this folder — re-run it after re-exporting a source:

```
pip install rasterio Pillow numpy
python process-imagery.py
```

Satellite frames get a per-band 2nd–98th percentile stretch to 0–255, a 1.15x
contrast boost, a 1920px maximum width and JPEG quality 85. The elevation map is
classified into five flat bins — no interpolation, nearest-neighbour throughout.

| Page | File | Source | Credit |
| --- | --- | --- | --- |
| 1 | `01-cover.jpg` | `01-lagos-composite-cover-cloudfree.tif` | Sentinel-2 / Copernicus |
| 2 left | `02a-1990.jpg` | `02a-lekki-2000-cloudfree.tif` | Landsat 7, 2000 / USGS |
| 2 right | `02b-2024.jpg` | `02b-lekki-2024-cloudfree.tif` | Landsat 9, 2024 / USGS |
| 3 | `03-eko-atlantic.jpg` | Eko Atlantic aerial | ekoatlantic.com |
| 4 | `04-reclaimed.jpg` | `04-eko-atlantic-cloudfree.tif` | Sentinel-2 / Copernicus |
| 5 | `05-flooding.jpg` | Omagxii photograph | CC BY-SA 4.0, via Wikimedia Commons |
| 6 | `06-elevation.png` | `06-lagos-dem.tif` | Copernicus DEM / ESA |
| 7 | `07-closing.jpg` | the cover scene, cropped to the lagoon mouth | Sentinel-2 / Copernicus |

`02a-1990.jpg` is named for the page it feeds, not for its date — it holds the
cloud-masked 2000 scene, and both frames of the comparison are now straight
stretches with no gamma. The left frame still sits darker than the right, at a
median tone of 53 against 92, but that gap is the peninsula itself: vegetation in
2000, roofs in 2024.

Page 6 loads a variant rather than the straight output, and the alternative sits
beside it — swapping back is one `data-src` attribute:

- **`06-elevation.png`** holds the five bins and the navy exactly, in 98 KB. The
  same map as `06-elevation.jpg` is 391 KB and carries 80,772 colours instead of
  six, because JPEG rings along the edges of flat blocks.

Page 6 keeps its elevation key. The placeholder rule that hides a key once an
image arrives — `.figure.has-image .scale{ display:none; }` — is overridden for
that page alone by `#p6 .figure.has-image .scale{ display:block; }`, because a
classified map needs its legend. The key's five blocks carry the same ramp as the
image and run in the same direction, dark to light, 0 m on the left.

The key sits in the bottom-left corner of the map on its own
`rgba(10,22,40,.7)` panel, so it reads as an inset rather than as type floating
on the image. Each block also carries a `1px solid rgba(245,243,238,.3)`
hairline, which lifts `#1a0a00` clear of the water and draws the divisions
between the bins.

The credits on the two full-bleed pages carry
`text-shadow:0 1px 3px rgba(0,0,0,.6)`, and the cover's type sits on a
`linear-gradient` scrim running from `rgba(10,22,40,.85)` at the foot to
transparent at the head, so the title holds up over any satellite image put
behind it. Page 7 is not a bleed page, so neither rule reaches its credit.

## Navigation and motion

The turn arrows are 44x44 tap targets on a circle of `rgba(194,112,62,.15)`,
going to `.3` on hover. They are fixed siblings of the book, not children of a
page, so `render()` in `script.js` puts `.turn--on-bleed` on whichever arrow is
standing on a full-bleed page and that one turns white. On a desktop spread the
two arrows are judged separately: over pages 4 and 5 the left one stays
terracotta and the right one goes white.

Page 2 carries a standing `.hint` under the slider. It does not dismiss itself:
a reader can arrive at page 2 by deep link or by turning back to it, and the
comparison is the one thing on the page that is not self-evidently interactive.
It costs the figure about 41px, which is why page 2 is the shortest of the
framed figures.

Pages settle as they fade — `scale(.98)` to `scale(1)` over the same 260ms as
the crossfade. Both are dropped under `prefers-reduced-motion`.

The elevation ramp's top bin is `#F5F3EE`, the same off-white as the page, so the
high mainland dissolves into the paper and only the low ground and the water carry
colour. That is why `#p6 .figure` carries a `1px solid rgba(42,42,42,.15)` edge:
without it the map has no boundary where its high ground meets the margin.

`02a-lekki-early.tif`, `02a-1990-lifted.jpg` and the T. Obi photograph are the
superseded page 2 and page 3 sources. Nothing references them; they are kept only
so the earlier renders can be reproduced.

Replacing any image is still one `data-src` attribute in `index.html`, and the
italic placeholder caption comes back by itself if a file goes missing.

## Files

- `index.html` — all seven pages, one `<article class="page">` each
- `styles.css` — type, palette, page shell, spread layout
- `script.js` — page turning, image swap, comparison slider
- `process-imagery.py` — builds `images/` from the GeoTIFFs and photographs
