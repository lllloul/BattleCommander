# -*- coding: utf-8 -*-
"""生成空战指挥官图标：墨绿棋盘上的游戏内绿色轰炸机（11 格 + 3 个黄色核心点）。

形状、配色直接取自 src/engine/01-foundation.js 的 bomber 单位定义与 07-game-ui.js 的格点画法。
桌面 icon.ico / icon.png 与 Android 的 mipmap launcher 图标都由它生成。
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
OUT = HERE / 'build'
OUT.mkdir(parents=True, exist_ok=True)
S = 4
N = 256 * S
img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

def sc(v):
    return int(round(v * S))

# 圆角墨绿底 / 外框——沿用上一版图标的深色军事绿风格
d.rounded_rectangle((sc(6), sc(6), sc(250), sc(250)), radius=sc(42),
                    fill=(7, 18, 13, 255), outline=(63, 138, 91, 255), width=sc(5))

# 5×5 棋盘（正好对齐轰炸机的格点），像游戏里截取出来的一小块战场
CELL = 36
LEFT = 38
TOP = 38
for k in range(6):
    p = sc(LEFT + k * CELL)
    d.line((p, sc(TOP), p, sc(TOP + 5 * CELL)), fill=(25, 58, 39, 255), width=sc(1))
    d.line((sc(LEFT), p, sc(LEFT + 5 * CELL), p), fill=(25, 58, 39, 255), width=sc(1))
d.rectangle((sc(LEFT), sc(TOP), sc(LEFT + 5 * CELL), sc(TOP + 5 * CELL)),
            outline=(70, 84, 60, 255), width=sc(2))

# 游戏内 bomber 单位的 11 个格子（[dx, dy, 是否核心]）。
# 取自 01-foundation.js: 机头单格 + 5 格机翼 + 机身三格 + 三格尾翼。
bomber_cells = [
    (0, -1, False),
    (-2, 0, False), (-1, 0, False), (0, 0, True), (1, 0, False), (2, 0, False),
    (0, 1, True), (0, 2, True),
    (-1, 3, False), (0, 3, False), (1, 3, False),
]
def box(dx, dy):
    x = LEFT + (dx + 2) * CELL
    y = TOP + (dy + 1) * CELL
    return (sc(x) + S, sc(y) + S, sc(x + CELL) - S, sc(y + CELL) - S)

# 轻微外发光，让小尺寸下也能从背景里认出轰炸机
glow = Image.new('RGBA', (N, N), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for dx, dy, _ in bomber_cells:
    gd.rounded_rectangle(box(dx, dy), radius=sc(5), fill=(111, 174, 82, 75))
img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(sc(5))))
d = ImageDraw.Draw(img)

# 与游戏 drawOwn 相同的格点：绿色方块留 2px 格缝，核心格叠黄色点
for dx, dy, core in bomber_cells:
    d.rounded_rectangle(box(dx, dy), radius=sc(3), fill=(111, 174, 82, 255))
    if core:
        cx = LEFT + (dx + 2) * CELL + CELL / 2
        cy = TOP + (dy + 1) * CELL + CELL / 2
        r = CELL * 0.115
        d.ellipse((sc(cx - r), sc(cy - r), sc(cx + r), sc(cy + r)), fill=(255, 210, 74, 255))

img = img.resize((256, 256), Image.Resampling.LANCZOS)
img.save(OUT / 'icon.png')
img.save(OUT / 'icon.ico', format='ICO', sizes=[(16, 16), (24, 24), (32, 32), (48, 48),
                                                (64, 64), (128, 128), (256, 256)])
print('wrote', OUT / 'icon.ico')
