#!/usr/bin/env python3
"""Generate Android launcher icons, dark splash screens, web favicon, and Google Play store assets."""

import math
import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

BG_HEX = (18, 12, 20)  # #120C14
GOLD_TOP = (255, 224, 102)
GOLD_BOT = (245, 158, 11)
CYAN = (56, 189, 248)
CREAM = (244, 236, 216)

MIPMAP_SPECS = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}

SPLASH_SPECS = {
    "drawable/splash.png": (480, 320),
    "drawable-land-mdpi/splash.png": (480, 320),
    "drawable-land-hdpi/splash.png": (800, 480),
    "drawable-land-xhdpi/splash.png": (1280, 720),
    "drawable-land-xxhdpi/splash.png": (1600, 960),
    "drawable-land-xxxhdpi/splash.png": (1920, 1280),
    "drawable-port-mdpi/splash.png": (320, 480),
    "drawable-port-hdpi/splash.png": (480, 800),
    "drawable-port-xhdpi/splash.png": (720, 1280),
    "drawable-port-xxhdpi/splash.png": (960, 1600),
    "drawable-port-xxxhdpi/splash.png": (1280, 1920),
}


def load_font(names: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    font_dirs = [Path(r"C:\Windows\Fonts"), Path("/usr/share/fonts")]
    for d in font_dirs:
        if not d.exists():
            continue
        for name in names:
            p = d / name
            if p.exists():
                return ImageFont.truetype(str(p), size=size)
    return ImageFont.load_default()


def make_radial_vignette_rgba(src: Image.Image, inner_ratio: float = 0.70, outer_ratio: float = 0.96) -> Image.Image:
    """Fade the outer border of a square icon artwork smoothly to transparent so it blends into #120C14."""
    rgba = src.convert("RGBA")
    w, h = rgba.size
    cx, cy = w / 2.0, h / 2.0
    max_r = min(w, h) / 2.0
    mask = Image.new("L", (w, h), 0)
    px = mask.load()
    for y in range(h):
        dy = (y - cy) / max_r
        for x in range(w):
            dx = (x - cx) / max_r
            dist = math.hypot(dx, dy)
            if dist <= inner_ratio:
                a = 255
            elif dist >= outer_ratio:
                a = 0
            else:
                t = (dist - inner_ratio) / (outer_ratio - inner_ratio)
                a = int(round(255 * (1.0 - t * t * (3.0 - 2.0 * t))))
            px[x, y] = a
    rgba.putalpha(mask)
    return rgba


def pixelize_icon(icon_src: Image.Image, grid: int = 128, colors: int = 48) -> Image.Image:
    """Snap icon artwork onto a crisp retro pixel grid and upscale with NEAREST."""
    small = icon_src.convert("RGB").resize((grid, grid), Image.Resampling.BOX)
    quant = small.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    return quant.resize((512, 512), Image.Resampling.NEAREST)


def make_adaptive_foreground(icon_src: Image.Image, size: int) -> Image.Image:
    """Place the icon cleanly inside the 72/108 Android adaptive icon safe zone."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    faded = make_radial_vignette_rgba(icon_src, inner_ratio=0.72, outer_ratio=0.98)
    inner_size = int(round(size * 0.72))
    resized = faded.resize((inner_size, inner_size), Image.Resampling.NEAREST)
    offset = (size - inner_size) // 2
    canvas.alpha_composite(resized, (offset, offset))
    return canvas


def make_legacy_square(icon_src: Image.Image, size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), BG_HEX + (255,))
    faded = make_radial_vignette_rgba(icon_src, inner_ratio=0.78, outer_ratio=1.0)
    inner = int(round(size * 0.96))
    resized = faded.resize((inner, inner), Image.Resampling.NEAREST)
    off = (size - inner) // 2
    canvas.alpha_composite(resized, (off, off))
    # Subtle rounded square mask for legacy Android launchers
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    rad = max(4, int(round(size * 0.18)))
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=rad, fill=255)
    canvas.putalpha(mask)
    return canvas


def make_legacy_round(icon_src: Image.Image, size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), BG_HEX + (255,))
    faded = make_radial_vignette_rgba(icon_src, inner_ratio=0.74, outer_ratio=0.98)
    inner = int(round(size * 0.92))
    resized = faded.resize((inner, inner), Image.Resampling.NEAREST)
    off = (size - inner) // 2
    canvas.alpha_composite(resized, (off, off))
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, size - 1, size - 1], fill=255)
    canvas.putalpha(mask)
    return canvas


def make_playstore_icon_512(icon_src: Image.Image) -> Image.Image:
    """512x512 opaque RGB PNG for Google Play Console (Google applies its own corner mask)."""
    canvas = Image.new("RGBA", (512, 512), BG_HEX + (255,))
    faded = make_radial_vignette_rgba(icon_src, inner_ratio=0.78, outer_ratio=1.0)
    resized = faded.resize((512, 512), Image.Resampling.NEAREST)
    canvas.alpha_composite(resized, (0, 0))
    return canvas.convert("RGB")


def draw_arcade_title(
    canvas: Image.Image,
    title: str,
    subtitle: str,
    center_x: int,
    top_y: int,
    title_size: int,
    sub_size: int,
) -> None:
    title_font = load_font(["impact.ttf", "seguibl.ttf", "arialbd.ttf"], title_size)
    sub_font = load_font(["consolab.ttf", "arialbd.ttf"], sub_size)

    # Measure title
    probe = ImageDraw.Draw(canvas)
    tb = probe.textbbox((0, 0), title, font=title_font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = center_x - tw // 2 - tb[0]
    ty = top_y - tb[1]

    # Soft glow behind title
    glow_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow_layer)
    gd.text((tx, ty), title, font=title_font, fill=(245, 184, 46, 150))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=max(3, title_size // 12)))
    canvas.alpha_composite(glow_layer)

    # Thick dark outline + hard drop shadow
    stroke_w = max(2, title_size // 16)
    shadow_off = max(2, title_size // 14)
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.text(
        (tx, ty + shadow_off),
        title,
        font=title_font,
        fill=(10, 6, 12, 240),
        stroke_width=stroke_w + 1,
        stroke_fill=(10, 6, 12, 240),
    )
    od.text(
        (tx, ty),
        title,
        font=title_font,
        fill=(255, 255, 255, 255),
        stroke_width=stroke_w,
        stroke_fill=(24, 14, 28, 255),
    )

    # Vertical gold gradient fill for the title glyphs
    grad = Image.new("RGBA", (tw + 20, th + 20), (0, 0, 0, 0))
    gp = grad.load()
    for y in range(grad.height):
        t = y / max(1, grad.height - 1)
        r = int(GOLD_TOP[0] * (1 - t) + GOLD_BOT[0] * t)
        g = int(GOLD_TOP[1] * (1 - t) + GOLD_BOT[1] * t)
        b = int(GOLD_TOP[2] * (1 - t) + GOLD_BOT[2] * t)
        for x in range(grad.width):
            gp[x, y] = (r, g, b, 255)

    text_mask = Image.new("L", (tw + 20, th + 20), 0)
    md = ImageDraw.Draw(text_mask)
    md.text((10 - tb[0], 10 - tb[1]), title, font=title_font, fill=255)
    grad.putalpha(text_mask)

    canvas.alpha_composite(overlay)
    canvas.alpha_composite(grad, (center_x - tw // 2 - 10, top_y - 10))

    if subtitle:
        sb = probe.textbbox((0, 0), subtitle, font=sub_font)
        sw, sh = sb[2] - sb[0], sb[3] - sb[1]
        sx = center_x - sw // 2
        sy = top_y + th + max(8, title_size // 5)

        pill_pad_x = max(12, sub_size)
        pill_pad_y = max(5, sub_size // 3)
        pill_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        pd = ImageDraw.Draw(pill_layer)
        pd.rounded_rectangle(
            [
                sx - pill_pad_x,
                sy - pill_pad_y,
                sx + sw + pill_pad_x,
                sy + sh + pill_pad_y,
            ],
            radius=max(6, sub_size // 2),
            fill=(18, 12, 24, 210),
            outline=(56, 189, 248, 210),
            width=max(1, sub_size // 10),
        )
        pd.text(
            (sx - sb[0], sy - sb[1]),
            subtitle,
            font=sub_font,
            fill=CREAM + (255,),
        )
        canvas.alpha_composite(pill_layer)


def make_feature_graphics(fg_src: Image.Image) -> tuple[Image.Image, Image.Image]:
    """Produce 1024x500 RGB Google Play Feature Graphic (with title and clean no-text version)."""
    target_w, target_h = 1024, 500
    # Resize width to 1024, preserving aspect ratio (1344x756 -> 1024x576)
    scaled_h = int(round(fg_src.height * (target_w / fg_src.width)))
    scaled = fg_src.resize((target_w, scaled_h), Image.Resampling.LANCZOS)
    # Crop mostly from bottom/top slightly favoring upper dark sky + full characters
    excess = scaled_h - target_h
    top_crop = max(0, int(round(excess * 0.36)))
    cropped = scaled.crop((0, top_crop, target_w, top_crop + target_h)).convert("RGBA")

    clean_rgb = cropped.convert("RGB")

    # Subtle top vignette for crisp title readability
    vig = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    vp = vig.load()
    for y in range(180):
        alpha = int(round(135 * (1.0 - y / 180.0)))
        for x in range(target_w):
            vp[x, y] = (14, 9, 18, alpha)
    titled = cropped.copy()
    titled.alpha_composite(vig)

    draw_arcade_title(
        titled,
        title="GUNGLOVE",
        subtitle="1-2-BANG!  ·  GUN-BOXING ROGUELITE",
        center_x=target_w // 2,
        top_y=26,
        title_size=76,
        sub_size=18,
    )
    return titled.convert("RGB"), clean_rgb


def make_splash(icon_src: Image.Image, w: int, h: int) -> Image.Image:
    canvas = Image.new("RGBA", (w, h), BG_HEX + (255,))
    short_side = min(w, h)
    emblem_size = int(round(short_side * (0.46 if h >= w else 0.50)))
    faded = make_radial_vignette_rgba(icon_src, inner_ratio=0.70, outer_ratio=0.98)
    emblem = faded.resize((emblem_size, emblem_size), Image.Resampling.NEAREST)

    emblem_x = (w - emblem_size) // 2
    emblem_y = int(round(h * 0.44)) - emblem_size // 2
    canvas.alpha_composite(emblem, (emblem_x, emblem_y))

    title_size = max(24, int(round(short_side * 0.11)))
    sub_size = max(11, int(round(short_side * 0.036)))
    draw_arcade_title(
        canvas,
        title="GUNGLOVE",
        subtitle="1-2-BANG!",
        center_x=w // 2,
        top_y=emblem_y + emblem_size + max(8, short_side // 30),
        title_size=title_size,
        sub_size=sub_size,
    )
    return canvas.convert("RGB")


def main() -> None:
    if len(sys.argv) < 3:
        print("Usage: build_android_assets.py <icon_source> <feature_source>")
        sys.exit(1)

    icon_path = Path(sys.argv[1])
    feature_path = Path(sys.argv[2])
    repo_root = Path(__file__).resolve().parent.parent
    res_dir = repo_root / "android" / "app" / "src" / "main" / "res"
    store_dir = repo_root / "store-assets"
    public_dir = repo_root / "public"
    store_dir.mkdir(parents=True, exist_ok=True)
    public_dir.mkdir(parents=True, exist_ok=True)

    icon_src = pixelize_icon(Image.open(icon_path).convert("RGB"), grid=128, colors=48)
    feature_src = Image.open(feature_path).convert("RGB")

    # 1. Google Play Store assets
    play_icon = make_playstore_icon_512(icon_src)
    play_icon.save(store_dir / "playstore-icon-512.png", format="PNG", optimize=True)
    fg_titled, fg_clean = make_feature_graphics(feature_src)
    fg_titled.save(store_dir / "playstore-feature-graphic-1024x500.png", format="PNG", optimize=True)
    fg_clean.save(store_dir / "playstore-feature-graphic-1024x500-notext.png", format="PNG", optimize=True)

    # 2. Web favicon
    make_legacy_square(icon_src, 192).save(public_dir / "favicon.png", format="PNG", optimize=True)

    # 3. Android launcher mipmaps
    for folder, (legacy_sz, fg_sz) in MIPMAP_SPECS.items():
        d = res_dir / folder
        d.mkdir(parents=True, exist_ok=True)
        make_legacy_square(icon_src, legacy_sz).save(d / "ic_launcher.png", format="PNG", optimize=True)
        make_legacy_round(icon_src, legacy_sz).save(d / "ic_launcher_round.png", format="PNG", optimize=True)
        make_adaptive_foreground(icon_src, fg_sz).save(d / "ic_launcher_foreground.png", format="PNG", optimize=True)

    # 4. Android dark splash screens
    for rel, (w, h) in SPLASH_SPECS.items():
        out = res_dir / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        make_splash(icon_src, w, h).save(out, format="PNG", optimize=True)

    print("Generated Play Store assets, favicon, 15 mipmap icons, and 11 dark splash screens!")


if __name__ == "__main__":
    main()
