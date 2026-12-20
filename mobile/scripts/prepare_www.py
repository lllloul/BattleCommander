# -*- coding: utf-8 -*-
"""把最新网页版成品复制到 Capacitor webDir，并注入 BattleDesktop 桥配置。

Android 的 Capacitor WebView 由系统 WebView 提供，默认用本地 http://localhost 提供资源。
原网页版本的桌面桥约定（BattleDesktop + 02-account 门禁）可以原样复用；本脚本只注入
apiBase 与版本号，不改动游戏逻辑。运行：python scripts/prepare_www.py
"""
import json
import os
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
GAME = HERE.parent
WWW = HERE / "www"
API = os.environ.get("BATTLE_API_BASE", "").rstrip("/")

www = WWW
www.mkdir(parents=True, exist_ok=True)
html = (GAME / "standalone.html").read_text(encoding="utf-8")
bridge = (
    '<script>window.BattleDesktop={desktop:true,platform:"android",'
    'apiBase:' + json.dumps(API) + ',version:"3.34.0-android"};</script>'
    '<script>(function(){function install(){if(window.BattleLAN)return true;'
    'var C=window.Capacitor;if(!C)return false;'
    'var P=(C.Plugins&&C.Plugins.BattleLAN)||(C.registerPlugin&&C.registerPlugin("BattleLAN"));'
    'if(!P)return false;'
    'window.BattleLAN={available:true,'
    'host:function(){return P.host();},'
    'stop:function(){return P.stop();},'
    'discover:function(room,address){return P.discover({room:String(room==null?"":room),'
    'address:String(address==null?"":address)});}};return true;}'
    'if(!install()){document.addEventListener("DOMContentLoaded",install);'
    'window.addEventListener("load",install);}})();</script>'
    '<style>@media(max-width:900px){#userBar:has(#ubLogin){left:auto!important;'
    'right:10px!important;text-align:right!important}}</style>'
)
if 'window.BattleDesktop={desktop:true,platform:"android"' in html:
    raise SystemExit("game3/standalone.html already contains the Android bridge injection")
if "</head>" not in html:
    raise SystemExit("standalone.html lacks </head>")
html = html.replace("</head>", bridge + "\n</head>", 1)
(www / "index.html").write_text(html, encoding="utf-8", newline="\n")

src_audio = GAME / "assets" / "audio"
dst_audio = www / "assets" / "audio"
if dst_audio.exists():
    shutil.rmtree(dst_audio)
dst_audio.mkdir(parents=True)
for p in sorted(src_audio.glob("*.ogg")):
    shutil.copy2(p, dst_audio / p.name)
shutil.copy2(src_audio / "CREDITS.md", dst_audio / "CREDITS.md")
print("wrote %s (%d bytes), apiBase=%s, audio=%d" % (www / "index.html", len(html.encode("utf-8")), API, len(list(dst_audio.glob("*.ogg")))))
