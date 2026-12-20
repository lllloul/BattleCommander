# -*- coding: utf-8 -*-
"""把当前网页构建同步进 Electron 应用的静态资源目录。

运行： python prepare_app.py
来源： 上级目录的 standalone.html（CSS/JS 已内联）和 assets/audio/*.ogg。
只复制离线版需要的音频；Online/PvP 的 server.py 不打包进客户端。
"""
from pathlib import Path
import shutil

HERE = Path(__file__).resolve().parent
GAME = HERE.parent

shutil.copy2(GAME / 'standalone.html', HERE / 'standalone.html')
src_audio = GAME / 'assets' / 'audio'
dst_audio = HERE / 'assets' / 'audio'
dst_audio.mkdir(parents=True, exist_ok=True)
files = sorted(src_audio.glob('*.ogg'))
for p in files:
    shutil.copy2(p, dst_audio / p.name)
shutil.copy2(src_audio / 'CREDITS.md', dst_audio / 'CREDITS.md')
print('copied standalone.html and %d OGG files to %s' % (len(files), dst_audio))
