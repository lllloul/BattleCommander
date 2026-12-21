# 空战指挥官 · BattleCommander

《空战指挥官》是一款支持 AI 人机、局域网 / IPv6 直连与在线对战的跨平台回合制空战策略游戏，提供 **Windows 桌面版** 和 **Android 客户端**。仓库包含客户端源码、网页版构建和 Android 离线安装包。

> **公开仓库范围**：为安全起见，本仓库不包含线上服务器程序、线上服务器地址、账号数据库、部署脚本、运维凭据和签名密钥。公开构建默认不配置任何在线服务器，仍可离线人机对战和使用无需官方服务器的局域网 / IPv6 直连。

## 按需下载

| 你想做什么 | 下载 | 大小 | 说明 |
| --- | --- | ---: | --- |
| Windows 直接玩 | [Windows x64 文件夹版 ZIP](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Windows-x64.zip) | 约 170 MB | 解压后双击文件夹内唯一的 `空战指挥官.exe` |
| Android 直接玩 | [Android 离线 APK](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Android-offline.apk) | 约 10.8 MB | 公开离线 / LAN 版；Android 8.0+ |
| 浏览器离线玩 | [Web 单文件 HTML](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Web-standalone.html) | 约 530 KB | 下载后用浏览器打开，无需安装 |
| 查看本版更新 | [地形与天气更新说明 PDF](https://github.com/lllloul/BattleCommander/releases/download/v3.34.4/BattleCommander-3.34.4-Terrain-Weather-Update.pdf) | 约 0.9 MB | 7 页：六类地形、天气、森林、教学与验证 |
| 查看 / 修改源码 | [Source code (zip)](https://github.com/lllloul/BattleCommander/archive/refs/tags/v3.34.4.zip) | — | 或在仓库 Code → Download ZIP |

**完整下载页**：[Releases · v3.34.4](https://github.com/lllloul/BattleCommander/releases/tag/v3.34.4)。所有公开构建均不含线上服务器地址（支持离线人机、局域网 / IPv6 直连）；在线账号与在线匹配需要你自己的兼容服务器。Windows 完整文件夹 ZIP 约 170MB，因此通过 Releases 附件发布。

## 最新变化（v3.34.4）

### 地形与天气扩展（2026-12-22 同步更新）

- **六类可选地形**：城市、雷暴区、强风带、山地、海洋、森林。每方按自己的种子确定性生成；棋盘只画每个地形格的彩色边框（灰/紫/青/赭/蓝/绿），不填色、不写文字。
- **天气与城市**：雷暴区每回合 35% 概率 3×3（攻击 +1K、区内飞机行动 +1K，可叠加）；强风带每回合 15% 概率 1×6（范围含其的整次攻击/侦察拒绝、区内飞机不可行动/被修理/反击）；城市 2×2 不可部署，攻击范围含城市 → 攻击者下个自己的回合 K−1（同回合累计）。
- **山地 / 海洋 / 森林**：山地只能部署单格单位且只有战斗机可攻击；海洋禁止维修车/诱饵部署，攻击有 3% 整次失效、机体大部分在海上的单位每轮 3% 概率随机 1 个无法行动；森林内受伤的格本轮 + 下一整轮不可被侦察确认；攻击含森林时整次 1/3 触发四向扩散，每相邻格独立 1/3 受普通命中伤害，被炸森林下一回合开始消失。
- **按模式的种子与地形选项**：普通人机只能输入我方种子、AI 种子系统随机不可设、选项跟随玩家；自定义 PvE 双方种子和双方地形选项均可分别设置；房间 PvP 每人输入自己的种子、选项跟随房主并由房主同步给客机只读显示；随机匹配双方种子随机、匹配前各自选选项、只生效双方都勾选的重叠部分（交集）。
- **教学补全**：教学由 26 步扩展为 30 步，新增 4 张宽版规则卡（种子/开关、天气与城市、山地/海洋/森林、维修车/防空气球/自杀式攻击/战斗机立即确认）。
- **规则修正**：战略轰炸机普通攻击后，仅被攻击区域在防守方下一回合内无法修理，其他区域可正常修理；海洋提示统一为“机体大部分在海上的单位可能无法行动”。
- **森林最大格数随地图面积等比**：26×36 上限 64 格、39×54 上限 144 格、52×72 上限 256 格（其他尺寸按 round(64×面积/(26×36))）；标准图从 32 格起随机，1–3 个四向连通大块、每块 ≥4 格不变。
- 完整说明见 [地形与天气更新 PDF](docs/空战指挥官-地形与天气更新说明.pdf)（同一文件也在 Release 附件提供）。

- **按用户要求恢复管理员查看玩家密码**：管理员列表重新显示玩家密码明文，更改玩家弹窗显示当前密码（仅管理员登录会话可调用）；服务端会保存加密副本，并在登录/改密/管理员重置密码时更新。此功能属于有意的产品需求，会降低密码存储安全性：若服务器数据库与密钥同时泄露，可还原原密码。仓库不包含服务端实现，公开构建默认不连接任何在线服务器。
- **手机对战选择单位触屏面板**：原手机端原生 `<select>` 下拉在部分 Android WebView 中无法稳定触摸滑动；现改为「选择单位」大按钮 + 可上下滑动的底部单位面板（当前项高亮、关闭/点背景关闭、选择后自动切敌我标签）。
- **PvP 每回合 45 秒**：桌面与手机统一为 45 秒；选机/布阵计时、超时自动结束/放弃反击/跳过运输机等逻辑不变。AI、自定义 PvE 与教学不计时。
- **运输机放置提示不再遮挡棋盘**：普通对局把 fixed `#bar2` 提示移入顶部栏 `#tpTip`，并调整渲染顺序，桌面与手机棋盘和顶部操作栏均保持可点。
- **其他安全措施**：登录失败按 IP+用户名指数退避、认证/管理接口限速、SSH仅密钥、UFW、fail2ban 等仍保留；不限制常见弱密码。v3.34.1曾移除管理员查看密码功能，v3.34.4按明确需求撤销，详见 [CHANGELOG.md](CHANGELOG.md)。
- 详细更新见 [CHANGELOG.md](CHANGELOG.md)。

## 游戏特点

- **六类地形与天气**：城市、雷暴区、强风带、山地、海洋、森林，按种子确定性生成，带有独立效果与按模式的种子/选项规则。
- **回合制空战策略**：在网格棋盘上编队、布阵、侦察、攻击、反击与支援；包含轰炸机、战斗机、侦察机、预警机、维修车、防空气球、战略轰炸机、防空导弹、诱饵等兵种。
- **多种对战方式**：AI 人机（4 档难度）、随机匹配、好友邀请、在线房间，以及无需登录的局域网 / IPv6 邀请口令直连。
- **每张地图独立编队**：26×36 小图、39×54 中图、52×72 大图和自定义 PvE 分别记住我方与 AI 编队，并随账号同步。
- **完整游戏流程**：编队预算、布阵预览、教学关卡、战报、排行榜、聊天 / 好友、设置与多语言。
- **跨平台**：同一套共享前端用于网页、Electron 桌面与 Capacitor Android。

## 目录结构

```text
.
├─ index.html / game.js / i18n.js / standalone.html  网页版构建
├─ src/                    共享前端源码（规则引擎、界面、样式、多语言）
├─ assets/                 网页版静态资源与音频（多数音频为 CC0）
├─ build_standalone.py     从 src/ 重新生成网页版与单文件 standalone.html
├─ desktop/                Windows Electron 客户端源码（package.json、main.js、preload.js、lan-server.js 等）
├─ mobile/                 Android Capacitor 工程（www/、android/、scripts/）
├─ release/                公开版 Android APK 与校验值
├─ windows/                Windows 文件夹版下载说明（完整 ZIP 见 Releases）
└─ CHANGELOG.md            公开版本更新摘要
```

## 快速开始

### 直接玩网页单文件

打开根目录的 `standalone.html` 即可离线玩人机、编队、教程等内容。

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

- **版本**：当前源码为 3.34.4。具体功能与变更见 [CHANGELOG.md](CHANGELOG.md)。
- **公共构建与服务器**：在线模式需要兼容的服务端；本仓库刻意不提供服务端实现、线上地址和任何运维凭据。源码中出现的 `/api/...` 只是客户端协议路径。
- **音频**：背景音乐与音效素材多为 CC0 1.0，或为本项目原创；逐项来源见 `assets/audio/CREDITS.md`。
- **测试 / 构建日志**：未包含在本仓库中。
- **许可证**：代码按根目录 `LICENSE` 中的 **MIT License** 发布，Copyright (c) 2026 lllloul。第三方依赖和音频素材保留各自许可。
