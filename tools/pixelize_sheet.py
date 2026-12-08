"""
GUNGLOVE Phase 2 Open-Source Pixelizer & 64x64 Sprite Sheet Packer.

Converts a folder of transparent PNG pose renders (from local ComfyUI + Illustrious-XL + IPAdapter + BiRefNet)
into a crisp, shared-palette 64x64 horizontal sprite sheet + JSON manifest under `public/sprites/`,
plus an optional labeled 4x preview grid for visual review.

Usage:
    python tools/pixelize_sheet.py --sprite player --input raw/player --out public/sprites --colors 24 --preview preview.png
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

FRAME_ORDER: list[str] = [
    "idle_a",
    "idle_b",
    "windup",
    "jab",
    "cross",
    "upper",
    "hook",
    "slip",
    "guard",
    "hit",
    "upper_crouch",
    "upper_jump",
    "upper_land",
    "sniper_kneel",
    "hook_left",
    "hook_right",
    "cool_turn",
    "ko_chin_snap",
    "ko_air_up",
    "ko_air_apex",
    "ko_crumple",
    "ko_stagger_l",
    "ko_stagger_r",
    "ko_kneel",
    "ko_frozen",
    "ko_down",
]


def resize_to_canvas(
    img: Image.Image,
    frame_size: int = 64,
    anchor_y: int = 58,
    pose: str = "",
) -> Image.Image:
    rgba = img.convert("RGBA")
    # Clean stray near-transparent noise pixels before bbox
    r, g, b, a = rgba.split()
    a_clean = a.point(lambda v: v if v >= 32 else 0)
    rgba = Image.merge("RGBA", (r, g, b, a_clean))

    bbox = rgba.getbbox()
    if bbox is None:
        return Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))

    cropped = rgba.crop(bbox)
    cw, ch = cropped.size

    # Lying-down KO frame is wide & flat; standing frames fit upright height
    if pose == "ko_down":
        max_w = frame_size - 4
        max_h = round(frame_size * 0.48)
    else:
        max_w = frame_size - 6
        max_h = anchor_y - 4

    scale = min(max_w / cw, max_h / ch)
    tw = max(1, round(cw * scale))
    th = max(1, round(ch * scale))

    # BOX downsampling preserves crisp pixel silhouettes without nearest-neighbor aliasing holes
    resized = cropped.resize((tw, th), Image.Resampling.BOX)
    rr, rg, rb, ra = resized.split()
    a_bin = ra.point(lambda v: 255 if v >= 120 else 0)
    clean = Image.merge("RGBA", (rr, rg, rb, a_bin))

    canvas = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
    ox = (frame_size - tw) // 2
    oy = max(0, anchor_y - th)
    canvas.paste(clean, (ox, oy), clean)
    return canvas


def add_crisp_outline(frame: Image.Image, outline_rgba=(18, 13, 20, 255)) -> Image.Image:
    """Adds a clean 1px dark arcade outline around opaque pixels for high contrast on dark ring canvas."""
    w, h = frame.size
    src = frame.load()
    out = frame.copy()
    dst = out.load()

    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                has_neighbor = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                        has_neighbor = True
                        break
                if has_neighbor:
                    dst[x, y] = outline_rgba
    return out


def quantize_shared_palette(frames: list[Image.Image], max_colors: int = 24) -> list[Image.Image]:
    """Builds ONE shared palette across all frames of a character so colors never flicker across poses."""
    if not frames:
        return frames

    fw, fh = frames[0].size
    strip_rgb = Image.new("RGB", (fw * len(frames), fh), (18, 13, 20))
    masks: list[Image.Image] = []
    for i, fr in enumerate(frames):
        alpha = fr.getchannel("A")
        masks.append(alpha)
        strip_rgb.paste(fr.convert("RGB"), (i * fw, 0), alpha)

    pal_img = strip_rgb.quantize(
        colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    quant_rgb = pal_img.convert("RGB")

    out: list[Image.Image] = []
    for i, alpha in enumerate(masks):
        crop_rgb = quant_rgb.crop((i * fw, 0, (i + 1) * fw, fh))
        r, g, b = crop_rgb.split()
        rebuilt = Image.merge("RGBA", (r, g, b, alpha))
        out.append(add_crisp_outline(rebuilt))
    return out


def save_preview_grid(
    entries: list[tuple[str, Image.Image]],
    preview_path: Path,
    scale: int = 4,
    cols: int = 5,
) -> None:
    fw, fh = entries[0][1].size
    cell_w = fw * scale + 16
    cell_h = fh * scale + 28
    rows = math.ceil(len(entries) / cols)

    grid = Image.new("RGBA", (cols * cell_w + 16, rows * cell_h + 16), (24, 17, 26, 255))
    draw = ImageDraw.Draw(grid)

    for idx, (pose, frame) in enumerate(entries):
        c = idx % cols
        r = idx // cols
        x0 = 8 + c * cell_w
        y0 = 8 + r * cell_h
        # Checkerboard cell background
        draw.rectangle([x0, y0, x0 + fw * scale + 8, y0 + fh * scale + 8], fill=(38, 29, 44, 255), outline=(80, 64, 92, 255))
        up = frame.resize((fw * scale, fh * scale), Image.Resampling.NEAREST)
        grid.paste(up, (x0 + 4, y0 + 4), up)
        draw.text((x0 + 4, y0 + fh * scale + 12), pose, fill=(245, 184, 46, 255))

    preview_path.parent.mkdir(parents=True, exist_ok=True)
    grid.save(preview_path)


def build_sheet(
    sprite_id: str,
    input_dir: Path,
    out_dir: Path,
    frame_size: int = 64,
    anchor_y: int = 58,
    max_colors: int = 24,
    preview_path: Path | None = None,
) -> tuple[Path, Path]:
    raw_entries: list[tuple[str, Image.Image]] = []
    for pose in FRAME_ORDER:
        candidate = input_dir / f"{pose}.png"
        if candidate.exists():
            with Image.open(candidate) as im:
                raw_entries.append((pose, resize_to_canvas(im, frame_size, anchor_y, pose)))

    if not raw_entries:
        raise SystemExit(f"No matching pose PNGs found in {input_dir}")

    quant_frames = quantize_shared_palette([fr for _, fr in raw_entries], max_colors=max_colors)
    final_entries = list(zip([p for p, _ in raw_entries], quant_frames))

    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGBA", (frame_size * len(final_entries), frame_size), (0, 0, 0, 0))
    frames_map: dict[str, int] = {}

    for idx, (pose, frame_img) in enumerate(final_entries):
        sheet.paste(frame_img, (idx * frame_size, 0), frame_img)
        frames_map[pose] = idx

    png_path = out_dir / f"{sprite_id}.png"
    json_path = out_dir / f"{sprite_id}.json"
    sheet.save(png_path)
    json_path.write_text(
        json.dumps(
            {
                "frameWidth": frame_size,
                "frameHeight": frame_size,
                "anchorX": frame_size // 2,
                "anchorY": anchor_y,
                "frames": frames_map,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )

    if preview_path is not None:
        save_preview_grid(final_entries, preview_path)

    return png_path, json_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Pack pose PNGs into a 64x64 GUNGLOVE sprite sheet.")
    parser.add_argument("--sprite", required=True, help="player | rookie | spartan | samurai | philosopher | king")
    parser.add_argument("--input", required=True, type=Path, help="Folder containing <pose>.png files")
    parser.add_argument("--out", default=Path("public/sprites"), type=Path, help="Output directory")
    parser.add_argument("--size", default=64, type=int, help="Frame width/height in pixels (default: 64)")
    parser.add_argument("--anchor-y", default=58, type=int, help="Foot baseline Y inside frame (default: 58)")
    parser.add_argument("--colors", default=24, type=int, help="Max quantized colors (default: 24)")
    parser.add_argument("--preview", default=None, type=Path, help="Optional labeled 4x preview grid PNG path")
    args = parser.parse_args()

    png_path, json_path = build_sheet(
        args.sprite, args.input, args.out, args.size, args.anchor_y, args.colors, args.preview
    )
    print(f"Packed {png_path} and {json_path}")


if __name__ == "__main__":
    main()
