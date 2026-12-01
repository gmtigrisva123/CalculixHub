#!/usr/bin/env python3
"""Generate every raster of the CalculixHub mark from its one definition.

The mark is the lowercase "e" in public/favicon.svg and src/components/brand.ts:
one teal stroke with a round terminal dot. Its path is written once below
(MARK_PATH), checked against both of those files on every run so the three can
never drift, and rasterised with Pillow, so no SVG renderer is required.

Usage:
    python3 scripts/generate-icons.py

Requires Pillow, and numpy for the link-preview card. Outputs:

- public/icons/        the PWA and apple-touch icons, in two families:
  - "any" icons: the mark on its paper field, edge to edge. Used by desktop and
    Android launchers and as the iOS apple-touch-icon, which is why they carry
    no transparency -- iOS composites non-opaque touch icons onto black.
  - "maskable" icons: the same mark inset to the safe zone so Android's adaptive
    icon shapes can crop 20% off each edge without clipping it.
- public/favicon.ico   16/32/48 px, for crawlers and browsers that ask for
  /favicon.ico before (or instead of) reading the page's <link rel="icon">.
- public/og-image.png  the 1200x630 card chat apps, social networks and search
  show when the site's link is shared: the landing page's opening picture in
  miniature (the first frame under public/desk/hero) with its headline.
  Crawlers cache it by URL, so bump the ?v= in index.html when it changes.
- ios/ assets          the app icon and launch image, when ios/ exists.
"""

from __future__ import annotations

import pathlib
import re
import sys

try:
    from PIL import Image, ImageDraw
except ImportError:  # pragma: no cover - dependency guidance only
    sys.exit("Pillow is required: python3 -m pip install Pillow")

# Brand tokens. TEAL is oklch(48% .059 227), as sRGB; it is written as a hex in
# favicon.svg too, because crawlers and some browsers cannot read oklch().
PAPER = "#f7f9f5"
TEAL = "#366478"

# The mark, in a 40x40 viewBox. Keep identical to src/components/brand.ts and
# public/favicon.svg -- check_sources() below fails loudly if they differ.
MARK_PATH = "M30 9C11 2 2 27 18 32c7 3 15-3 15-10M7 23 32 12"
STROKE_WIDTH = 2.5
DOT_CENTRE, DOT_RADIUS = (31.0, 12.0), 3.0


def parse_path(d: str):
    """Turn the mark's path into polylines' control data: a list of cubic
    segments and straight lines. Only the commands the mark uses are handled:
    M/m, C/c and a bare coordinate pair after M (an implicit line).
    """
    tokens = re.findall(r"[MmCcLl]|-?\d*\.?\d+", d)
    i = 0
    cmd = None
    pos = (0.0, 0.0)
    start = pos
    curves, lines = [], []

    def num():
        nonlocal i
        value = float(tokens[i])
        i += 1
        return value

    while i < len(tokens):
        if re.fullmatch(r"[MmCcLl]", tokens[i]):
            cmd = tokens[i]
            i += 1
        if cmd in "Mm":
            x, y = num(), num()
            pos = (x, y) if cmd == "M" else (pos[0] + x, pos[1] + y)
            start = pos
            cmd = "L" if cmd == "M" else "l"  # extra pairs after a move are lines
        elif cmd in "Ll":
            x, y = num(), num()
            end = (x, y) if cmd == "L" else (pos[0] + x, pos[1] + y)
            lines.append((pos, end))
            pos = end
        elif cmd in "Cc":
            pts = [(num(), num()) for _ in range(3)]
            if cmd == "c":
                pts = [(pos[0] + x, pos[1] + y) for x, y in pts]
            curves.append((pos, pts[0], pts[1], pts[2]))
            pos = pts[2]
        else:  # pragma: no cover - guards against a path using a command not handled above
            raise ValueError(f"unsupported path command {cmd!r}")
    return curves, lines


CURVES, BAR_LINES = parse_path(MARK_PATH)
# The mark is one stroke plus a straight crossbar.
BAR = BAR_LINES[-1]


def check_sources(root: pathlib.Path) -> None:
    """Fail if the mark is not the same in the SVG, the TypeScript and this script."""
    svg = (root / "public" / "favicon.svg").read_text()
    ts = (root / "src" / "components" / "brand.ts").read_text()
    for name, text in (("public/favicon.svg", svg), ("src/components/brand.ts", ts)):
        if MARK_PATH not in text:
            sys.exit(f"{name} does not draw the mark in MARK_PATH; update them together.")
    if "cx=\"31\" cy=\"12\" r=\"3\"" not in svg:
        sys.exit("public/favicon.svg's dot does not match DOT_CENTRE / DOT_RADIUS.")


SUPERSAMPLE = 4

# (filename, pixel size, maskable) -- 180 is the iOS apple-touch-icon size, 192
# and 512 are the Android/Chrome install minimums, 1024 is the App Store asset.
TARGETS = [
    ("icon-180.png", 180, False),
    ("icon-192.png", 192, False),
    ("icon-512.png", 512, False),
    ("icon-1024.png", 1024, False),
    ("icon-maskable-192.png", 192, True),
    ("icon-maskable-512.png", 512, True),
]


def bezier(p0, c1, c2, p1, steps: int = 80):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        pts.append(
            (
                u**3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t**3 * p1[0],
                u**3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t**3 * p1[1],
            )
        )
    return pts


def mark_polylines():
    return [bezier(*c) for c in CURVES] + [[BAR[0], BAR[1]]]


def mark_bounds():
    xs, ys = [], []
    for line in mark_polylines():
        for x, y in line:
            xs.append(x)
            ys.append(y)
    half = STROKE_WIDTH / 2
    xs += [DOT_CENTRE[0] - DOT_RADIUS, DOT_CENTRE[0] + DOT_RADIUS]
    ys += [DOT_CENTRE[1] - DOT_RADIUS, DOT_CENTRE[1] + DOT_RADIUS]
    return min(xs) - half, min(ys) - half, max(xs) + half, max(ys) + half


def render(size: int, maskable: bool) -> Image.Image:
    canvas = size * SUPERSAMPLE
    img = Image.new("RGB", (canvas, canvas), PAPER)
    draw = ImageDraw.Draw(img)

    # Fit the mark's bounding box into a fraction of the canvas and centre it.
    # A maskable icon must survive a 20% crop on every edge, so it sits smaller.
    x0, y0, x1, y1 = mark_bounds()
    extent = max(x1 - x0, y1 - y0)
    scale = canvas * (0.50 if maskable else 0.66) / extent
    ox = (canvas - (x1 - x0) * scale) / 2 - x0 * scale
    oy = (canvas - (y1 - y0) * scale) / 2 - y0 * scale

    def tx(pt):
        return (pt[0] * scale + ox, pt[1] * scale + oy)

    r = STROKE_WIDTH / 2 * scale
    for line in mark_polylines():
        pts = [tx(p) for p in line]
        draw.line(pts, fill=TEAL, width=round(r * 2))
        # Round caps and joins.
        for cx, cy in (pts[0], pts[-1]):
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TEAL)
        for cx, cy in pts[1:-1]:
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TEAL)

    dx, dy = tx(DOT_CENTRE)
    dr = DOT_RADIUS * scale
    draw.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=TEAL)

    return img.resize((size, size), Image.LANCZOS)


def render_splash(size: int = 2732) -> Image.Image:
    """iOS launch image: the mark centred on the paper field.

    Square at 2732px because iOS crops the same asset to every device aspect
    ratio; anything off-centre or near an edge gets cut on some screen. The mark
    is kept small for that reason.
    """
    img = Image.new("RGB", (size, size), PAPER)
    mark = render(round(size * 0.16), maskable=False)
    offset = (size - mark.width) // 2
    img.paste(mark, (offset, offset))
    return img


def write_ios_assets(root: pathlib.Path) -> None:
    """Replace Capacitor's placeholder icon and splash, when the platform exists.

    Skipped silently if ios/ has not been generated yet, so the script stays
    usable for web-only checkouts.
    """
    assets = root / "ios" / "App" / "App" / "Assets.xcassets"
    if not assets.is_dir():
        print("  (ios/ not present — skipping native assets)")
        return

    icon_path = assets / "AppIcon.appiconset" / "AppIcon-512@2x.png"
    if icon_path.parent.is_dir():
        # The iOS app icon must be opaque and must not be pre-rounded: iOS
        # applies its own corner mask, so a transparent or pre-masked icon
        # shows dark corners on the home screen.
        render(1024, maskable=False).save(icon_path, "PNG", optimize=True)
        print(f"  {icon_path.relative_to(root)}  1024x1024")

    splash_dir = assets / "Splash.imageset"
    if splash_dir.is_dir():
        splash = render_splash()
        # Capacitor references the same square asset at 1x, 2x and 3x.
        for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
            splash.save(splash_dir / name, "PNG", optimize=True)
        print(f"  {splash_dir.relative_to(root)}/splash-2732x2732*.png  2732x2732")


def draw_mark(img: Image.Image, box: tuple[float, float, float, float], fill: str, ink: str, scale_to: float | None = None) -> None:
    """Draw the mark, fitted and centred in `box` (x0, y0, x1, y1), onto `img`."""
    draw = ImageDraw.Draw(img)
    x0, y0, x1, y1 = mark_bounds()
    extent = max(x1 - x0, y1 - y0)
    bx0, by0, bx1, by1 = box
    scale = (scale_to if scale_to else min(bx1 - bx0, by1 - by0)) / extent
    ox = bx0 + ((bx1 - bx0) - (x1 - x0) * scale) / 2 - x0 * scale
    oy = by0 + ((by1 - by0) - (y1 - y0) * scale) / 2 - y0 * scale
    r = STROKE_WIDTH / 2 * scale

    def tx(pt):
        return (pt[0] * scale + ox, pt[1] * scale + oy)

    for line in mark_polylines():
        pts = [tx(p) for p in line]
        draw.line(pts, fill=ink, width=round(r * 2))
        for cx, cy in pts:
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink)
    dx, dy = tx(DOT_CENTRE)
    dr = DOT_RADIUS * scale
    draw.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=ink)


def render_tile(size: int) -> Image.Image:
    """The mark on a rounded paper tile, transparent outside it: the favicon.ico face."""
    canvas = size * SUPERSAMPLE
    tile = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    mask = Image.new("L", (canvas, canvas), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, canvas - 1, canvas - 1], radius=canvas * 0.22, fill=255)
    tile.paste(Image.new("RGBA", (canvas, canvas), PAPER), (0, 0), mask)
    pad = canvas * 0.12
    draw_mark(tile, (pad, pad, canvas - pad, canvas - pad), PAPER, TEAL)
    return tile.resize((size, size), Image.LANCZOS)


def write_favicon_ico(root: pathlib.Path) -> None:
    path = root / "public" / "favicon.ico"
    render_tile(256).save(path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print(f"  {path.relative_to(root)}  16, 32, 48")


# Link-preview card: the landing page's opening picture, in miniature. The desk at night, the one
# sentence the page says about it, and the name -- so a shared link looks like the page it opens.
# The picture is the first frame of the page's opening move, and the faces are the page's own, both
# read from the repository, so the card needs nothing installed on the machine. Colours are the
# landing page's tokens (--lp-night, --lp-chalk, --lp-mist, --lp-lamp in src/styles/landing.css), as sRGB.
CARD_PHOTO = "public/desk/hero/l/000.webp"
CARD_DISPLAY = "src/assets/fonts/latin-modern/lmroman17-regular.woff2"
CARD_SANS = "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"
NIGHT = (5, 13, 21)
CHALK = "#efe9df"
MIST = "#a4b3c2"
LAMP = "#eab866"
FONT_DIRS = [
    "/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/inter", "/usr/share/fonts/truetype/crosextra",
    "/usr/share/fonts/truetype/freefont", "/usr/share/fonts/truetype/liberation", "/usr/share/fonts/truetype/dejavu",
    "/Library/Fonts", "/System/Library/Fonts/Supplemental", "/System/Library/Fonts",
]
# What stands in for the page's faces where this machine's FreeType cannot read them.
SERIF_FALLBACK = ["Georgia.ttf", "LiberationSerif-Regular.ttf", "DejaVuSerif.ttf"]
SANS_FALLBACK = {
    400: ["Inter-Regular.otf", "Inter-Regular.ttf", "Arial.ttf", "DejaVuSans.ttf"],
    600: ["Inter-SemiBold.otf", "Inter-SemiBold.ttf", "Arial Bold.ttf", "DejaVuSans-Bold.ttf"],
}


def load_font(names: list[str], size: int):
    from PIL import ImageFont

    for directory in FONT_DIRS:
        for name in names:
            candidate = pathlib.Path(directory) / name
            if candidate.exists():
                return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default(size)


def archive_figures(root: pathlib.Path) -> dict[str, int]:
    """The landing page's own figures, read from the file that holds them, so the card cannot disagree with the page."""
    text = (root / "src" / "components" / "landing" / "archiveFigures.ts").read_text()
    figures = {}
    for key in ("problems", "papers", "firstYear", "lastYear"):
        match = re.search(rf"^\s{{2}}{key}:\s*(\d+),", text, re.M)
        if not match:
            sys.exit(f"archiveFigures.ts no longer states {key}; update scripts/generate-icons.py.")
        figures[key] = int(match.group(1))
    return figures


def draw_tracked(draw, xy, text, font, fill, tracking=0.0):
    """Text with letter-spacing, keeping the font's kerning (each glyph placed by its prefix's width)."""
    x, y = xy
    for index, char in enumerate(text):
        draw.text((x + draw.textlength(text[:index], font=font) + tracking * index, y), char, font=font, fill=fill)
    return x + draw.textlength(text, font=font) + tracking * len(text)


def card_face(root: pathlib.Path, source: str, size: int, fallback: list[str], weight: int | None = None):
    """One of the page's own faces at `size`; a variable face is set to `weight`."""
    from PIL import ImageFont

    try:
        face = ImageFont.truetype(str(root / source), size)
        if weight is not None:
            face.set_variation_by_axes([weight])
        return face
    except (OSError, ValueError):
        print(f"  note: could not read {source}; using a system face for the card instead")
        return load_font(fallback, size)


def render_og_card(root: pathlib.Path, width: int = 1200, height: int = 630, photo: pathlib.Path | None = None) -> Image.Image:
    import numpy as np

    ss = 2
    w, h = width * ss, height * ss
    source = photo or root / CARD_PHOTO
    if not source.exists():
        sys.exit(f"{source} is missing: render and encode the desk first (docs/landing-studio.md).")

    # --- The desk ----------------------------------------------------------------
    # Scaled to the card's width and cut to its height from near the top, so the wall above the desk
    # is there for the headline and the lamp keeps its head.
    desk = Image.open(source).convert("RGB")
    scaled = desk.resize((w, round(desk.height * w / desk.width)), Image.LANCZOS)
    top = round((scaled.height - h) * 0.08)
    stage = np.asarray(scaled.crop((0, top, w, top + h)), dtype=np.float32)

    # The dark the words are read against: the room's own, deepest at the left where they are set.
    # It lies over the wall, top left, and is gone before the lamp and before the desk.
    xs = np.linspace(0, 1, w, dtype=np.float32)[None, :, None]
    ys = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    shade = np.clip(1 - xs / 0.6, 0, 1) * np.clip(1 - ys / 0.62, 0, 1) * 0.72
    stage = stage * (1 - shade) + np.array(NIGHT, np.float32) * shade
    img = Image.fromarray(np.clip(stage, 0, 255).astype("uint8"), "RGB").convert("RGBA")
    draw = ImageDraw.Draw(img)

    # --- The words -----------------------------------------------------------------
    left = 72 * ss
    # The name: the e, in the lamp's colour as the page has it, and the word.
    draw_mark(img, (left - 3 * ss, 50 * ss, left + 39 * ss, 92 * ss), LAMP, LAMP)
    name_x = left + 52 * ss
    end = draw_tracked(draw, (name_x, 55 * ss), "calculix", card_face(root, CARD_SANS, 30 * ss, SANS_FALLBACK[600], 600), CHALK, -0.5 * ss)
    draw_tracked(draw, (end, 55 * ss), "hub", card_face(root, CARD_SANS, 30 * ss, SANS_FALLBACK[400], 400), MIST, -0.5 * ss)

    # The headline: the page's own, in the face contest papers are printed in.
    lines = ("Everything on this", "desk is a problem.")
    size = 76 * ss
    head = card_face(root, CARD_DISPLAY, size, SERIF_FALLBACK)
    track = -0.018 * size
    first_y = 104 * ss
    leading = round(size * 1.04)
    draw_tracked(draw, (left, first_y), lines[0], head, CHALK, track)
    second_y = first_y + leading
    word_x = draw_tracked(draw, (left, second_y), "desk is a ", head, CHALK, track)
    word_end = draw_tracked(draw, (word_x, second_y), "problem.", head, CHALK, track)
    # The last word underlined as a pencil would: one stroke, a little uneven, in the lamp's colour.
    baseline = second_y + head.getmetrics()[0]
    under_y = baseline + 0.2 * size
    stroke = [(word_x - 4 * ss + t / 60 * (word_end - word_x + 6 * ss), under_y + (3.2 * np.sin(t / 60 * np.pi * 2.2) - 4.0 * t / 60) * ss) for t in range(61)]
    thick = round(3.2 * ss)
    draw.line(stroke, fill=LAMP, width=thick, joint="curve")
    for x, y in (stroke[0], stroke[-1]):
        draw.ellipse([x - thick / 2, y - thick / 2, x + thick / 2, y + thick / 2], fill=LAMP)

    return img.convert("RGB").resize((width, height), Image.LANCZOS)


def write_og_image(root: pathlib.Path) -> None:
    path = root / "public" / "og-image.png"
    render_og_card(root).save(path, "PNG", optimize=True)
    print(f"  {path.relative_to(root)}  1200x630")


def main() -> None:
    root = pathlib.Path(__file__).resolve().parent.parent
    check_sources(root)
    out_dir = root / "public" / "icons"
    out_dir.mkdir(parents=True, exist_ok=True)

    for name, size, maskable in TARGETS:
        path = out_dir / name
        render(size, maskable).save(path, "PNG", optimize=True)
        print(f"  {path.relative_to(root)}  {size}x{size}")

    write_favicon_ico(root)
    write_og_image(root)
    write_ios_assets(root)


if __name__ == "__main__":
    main()
