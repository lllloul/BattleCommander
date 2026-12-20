# src/ —— 空战指挥官 3.1 模块化源码

3.1 起，客户端源码按功能拆分到本目录；`python build_standalone.py` 仍生成**单文件** `../index.html`（可离线运行、可直接部署到现有 server.py），并生成 `../game.js`（Node 测试用）与 `../i18n.js`（兼容旧引用）。

## 目录

| 目录 | 文件（按构建顺序） | 内容 |
|---|---|---|
| `index.template.html` | — | 仅 HTML 外壳；`<!-- @BUILD:STYLES -->` 与 `<!-- @BUILD:SCRIPTS -->` 由构建替换 |
| `styles/` | `00-base.css`、`01-crt.css`、`02-guide.css`、`03-fx.css`、`04-mobile.css`、`05-tutorial.css`、`06-themes.css`、`07-settings.css` | 基础变量与页面布局 / CRT 与面板按钮 / 游戏简介 / 动画与音效界面 / 手机适配 / 教学 / 主题配色 / 设置页（含密码眼睛、更换账户、侦察警报日志色） |
| `engine/` | `01-foundation.js`、`02-core.js`、`03-actions.js`、`04-ai.js`、`05-api.js` | 单位/棋盘定义；Game 构造与布阵、范围几何；行动与视角（含 recon 的 `reconwarn` 标记）；AI；API 导出 |
| `i18n/` | `01-languages-en.js`、`02-ru.js`、`03-zh-hant-patterns.js`、`04-runtime.js`、`05-guide.js` | 语言列表与 EN 词典；RU 词典；动态模式/繁中映射；翻译运行时与 DOM 观察；速览与导出 |
| `app/` | `00-state.js` … `16-bootstrap.js`（共 17 个） | 状态与工具、canvas、账号/Store、主页与计时器、编队、大厅、布阵、对局 UI、行动/警报触发、联机、简介、设置、Sfx/FX、浮层、事件、教学、启动 |

`app/` 17 个模块：
`00-state.js`、`01-canvas.js`、`02-account.js`、`03-home-timers.js`、`04-roster.js`、`05-lobby.js`、`06-placement.js`、`07-game-ui.js`、`08-actions.js`、`09-network.js`、`10-guide.js`、`11-settings.js`、`12-sfx-fx.js`、`13-overlays.js`、`14-events.js`、`15-tutorial.js`、`16-bootstrap.js`。

## 重要约定

- `engine/`、`i18n/`、`app/` 三组各自共享**同一个 IIFE/闭包**：每个模块是该 IIFE 内部的代码片段，构建脚本按数字前缀顺序拼接成一段 `<script>`。因此：
  - 不要在每个片段中自行加 `(function(){...})()` 外层（`01-foundation.js`/`01-languages-en.js`/`00-state.js` 分别负责打开 IIFE，最后一个文件负责关闭）；
  - 不要改动文件名数字前缀顺序（新模块请用下一个可用前缀编号）；
  - 模块片段不是独立可执行的 JS 文件，`node --check` 请检查构建产物 `../game.js` / `../i18n.js` / `../index.html` 中的内联脚本；
  - 片段内不要出现 `</script>` 字面量。
- `styles/` 同样是片段：按数字前缀排序后拼成唯一 `<style>`。
- 改完源码后从 `game3/` 运行：
  ```bat
  python build_standalone.py
  ```
  不要手改根目录 `index.html`、`game.js`、`i18n.js`（均为构建生成物）。
- 兼容接口保持不变：`window.BG`、`window.I18N`、`window.__DBG`、`?demo=game`、`file://` 离线运行、`server.py` 单文件静态服务。
- 测试仍跑在构建产物上：`node test_*.js`、`python test_*.py`；`test_engine.js` 等 4 个测试 `require('./game.js')`，构建会同步刷新它。
