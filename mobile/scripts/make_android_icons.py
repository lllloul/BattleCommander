# -*- coding: utf-8 -*-
"""用桌面版同一枚金色战机雷达图标替换 Capacitor 默认 Android 图标。"""
from pathlib import Path
import os
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent.parent
GAME = HERE.parent
RES = HERE / "android" / "app" / "src" / "main" / "res"
SRC = Path(os.environ.get("ANDROID_ICON_SRC", str(GAME / "desktop" / "build" / "icon.png")))
if not SRC.exists():
    raise SystemExit("missing " + str(SRC))
base = Image.open(SRC).convert("RGBA")
density = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for name, px in density.items():
    a = base.resize((px, px), Image.LANCZOS)
    a.save(RES / ("mipmap-" + name) / "ic_launcher.png")
    # 圆形 legacy 图标（启动器通常还会自行裁圆）
    r = base.resize((px, px), Image.LANCZOS)
    mask = Image.new("L", (px * 4, px * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, px * 4 - 1, px * 4 - 1), fill=255)
    mask = mask.resize((px, px), Image.LANCZOS)
    round_im = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    round_im.paste(r, (0, 0), mask)
    round_im.save(RES / ("mipmap-" + name) / "ic_launcher_round.png")
    # Android 8+ adaptive foreground（108dp，图标缩在安全区内）
    fg_px = round(108 * px / 48)
    fg = Image.new("RGBA", (fg_px, fg_px), (0, 0, 0, 0))
    inner = round(fg_px * 0.68)
    icon = base.resize((inner, inner), Image.LANCZOS)
    off = (fg_px - inner) // 2
    fg.paste(icon, (off, off), icon)
    fg.save(RES / ("mipmap-" + name) / "ic_launcher_foreground.png")

bg = RES / "values" / "ic_launcher_background.xml"
if bg.exists():
    bg.write_text("<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<resources>\n    <color name=\"ic_launcher_background\">#07120D</color>\n</resources>\n", encoding="utf-8")
print("wrote Android launcher icons for", ", ".join(density))
