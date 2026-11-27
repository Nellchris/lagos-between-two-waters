"""
Lagos, Between Two Waters - raw imagery -> the JPGs the storybook loads.

    python process-imagery.py        (needs rasterio, Pillow, numpy)

Reads the GeoTIFFs and photographs in this folder and writes ./images/.
Satellite frames: per-band 2nd-98th percentile stretch to 0-255, 1.15x contrast,
max 1920px wide, JPEG q85. The DEM is classified into five flat elevation bins.
"""
import os, numpy as np, rasterio
from rasterio.windows import from_bounds
from PIL import Image, ImageEnhance

OUT = 'images'; os.makedirs(OUT, exist_ok=True)
MAXW, Q, BOOST = 1920, 85, 1.15

COVER = '01-lagos-composite-cover-cloudfree.tif'
PHOTOS = [('eko atlantic c.c. ekoatlantic.com.jpg', '03-eko-atlantic.jpg'),
          ('Street_Flood Omagxii, CC BY-SA 4.0, via Wikimedia Commons.jpg',
           '05-flooding.jpg')]

# the closing frame: the lagoon mouth and the barrier islands, cut from the cover scene
CLOSING_BOUNDS = (3.330, 6.388, 3.500, 6.494)      # W, S, E, N

# page 6: flat classified bins, 0-1 / 1-2 / 2-3 / 3-5 / 5m+, then water
RAMP  = [(0x1a, 0x0a, 0x00), (0x8B, 0x45, 0x13), (0xC2, 0x70, 0x3E),
         (0xD4, 0xA5, 0x74), (0xF5, 0xF3, 0xEE)]
WATER = (0x0A, 0x16, 0x28)


def stretch(arr, gamma=1.0):
    """(bands, h, w) float -> uint8 RGB, each band stretched 2nd-98th percentile."""
    out = np.zeros(arr.shape)
    for i in range(3):
        b = arr[i].astype('float64')
        p2, p98 = np.percentile(b[np.isfinite(b)], [2, 98])
        out[i] = np.clip((b - p2) / max(p98 - p2, 1e-9), 0, 1)
    out = np.nan_to_num(out) ** (1.0 / gamma)
    return np.transpose((out * 255).round().astype(np.uint8), (1, 2, 0))


def save(img, name, size=None, resample=Image.LANCZOS, **kw):
    if size:
        img = img.resize(size, resample)
    elif img.width > MAXW:
        img = img.resize((MAXW, round(img.height * MAXW / img.width)), resample)
    path = os.path.join(OUT, name)
    img.save(path, quality=Q, optimize=True, **kw)
    print('  %-24s %4dx%-4d %6.0f KB' % (name, img.width, img.height,
                                         os.path.getsize(path) / 1024))
    return img


def composite(src, name, window=None, size=None, gamma=1.0):
    with rasterio.open(src) as s:
        a = s.read(window=window).astype('float64')
    img = Image.fromarray(stretch(a, gamma))
    return save(ImageEnhance.Contrast(img).enhance(BOOST), name, size=size)


print('satellite composites')
composite(COVER, '01-cover.jpg')
with rasterio.open(COVER) as s:
    w, sth, e, n = CLOSING_BOUNDS
    window = from_bounds(w, sth, e, n, s.transform)
composite(COVER, '07-closing.jpg', window=window)
composite('04-eko-atlantic-cloudfree.tif', '04-reclaimed.jpg')

print('comparison pair - the early frame is resized to 2024 so the slider compares')
print('like with like. Both scenes are cloud-masked, so neither needs a gamma lift.')
b = composite('02b-lekki-2024-cloudfree.tif', '02b-2024.jpg')
composite('02a-lekki-2000-cloudfree.tif', '02a-1990.jpg', size=(b.width, b.height))

print('classified elevation - flat bins, nearest neighbour, no interpolation')
with rasterio.open('06-lagos-dem.tif') as s:
    d = s.read(1).astype('float32')
cls = np.digitize(d, [1, 2, 3, 5])
rgb = np.zeros(d.shape + (3,), dtype=np.uint8)
for i, colour in enumerate(RAMP):
    rgb[cls == i] = colour
water = (~np.isfinite(d)) | (d <= 0)
rgb[water] = WATER
img = Image.fromarray(rgb)
# JPEG rings along the edges of flat blocks; the 6-colour PNG is smaller and exact.
save(img.convert('P', palette=Image.ADAPTIVE, colors=6), '06-elevation.png')
save(img, '06-elevation.jpg', resample=Image.NEAREST, subsampling=0)
land = ~water
for i, lab in enumerate(['0-1 m', '1-2 m', '2-3 m', '3-5 m', '5 m +']):
    m = land & (cls == i)
    print('    %-8s %5.1f%% of the frame, %5.1f%% of the land' %
          (lab, 100 * m.sum() / d.size, 100 * m.sum() / land.sum()))
print('    %-8s %5.1f%% of the frame' % ('water', 100 * water.sum() / d.size))

print('photographs')
for src, name in PHOTOS:
    save(Image.open(src).convert('RGB'), name)
