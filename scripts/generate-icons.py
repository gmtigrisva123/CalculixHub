#!/usr/bin/env python3
"""Generate every raster of the CalculixHub mark from its one definition.

The mark is the open "C" with two steps and an amber point in public/favicon.svg
and src/components/brand.ts: teal strokes with round ends and joins, and the
point in amber. Its path is written once below (MARK_PATH), checked against both
of those files on every run so the three can never drift, and rasterised with
Pillow, so no SVG renderer is required.

Usage:
    python3 scripts/generate-icons.py

Requires Pillow. Outputs:

- public/icons/        the PWA and apple-touch icons, in two families:
  - "any" icons: the mark on its paper field, edge to edge. Used by desktop and
    Android launchers and as the iOS apple-touch-icon, which is why they carry
    no transparency -- iOS composites non-opaque touch icons onto black.
  - "maskable" icons: the same mark inset to the safe zone so Android's adaptive
    icon shapes can crop 20% off each edge without clipping it.
- public/favicon.ico   16/32/48 px, for crawlers and browsers that ask for
  /favicon.ico before (or instead of) reading the page's <link rel="icon">.
- public/og-image.png  the 1200x630 card chat apps, social networks and search
  show when the site's link is shared: the landing page's opening in
  miniature (its headline, and the ladder of four levels beside it).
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
# favicon.svg too, because crawlers and some browsers cannot read oklch(). AMBER
# is --ws-brass, the amber that marks "you are here" on paper.
PAPER = "#f7f9f5"
TEAL = "#366478"
AMBER = "#a8742a"

# The mark, in a 40x40 viewBox. Keep identical to src/components/brand.ts and
# public/favicon.svg -- check_sources() below fails loudly if they differ.
MARK_PATH = "M29.4 9.6C23.8 4.5 15.2 4.8 9.9 10.3C4.7 15.7 4.7 24.3 9.9 29.7C15.2 35.2 23.8 35.5 29.4 30.4M13 27L19.5 27 19.5 20.5 26 20.5"
STROKE_WIDTH = 3
DOT_CENTRE, DOT_RADIUS = (31.0, 15.5), 3.3
DOT_SVG = 'cx="31" cy="15.5" r="3.3"'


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


def parse_path(d: str):
    """Turn the mark's path into one polyline per subpath, curves flattened.

    Only the commands the mark uses are handled: M/m, L/l, C/c, and bare
    coordinate pairs after M (implicit lines) or after L/C (repeats).
    """
    tokens = re.findall(r"[MmCcLl]|-?\d*\.?\d+", d)
    i = 0
    cmd = None
    pos = (0.0, 0.0)
    subpaths: list[list[tuple[float, float]]] = []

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
            subpaths.append([pos])
            cmd = "L" if cmd == "M" else "l"  # extra pairs after a move are lines
        elif cmd in "Ll":
            x, y = num(), num()
            pos = (x, y) if cmd == "L" else (pos[0] + x, pos[1] + y)
            subpaths[-1].append(pos)
        elif cmd in "Cc":
            pts = [(num(), num()) for _ in range(3)]
            if cmd == "c":
                pts = [(pos[0] + x, pos[1] + y) for x, y in pts]
            subpaths[-1].extend(bezier(pos, *pts)[1:])
            pos = pts[2]
        else:  # pragma: no cover - guards against a path using a command not handled above
            raise ValueError(f"unsupported path command {cmd!r}")
    return subpaths


SUBPATHS = parse_path(MARK_PATH)


def check_sources(root: pathlib.Path) -> None:
    """Fail if the mark is not the same in the SVG, the TypeScript and this script."""
    svg = (root / "public" / "favicon.svg").read_text()
    ts = (root / "src" / "components" / "brand.ts").read_text()
    for name, text in (("public/favicon.svg", svg), ("src/components/brand.ts", ts)):
        if MARK_PATH not in text:
            sys.exit(f"{name} does not draw the mark in MARK_PATH; update them together.")
    if DOT_SVG not in svg:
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


def mark_polylines():
    return SUBPATHS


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
        for cx, cy in pts:
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TEAL)

    dx, dy = tx(DOT_CENTRE)
    dr = DOT_RADIUS * scale
    draw.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=AMBER)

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


def draw_mark(img: Image.Image, box: tuple[float, float, float, float], ink: str, dot: str, scale_to: float | None = None) -> None:
    """Draw the mark, fitted and centred in `box` (x0, y0, x1, y1), onto `img`: strokes in `ink`, the point in `dot`."""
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
    draw.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=dot)


def render_tile(size: int) -> Image.Image:
    """The mark on a rounded paper tile, transparent outside it: the favicon.ico face."""
    canvas = size * SUPERSAMPLE
    tile = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    mask = Image.new("L", (canvas, canvas), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, canvas - 1, canvas - 1], radius=canvas * 0.22, fill=255)
    tile.paste(Image.new("RGBA", (canvas, canvas), PAPER), (0, 0), mask)
    pad = canvas * 0.12
    draw_mark(tile, (pad, pad, canvas - pad, canvas - pad), TEAL, AMBER)
    return tile.resize((size, size), Image.LANCZOS)


def write_favicon_ico(root: pathlib.Path) -> None:
    path = root / "public" / "favicon.ico"
    render_tile(256).save(path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print(f"  {path.relative_to(root)}  16, 32, 48")


# Link-preview card: the landing page's opening, in miniature. Its name, the one sentence it leads
# with, and the ladder of four levels from the demo under that sentence -- so a shared link looks
# like the page it opens. The face is the page's own, read from the repository, so the card needs
# nothing installed on the machine. Colours are the landing page's tokens (the .lx block in
# tokens.css) as sRGB; the words are the page's (Hero.tsx, engine/belief.ts).
CARD_SANS = "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"
CARD_PAPER = "#f7f5ef"        # --color-paper
CARD_INK = "#11222a"          # --color-ink
CARD_BODY = "#2f424a"         # --color-body
CARD_MUTED = "#4e5e64"        # --color-muted
CARD_ACCENT = "#305f70"       # --color-accent
CARD_SLATE = "#112028"        # --color-slate
CARD_SLATE_LIT = "#22323a"    # the lit level: slate with 8% of its ink
CARD_SLATE_INK = "#f3f0e8"    # --color-slate-ink
CARD_SLATE_MUTED = "#9babae"  # --color-slate-muted
CARD_SLATE_RULE = "#273841"   # --color-slate-rule
CARD_SLATE_RAIL = "#415660"   # --color-slate-rule-strong
CARD_SIGNAL = "#eab866"       # --color-slate-signal
CARD_PAPER_SIGNAL = "#ae6717" # --color-signal, the amber on paper
CARD_HEADLINE = ("Train at the edge", "of your ability.")
CARD_LEDE = ("Find your level in contest maths, then", "practise real past papers, AMC 12 to the IMO.")
CARD_LEVELS = (("Olympiad", "USAMO and IMO level"), ("Advanced", "AIME level"), ("Intermediate", "AMC 10 level"), ("Foundation", "AMC 8 level"))
CARD_LIT = 1  # the level the page's own example ends on
FONT_DIRS = [
    "/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/inter", "/usr/share/fonts/truetype/crosextra",
    "/usr/share/fonts/truetype/freefont", "/usr/share/fonts/truetype/liberation", "/usr/share/fonts/truetype/dejavu",
    "/Library/Fonts", "/System/Library/Fonts/Supplemental", "/System/Library/Fonts",
]
# What stands in for the page's face where this machine's FreeType cannot read it.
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


def check_card_words(root: pathlib.Path) -> None:
    """Fail loudly if the card would say something the page no longer says."""
    hero = (root / "src" / "components" / "landing" / "Hero.tsx").read_text()
    # The headline is split across JSX elements (the rule under "edge"), so compare its words, not its markup.
    hero = re.sub(r"\{/\*.*?\*/\}", " ", hero, flags=re.S)
    hero = re.sub(r"<[^>]*>|\{' '\}", " ", hero)
    hero = re.sub(r"\s+", " ", hero)
    if " ".join(CARD_HEADLINE) not in hero:
        sys.exit("The landing page's headline has changed; update CARD_HEADLINE in scripts/generate-icons.py.")
    levels = (root / "src" / "components" / "landing" / "engine" / "belief.ts").read_text()
    for tier, contests in CARD_LEVELS:
        if f"tier: '{tier}'" not in levels or f"contests: '{contests}'" not in levels:
            sys.exit(f"The landing page's {tier} level has changed; update CARD_LEVELS in scripts/generate-icons.py.")


def draw_tracked(draw, xy, text, font, fill, tracking=0.0):
    """Text with letter-spacing, keeping the font's kerning (each glyph placed by its prefix's width)."""
    x, y = xy
    for index, char in enumerate(text):
        draw.text((x + draw.textlength(text[:index], font=font) + tracking * index, y), char, font=font, fill=fill)
    return x + draw.textlength(text, font=font) + tracking * len(text)


def card_face(root: pathlib.Path, size: int, weight: int):
    """The page's own face at `size` and `weight`."""
    from PIL import ImageFont

    try:
        face = ImageFont.truetype(str(root / CARD_SANS), size)
        face.set_variation_by_axes([weight])
        return face
    except (OSError, ValueError):
        print(f"  note: could not read {CARD_SANS}; using a system face for the card instead")
        return load_font(SANS_FALLBACK[600 if weight >= 500 else 400], size)


def render_og_card(root: pathlib.Path, width: int = 1200, height: int = 630) -> Image.Image:
    ss = 2
    w, h = width * ss, height * ss
    img = Image.new("RGB", (w, h), CARD_PAPER)
    draw = ImageDraw.Draw(img)
    left = 76 * ss

    # --- The name: the mark as the page's nav draws it, and the word as the page sets it. ---
    draw_mark(img, (left - 3 * ss, 66 * ss, left + 41 * ss, 110 * ss), CARD_ACCENT, CARD_PAPER_SIGNAL)
    name = card_face(root, 32 * ss, 620)
    end = draw_tracked(draw, (left + 54 * ss, 69 * ss), "Calculix", name, CARD_INK, -0.8 * ss)
    draw_tracked(draw, (end, 69 * ss), "Hub", name, CARD_MUTED, -0.8 * ss)

    # --- The headline, then what it means in a line. ---
    size = 78 * ss
    head = card_face(root, size, 600)
    y = 214 * ss
    for line in CARD_HEADLINE:
        draw_tracked(draw, (left - 0.04 * size, y), line, head, CARD_INK, -0.042 * size)
        y += round(size * 1.02)
    lede = card_face(root, 27 * ss, 420)
    y += 30 * ss
    for line in CARD_LEDE:
        draw_tracked(draw, (left, y), line, lede, CARD_BODY, -0.2 * ss)
        y += 39 * ss

    # --- The ladder: four levels, the rail down their side, the marker on the lit one. ---
    box = (742 * ss, 84 * ss, 1124 * ss, 546 * ss)
    draw.rounded_rectangle(box, radius=30 * ss, fill=CARD_SLATE)
    inner_left, inner_right = box[0] + 30 * ss, box[2] - 30 * ss
    top, bottom = box[1] + 38 * ss, box[3] - 38 * ss
    rung = (bottom - top) / len(CARD_LEVELS)
    draw.rounded_rectangle((inner_left, top + CARD_LIT * rung, inner_right, top + (CARD_LIT + 1) * rung), radius=10 * ss, fill=CARD_SLATE_LIT)
    for index in range(len(CARD_LEVELS) + 1):
        if index in (CARD_LIT, CARD_LIT + 1):
            continue
        line_y = round(top + index * rung)
        draw.line([(inner_left, line_y), (inner_right, line_y)], fill=CARD_SLATE_RULE, width=ss)
    rail_x = inner_left + 26 * ss
    draw.line([(rail_x, top), (rail_x, bottom)], fill=CARD_SLATE_RAIL, width=2 * ss)
    title = card_face(root, 25 * ss, 580)
    small = card_face(root, 17 * ss, 420)
    for index, (tier, contests) in enumerate(CARD_LEVELS):
        lit = index == CARD_LIT
        text_y = top + index * rung + rung / 2 - 29 * ss
        draw_tracked(draw, (rail_x + 34 * ss, text_y), tier, title, CARD_SLATE_INK if lit else "#c4d1d2", -0.5 * ss)
        draw.text((rail_x + 34 * ss, text_y + 34 * ss), contests, font=small, fill=CARD_SLATE_MUTED)
    # The marker, two thirds of the way up the lit level, with its ring and halo.
    dot_y = top + (CARD_LIT + 0.36) * rung
    for radius, fill in ((17 * ss, "#3a3f38"), (11 * ss, CARD_SLATE_LIT), (8 * ss, CARD_SIGNAL)):
        draw.ellipse([rail_x - radius, dot_y - radius, rail_x + radius, dot_y + radius], fill=fill)

    return img.resize((width, height), Image.LANCZOS)


def write_og_image(root: pathlib.Path) -> None:
    check_card_words(root)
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
