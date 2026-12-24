# -*- coding: utf-8 -*-
"""空战指挥官构建脚本（3.15 前端拆分部署版）

源码在 src/ 下按功能拆分：
  src/index.template.html   仅 HTML 外壳（占位符 @BUILD:STYLES / @BUILD:SCRIPTS）
  src/styles/*.css          10 个样式模块
  src/engine/*.js           5 个规则引擎模块（同一闭包，构建为一个 engine bundle）
  src/i18n/*.js             6 个多语言模块（同一闭包，构建为一个 i18n bundle；含教学 HUD 补充词）
  src/app/*.js              20 个界面/业务模块（00-state … 17-bootstrap；含 15a 教学语言包）

构建产物：
  index.html                拆分版入口：HTML 外壳 + assets/ 外部 CSS/JS（生产使用）
  assets/styles/*.css       10 个样式文件（逐个独立）
  assets/js/i18n.js         i18n 拼接产物（同一闭包）
  assets/js/engine.js       engine 拼接产物（同一闭包；与 game.js 相同）
  assets/js/app/*.js        20 个功能文件：原 src/app 文件去掉共享外层 IIFE 后按顺序独立加载
  standalone.html           单文件版（CSS + JS 全部内联，供离线双击 / 发送；格式同旧 index.html）
  game.js / i18n.js         兼容产物（Node 测试 require('./game.js')；旧引用）

用法：python build_standalone.py
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
ASSETS = os.path.join(HERE, "assets")


def _read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def _write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def _bundle(subdir, extension):
    d = os.path.join(SRC, subdir)
    names = sorted(n for n in os.listdir(d) if n.endswith(extension))
    assert names, "no files in %s" % d
    parts = []
    for n in names:
        text = _read(os.path.join(d, n)).rstrip("\n")
        parts.append(text)
    return "\n\n".join(parts) + "\n", names


def _split_app_module(name, text):
    """把 src/app/*.js 从「所有文件共用一个外层 IIFE」转换为可逐个 <script> 加载的严格模式脚本。

    00-state.js 的 `(function(){ 'use strict';` 与 17-bootstrap.js 末尾的外层 `})();`
    这对包裹是所有 app 文件共享的；拆成独立文件时去掉这一层，
    每个文件各自 `'use strict';`，顶层声明仍通过全局脚本作用域按顺序共享。
    （其余文件内部的局部 IIFE 不受影响。）
    """
    if name == "00-state.js":
        marker = "(function(){\n'use strict';\n"
        assert marker in text, "00-state wrapper marker changed"
        text = text.replace(marker, "", 1)
    elif name == "17-bootstrap.js":
        stripped = text.rstrip()
        assert stripped.endswith("})();"), "17-bootstrap outer close marker changed"
        text = stripped[:-len("})();")].rstrip() + "\n"
    return "'use strict';\n" + text.lstrip("\n")


def _split_shell(tpl, style_files, script_files):
    css = "\n".join('<link rel="stylesheet" href="assets/styles/%s">' % n for n in style_files)
    app_js = "\n".join('<script src="%s"></script>' % p for p in script_files[2:])
    out = tpl.replace(
        "<!-- @BUILD:STYLES -->",
        "<!-- 样式：src/styles/*.css → assets/styles/*.css（%d 个独立文件） -->\n%s" % (len(style_files), css),
        1,
    )
    out = out.replace(
        "<!-- @BUILD:SCRIPTS -->",
        "<!-- 多语言（同一闭包，构建为 assets/js/i18n.js） -->\n"
        '<script src="assets/js/i18n.js"></script>\n'
        "<!-- 规则引擎（同一闭包，构建为 assets/js/engine.js） -->\n"
        '<script src="assets/js/engine.js"></script>\n'
        "<!-- 界面应用：src/app/*.js → assets/js/app/*.js（%d 个功能文件，按顺序加载） -->\n%s"
        % (len(script_files) - 2, app_js),
        1,
    )
    assert "@BUILD:" not in out
    return out


def main():
    styles, style_files = _bundle("styles", ".css")
    engine, engine_files = _bundle("engine", ".js")
    i18n, i18n_files = _bundle("i18n", ".js")
    app, app_files = _bundle("app", ".js")
    tpl = _read(os.path.join(SRC, "index.template.html"))

    assert tpl.count("<!-- @BUILD:STYLES -->") == 1, "template needs exactly one @BUILD:STYLES marker"
    assert tpl.count("<!-- @BUILD:SCRIPTS -->") == 1, "template needs exactly one @BUILD:SCRIPTS marker"
    for name, text in (("engine", engine), ("i18n", i18n), ("app", app)):
        assert "</script" not in text.lower(), "%s modules must not contain </script>" % name
    assert "</style" not in styles.lower(), "styles must not contain </style>"

    # 1) 单文件版 standalone.html（内容与旧 index.html 完全一致，离线/发送用）
    standalone = tpl.replace(
        "<!-- @BUILD:STYLES -->",
        "<!-- 样式由 src/styles/*.css 构建（%d 个模块） -->\n<style>\n%s</style>" % (len(style_files), styles),
        1,
    )
    scripts = (
        "<!-- ===== 多语言（由 src/i18n 构建，%d 个模块） ===== -->\n<script>\n%s</script>\n"
        "<!-- ===== 规则引擎（由 src/engine 构建，%d 个模块） ===== -->\n<script>\n%s</script>\n"
        "<!-- ===== 界面应用（由 src/app 构建，%d 个模块） ===== -->\n<script>\n%s</script>"
        % (len(i18n_files), i18n, len(engine_files), engine, len(app_files), app)
    )
    standalone = standalone.replace("<!-- @BUILD:SCRIPTS -->", scripts, 1)
    assert "@BUILD:" not in standalone
    assert 'src="assets/' not in standalone and 'href="assets/' not in standalone
    assert "window.BG" in standalone
    _write(os.path.join(HERE, "standalone.html"), standalone)

    # 2) 拆分资产
    for n in style_files:
        _write(os.path.join(ASSETS, "styles", n), _read(os.path.join(SRC, "styles", n)))
    _write(os.path.join(ASSETS, "js", "engine.js"), engine)
    _write(os.path.join(ASSETS, "js", "i18n.js"), i18n)
    app_paths = []
    for n in app_files:
        src_text = _read(os.path.join(SRC, "app", n))
        split_text = _split_app_module(n, src_text)
        _write(os.path.join(ASSETS, "js", "app", n), split_text)
        app_paths.append("assets/js/app/" + n)
    script_files = ["assets/js/i18n.js", "assets/js/engine.js"] + app_paths

    # 3) 拆分版入口 index.html（生产用）
    shell = _split_shell(tpl, style_files, script_files)
    assert 'href="assets/styles/' in shell and 'src="assets/js/app/00-state.js"' in shell
    _write(os.path.join(HERE, "index.html"), shell)

    # 4) 兼容产物（Node 测试 / 旧引用）
    _write(os.path.join(HERE, "game.js"), engine)
    _write(os.path.join(HERE, "i18n.js"), i18n)

    print("generated index.html: %d bytes (split: %d CSS + %d JS files)" % (
        len(shell), len(style_files), len(script_files)))
    print("generated standalone.html: %d bytes (single file)" % len(standalone))
    print("  styles: " + ", ".join(style_files))
    print("  js: assets/js/i18n.js, assets/js/engine.js, " + ", ".join("assets/js/app/" + n for n in app_files))
    print("  also refreshed game.js (%d bytes), i18n.js (%d bytes)" % (len(engine), len(i18n)))


if __name__ == "__main__":
    main()
