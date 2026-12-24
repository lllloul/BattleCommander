# 空战指挥官 · BattleCommander

《空战指挥官》是一款支持 AI 人机、局域网 / IPv6 直连与在线对战的跨平台回合制空战策略游戏，提供 **Windows 桌面版** 和 **Android 客户端**。仓库包含客户端源码、网页版构建和 Android 离线安装包。

> **公开仓库范围**：为安全起见，本仓库不包含线上服务器程序、线上服务器地址、账号数据库、部署脚本、运维凭据和签名密钥。公开构建默认不配置任何在线服务器，仍可离线人机对战和使用无需官方服务器的局域网 / IPv6 直连。

## 按需下载

| 你想做什么 | 下载 | 大小 | 说明 |
| --- | --- | ---: | --- |
| Windows 直接玩 | [Windows x64 文件夹版 ZIP](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Windows-x64.zip) | 约 158 MB | 解压后双击文件夹内唯一的 `空战指挥官.exe` |
| Android 直接玩 | [Android 离线 APK](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Android-offline.apk) | 约 10.8 MB | 公开离线 / LAN 版；Android 8.0+ |
| 浏览器离线玩 | [Web 单文件 HTML](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Web-standalone.html) | 约 545 KB | 下载后用浏览器打开，无需安装 |
| 查看本次规则 | [寒潮与天气更新说明](docs/空战指挥官-寒潮与天气更新说明.md) | — | 寒潮、最多两种天气、天气/地形分离、验证摘要 |
| 查看 / 修改源码 | [Source code (zip)](https://github.com/lllloul/BattleCommander/archive/refs/tags/v3.34.4.zip) | — | 或在仓库 Code → Download ZIP |

**完整下载页**：[Releases · v3.34.4](https://github.com/lllloul/BattleCommander/releases/tag/v3.34.4)。所有公开构建均不含线上服务器地址（支持离线人机、局域网 / IPv6 直连）；在线账号与在线匹配需要你自己的兼容服务器。

## 最新变化（v3.34.4 · 2026-12-24 寒潮更新）

> **2026-12-25 重建**：教学关卡（30 步教程、规则卡、提示条与完成页）已支持随界面语言切换——简体中文 / 繁體中文 / English / Русский；英文与俄文为完整译文，不再保留中文原文。本次同时重建了下方全部下载物，版本号仍为 v3.34.4。

### 新天气：寒潮

- 寒潮每方每回合按自己的种子判定，抽中概率 12%（`BG.TERRAIN.coldwaveChance = 0.12`）；若雷暴区与强风带已同时出现，受两种上限限制不再生成，实际出现率约 11%。
- 寒潮形状为**面积严格小于 49 格的矩形**：宽高为任意正整数、面积 1–48 格，不超出地图边界；在所有合法宽高组合中按种子选择，避开静态地形与同回合其他天气，每方每回合最多一片，回合结束消失。
- 寒潮内的单格单位（维修车、防空导弹、防空气球、诱饵）本回合**无法行动且无法发挥作用**：维修车不能移动且不提供 1K 修理支援；防空导弹不拦截、不反击；防空气球不反击并失去非中心保护、可被普通单格命中击毁；诱饵不能移动。多格单位不受影响，效果按当前位置实时判定。
- 可调常量：`BG.TERRAIN.coldwaveChance`、`coldwaveMaxCells`（48）、`maxWeatherTypes`（2）。

### 每回合最多两种天气

- 天气包括：**雷暴区、强风带、寒潮**。沿用双方各自种子，因此上限按**每一方地图**分别计算。
- 每方每回合按「雷暴区 → 强风带 → 寒潮」顺序判定，出现两种后不再生成后续种类；天气之间互不重叠并避开全部静态地形。

### 天气与地形分离

- **地形（静态）**：城市、山地、海洋、森林，按种子整局生成，实线彩边，日志前缀「我方/敌方地形」。
- **天气（动态）**：雷暴区、强风带、寒潮，每回合重判、回合结束消失，棋盘用**虚线彩边**叠加显示（雷暴紫、强风青、寒潮冰白），日志前缀「我方/敌方天气」。
- 地图设置、随机匹配、自定义 PvE 的选项分为「地形」4 项 +「天气」3 项，共 7 项，默认全开、可单独关闭；PvP 消息与随机匹配交集包含 `coldwave`。
- HUD 分组显示地形与当回合天气，并标注「每回合每方最多 2 种」；悬停提示区分地形/天气。内置说明、教学规则卡与简中/英/俄指南同步更新。

### 同步修复：雷暴 / 强风规则真正生效

- 旧版生成天气后从未回填 `sets.thunder` / `sets.wind`，导致区域虽显示，但依赖集合的雷暴 +1K、强风拒止/不可修理/不进反击候选等规则不触发。本次三类天气均写入 `sets`（含 `sets.coldwave`），这些既有文档规则现在会实际生效；部分旧对局的行动费用与合法性会改变。

### 保留的既有内容

- 六项旧地形/天气系统与按模式种子、选项：城市、雷暴区、强风带、山地、海洋、森林；30 步教学与 4 张规则卡；森林上限按面积 64/144/256；战略轰炸机仅攻击区域禁修；管理员查看密码为有意产品需求（仅私有服务端实现，若数据库与密钥同时泄露可还原原密码）；手机触屏单位面板、PvP 45 秒与运输机提示修复保持。
- 详细说明见 [寒潮与天气更新说明](docs/空战指挥官-寒潮与天气更新说明.md) 与 [CHANGELOG.md](CHANGELOG.md)。

## 游戏特点

- **四类静态地形 + 三类动态天气**：地形按种子整局生成；天气每回合最多出现两种，具有独立收费、拒止与寒潮禁用效果。
- **回合制空战策略**：在网格棋盘上编队、布阵、侦察、攻击、反击与支援；包含轰炸机、战斗机、侦察机、预警机、维修车、防空气球、战略轰炸机、防空导弹、诱饵、运输机等兵种。
- **多种对战方式**：AI 人机（4 档难度）、自定义 PvE、随机匹配、在线房间与在线邀请（需兼容服务器），以及无需登录的局域网 / IPv6 邀请口令直连。
- **每张地图独立编队**：26×36 小图、39×54 中图、52×72 大图和自定义 PvE 分别记住我方与 AI 编队，并随账号同步到兼容服务器。
- **完整游戏流程**：编队预算、布阵预览、教学关卡、战报、排行榜、设置与多语言。
- **跨平台**：同一套共享前端用于网页、Electron 桌面与 Capacitor Android。

## 目录结构

```text
.
├─ index.html / game.js / i18n.js / standalone.html  网页版构建
├─ src/                    共享前端源码（规则引擎、界面、样式、多语言）
├─ assets/                 网页版静态资源与音频（多数音频为 CC0）
├─ build_standalone.py     从 src/ 重新生成网页版与单文件 standalone.html
├─ desktop/                Windows Electron 客户端源码（公开版默认不配置在线地址）
├─ mobile/                 Android Capacitor 工程（www/、android/、scripts/）
├─ docs/                   规则与更新说明
├─ release/                公开版 Android 离线 APK 与校验值
├─ windows/                Windows 文件夹版下载说明（完整 ZIP 见 Releases）
└─ CHANGELOG.md            公开版本更新摘要
```

## 快速开始

### 直接玩网页单文件

打开根目录的 `standalone.html` 即可离线玩人机、编队、教程、自定义 PvE 与局域网等内容。

### 重新构建网页版

```bash
python build_standalone.py
```

会生成 / 刷新 `index.html`、`game.js`、`i18n.js`、`standalone.html` 和 `assets/` 下的构建产物。

### Windows 桌面版

```bash
cd desktop
npm install
npm run prepare-app
npm start
```

打包：`npm run dist`（需要 Electron 与 electron-builder，构建前先运行 `npm run prepare-app` 同步 `standalone.html` 与音频）。

公开版桌面客户端默认 **不内置在线服务器地址**。如需连接你自己的兼容服务器，请设置环境变量 `BATTLE_API_BASE=https://your-server.example`（或对应 `http://host:port`）后再启动。局域网 / IPv6 直连由本地 `lan-server.js` 提供，不需要线上服务器。

### Android 客户端

```bash
cd mobile
npm install
python scripts/prepare_www.py
npx cap sync android
cd android
./gradlew assembleRelease
```

公开版制作脚本默认 `BATTLE_API_BASE` 为空（离线 / 局域网版）；需要在线账号时自行设置该环境变量指向你自己的兼容服务器，再重新生成 `www/`。仓库不包含签名密钥或发布签名配置。

`release/BattleCommander-3.34.4-Android-offline.apk` 是已构建的公开离线包（不含线上服务器地址）；安装后可使用人机、局域网 / IPv6 直连和本地功能。

## 说明

- **版本**：当前源码为 3.34.4（2026-12-24 寒潮更新未提升版本号）。具体功能与变更见 [CHANGELOG.md](CHANGELOG.md)。
- **公共构建与服务器**：在线模式需要兼容的服务端；本仓库刻意不提供服务端实现、线上地址和任何运维凭据。源码中出现的 `/api/...` 只是客户端协议路径。
- **音频**：背景音乐与音效素材多为 CC0 1.0，或为本项目原创；逐项来源见 `assets/audio/CREDITS.md`。
- **测试 / 构建日志**：未包含在本仓库中。
- **许可证**：代码按根目录 `LICENSE` 中的 **MIT License** 发布，Copyright (c) 2026 lllloul。第三方依赖和音频素材保留各自许可。
