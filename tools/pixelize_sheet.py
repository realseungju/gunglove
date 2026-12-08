"""
GUNGLOVE Phase 2 Open-Source Pixelizer & 64x64 Sprite Sheet Packer.

Converts a folder of transparent PNG pose renders (from local ComfyUI + OpenPose + Pixel Art LoRA)
into a crisp, palette-quantized 64x64 horizontal sprite sheet + JSON manifest under `public/sprites/`.

Usage:
    python tools/pixelize_sheet.py --sprite player --input raw/player --out public/sprites --colors 24

Requirements (install in a local venv via uv):
    pillow, numpy
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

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


def pixelize_frame(
    img: Image.Image,
    frame_size: int = 64,
    anchor_y: int = 58,
    max_colors: int = 24,
) -> Image.Image:
    rgba = img.convert("RGBA")
    bbox = rgba.getbbox()
    if bbox is None:
        return Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))

    cropped = rgba.crop(bbox)
    cw, ch = cropped.size
    max_w = frame_size - 8
    max_h = anchor_y - 4
    scale = min(max_w / cw, max_h / ch)
    tw = max(1, round(cw * scale))
    th = max(1, round(ch * scale))

    # Downsample with nearest-neighbor to keep crisp pixel edges, then alpha-threshold
    resized = cropped.resize((tw, th), Image.Resampling.NEAREST)
    r, g, b, a = resized.split()
    a_bin = a.point(lambda v: 255 if v >= 128 else 0)

    # Palette quantization on RGB channels while preserving binary alpha mask
    rgb_quant = Image.merge("RGB", (r, g, b)).quantize(
        colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).convert("RGB")
    qr, qg, qb = rgb_quant.split()
    clean = Image.merge("RGBA", (qr, qg, qb, a_bin))

    canvas = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
    ox = (frame_size - tw) // 2
    oy = max(0, anchor_y - th)
    canvas.paste(clean, (ox, oy), clean)
    return canvas


def build_sheet(
    sprite_id: str,
    input_dir: Path,
    out_dir: Path,
    frame_size: int = 64,
    anchor_y: int = 58,
    max_colors: int = 24,
) -> tuple[Path, Path]:
    found: list[tuple[str, Image.Image]] = []
    for pose in FRAME_ORDER:
        candidate = input_dir / f"{pose}.png"
        if candidate.exists():
            with Image.open(candidate) as im:
                found.append((pose, pixelize_frame(im, frame_size, anchor_y, max_colors)))

    if not found:
        raise SystemExit(f"No matching pose PNGs found in {input_dir}")

    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGBA", (frame_size * len(found), frame_size), (0, 0, 0, 0))
    frames_map: dict[str, int] = {}

    for idx, (pose, frame_img) in enumerate(found):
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
    return png_path, json_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Pack pose PNGs into a 64x64 GUNGLOVE sprite sheet.")
    parser.add_argument("--sprite", required=True, help="player | rookie | spartan | samurai | philosopher | king")
    parser.add_argument("--input", required=True, type=Path, help="Folder containing <pose>.png files")
    parser.add_argument("--out", default=Path("public/sprites"), type=Path, help="Output directory")
    parser.add_argument("--size", default=64, type=int, help="Frame width/height in pixels (default: 64)")
    parser.add_argument("--anchor-y", default=58, type=int, help="Foot baseline Y inside frame (default: 58)")
    parser.add_argument("--colors", default=24, type=int, help="Max quantized colors (default: 24)")
    args = parser.parse_args()

    png_path, json_path = build_sheet(
        args.sprite, args.input, args.out, args.size, args.anchor_y, args.colors
    )
    print(f"Packed {png_path} and {json_path}")


if __name__ == "__main__":
    main()
