# 音频来源与许可（v3.23；v3.25 更新防空警报；v3.34.5 替换为防空导弹升空声）

本目录音频均为 **CC0 1.0（公共领域）** 或本项目原创；可随游戏使用/分发。

## 背景音乐
- `bgm-v7.ogg` — 《钢铁苍穹》v7（真实铜管 + 电流电报版），本项目原创编曲/混音。
  - 铜管与打击乐采样：VSCO 2 CE（Versilian Studios / sgossner，CC0 1.0）https://github.com/sgossner/VSCO-2-CE
  - 编曲/混音来源记录未随本仓库提供。
- `bgm-lowalt-v4.ogg` — **《低空余电》v4**（180 BPM · C 小调 · 120.000 秒无缝循环）；v3.22 起为默认对战音乐，可在设置切换回《钢铁苍穹》或重新选择。
  - 电贝司采样：`ferrosintesis-samples-bass` 0.2.0 / FreePats Clean Electric Bass（Yamaha RBX，Andrea Biasior 录制），CC0 1.0；https://crates.io/crates/ferrosintesis-samples-bass/0.2.0
  - 大提琴采样：VSCO 2 CE cello-ensemble `celens_*`，CC0 1.0；https://github.com/sgossner/VSCO-2-CE
  - 其余电吉他 / 合成器 / 电子鼓 / 电流声 / 电报为原创程序合成；未采样参考曲。
  - 交付物：`低空余电.{wav,flac,ogg,mp3}`（音频源文件不随仓库提供）；来源记录：`贝斯采样来源-CC0.md`、`大提琴采样来源-CC0.md`、`说明-低空余电.md`。

## 爆炸音效（3 个）
- `explosion-1.ogg` ← Kenney **Sci-Fi Sounds** `explosionCrunch_000.ogg`
- `explosion-2.ogg` ← Kenney **Sci-Fi Sounds** `explosionCrunch_003.ogg`
- `explosion-3.ogg` ← Kenney **Sci-Fi Sounds** `lowFrequency_explosion_000.ogg`
- 作者：Kenney（www.kenney.nl）· 许可：CC0 1.0 · 来源：https://opengameart.org/content/sci-fi-sounds （Credit "Kenney.nl" 非强制）
- v3.23：只统一增益重新编码到峰值约 −1.5 dBFS，音色/来源不变。

## 按钮点击音效（2 个）
- `click-1.ogg` ← Kenney **51 UI sound effects (buttons, switches and clicks)** `click3.wav`
- `click-2.ogg` ← 同包 `click1.wav`
- 作者：Kenney（www.kenney.nl）· 许可：CC0 1.0 · 来源：https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks
- v3.23：只统一增益重新编码到峰值约 −1.5 dBFS，音色/来源不变。

## 侦察机侦察音效（v3.22 → v3.23）
- `recon-telegraph.ogg` — 本项目原创合成：720 Hz 电报键控音，Morse **R**（· – ·，65 ms 单位），轻静电噪声、偏左声像与一次短回声，0.78 秒。
- 生成脚本未随仓库提供；用于基础侦察的 `recon`。
- v3.23 `recon-adv.ogg` — 高级侦察未发现目标：Freesound **Morse_Code_Radio_SS_HQ.wav**（SkibkaMusic, #478946, CC0）截取 0–2.95 s。https://freesound.org/people/SkibkaMusic/sounds/478946/
- v3.23 `recon-hit.ogg` — 高级侦察发现未受损目标：同一 Morse 1.70× 加速（更急促），叠加强电流静电 **Electric static interference sound**（dotY21, #347698）与 **Phone Speaker Interference Buzz**（Qvantor, #881765）。https://freesound.org/people/dotY21/sounds/347698/ · https://freesound.org/people/Qvantor/sounds/881765/
- 原 `scan-1.ogg`（OpenGameArt Sonar Ping，Spiceman，CC0 1.0）https://opengameart.org/content/sonar-ping 现在不直接触发，但作为 `awacs-counter.ogg` 的声呐素材（前 0.80 秒）重新加入。

## v3.23 事件音效（全部下载自 Freesound，CC0 1.0）
| 游戏文件 | 触发 | 来源（Freesound） |
| --- | --- | --- |
| `air-raid.ogg`（2.400 秒） | 触发防空导弹拦截（任何一方的新对局日志）；v3.34.5 替换为空防导弹发射/升空声；历史文件名保留兼容 | **Missile**，Jacco18，#428360，CC0 1.0；HQ MP3 原声 4.56676 s，截取 0.000–2.400 s、首尾淡入淡出、峰值归一约 −1.5 dBFS。https://freesound.org/people/Jacco18/sounds/428360/ |
| `gear-clank.ogg` | 修理单位 | **industrial clank sound on the USS North Carolina**，ChrisReierson，#433751。https://freesound.org/people/ChrisReierson/sounds/433751/ |
| `windup.ogg` | 战略轰炸机加速（上发条） | **windingOldAlarmClock.wav**，tenkism，#414260，截取 0.25–1.75 s。https://freesound.org/people/tenkism/sounds/414260/ |
| `tractor.ogg` | 我方单位移动（维修车/诱饵） | **tractor idling**，videog，#149193，截取 1.0–2.5 s。https://freesound.org/people/videog/sounds/149193/ |
| `current-jam.ogg` | 我方预警机部署干扰区域 | **Electric static interference sound**，dotY21，#347698，截取 2.0 s。https://freesound.org/people/dotY21/sounds/347698/ |
| `balloon-explosion.ogg` | 防空气球被触发（双方日志） | **Balloon_Exploding (with room reverberation).wav**，KaleidacousticsAudio，#627180，截取 1.1–2.1 s。https://freesound.org/people/KaleidacousticsAudio/sounds/627180/ |
| `awacs-counter.ogg` | 预警机反击实际执行（双方日志） | 先把旧 `scan-1.ogg`（Sonar Ping）前 0.80 s 放前面，再接 Kenney `explosion-2.ogg`；见上。 |
| `strat-attack.ogg` | 战略轰炸机攻击 / 自杀式攻击 | **Whoosh_Passby_Jet_Long_Stereo.wav**，Nox_Sound，#623015（2.25–3.80 s）在前，Kenney `explosion-2.ogg` 后接入并重叠。https://freesound.org/people/Nox_Sound/sounds/623015/ |

全部 Freesound 素材从搜索页的 **Creative Commons 0** 过滤器取得，逐个打开声音页确认 CC0 1.0（2026-12-19 采集）。

v3.25 历史记录：`air-raid.ogg` 曾由 Qvantor 的 #882919（Air Raid Siren）替换旧警报；该警报在 v3.34.5（2026-12-25）已退役，不再作为当前游戏音效。原始预览归档于素材库。

## 统一音量（v3.23）
- 所有 `Sfx.samples` 采样（旧的爆炸/点击/基础电报 + 上述新音效）都归一到 **峰值约 −1.5 dBFS（0.84）**；`bgm/sfx_v323_manifest.json` 记录逐文件时长/峰值/RMS。
- `Sfx.sampleGain` 改为统一常量 **0.80**（旧版为 attack 0.85 / recon 0.62 / click 0.42 三档）；每次播放 `audio.volume = 设置中的音效音量% × 0.80`。设置中不新增任何音效独立音量，仍由同一「音效音量」滑块控制全部音效。

## 说明
- 原游戏内合成音效仍保留：当某采样加载失败时会自动退回原 WebAudio 合成音；其它音效（命中/开始/结束等）未改声音。
- 按钮点击采样优先于原来的合成 click；爆炸用于 `attack`（轰炸/攻击）；基础侦察用 `recon-telegraph.ogg`，高级侦察用 `recon-adv.ogg` / `recon-hit.ogg`。
- v3.23 新音效的触发点：`player move/repair/speedup/jam` 在成功行动的本地路径播放；导弹/气球/预警机反击由 `src/app/12-sfx-fx.js` 的 `sfxFromViewLog()` 从新对局日志识别后播放（房主/客机都走同一函数）。

## v3.34.5 热更新（2026-12-25）：防空导弹拦截音效替换

- `air-raid.ogg` 现为**防空导弹发射/升空声**，不再是防空警报。为兼容历史文件名与触发标识，文件名保留 `air-raid.ogg`；触发逻辑不变：新对局日志出现 `防空导弹拦截` 时播放一次。
- 新来源：Freesound **Missile**，作者 **Jacco18**，声音编号 **#428360**，许可 **CC0 1.0 Universal（公共领域贡献）**。声音页说明：Sound of a missile launching up in the air。https://freesound.org/people/Jacco18/sounds/428360/
- 下载：Freesound 提供的 HQ MP3 预览，44.1 kHz 立体声，原始 4.56676 s；原始文件及 SHA-256 归档于 `06-素材库/音频/防空导弹音效/`。
- 本游戏内剪辑：截取 0.000–2.400 s；起始 4 ms 淡入防咔哒；1.55–2.400 s 余弦淡出；按峰值归一到约 −1.5 dBFS（0.843，沿用 v3.23 峰值基准）；重新编码为 Ogg Vorbis 44.1 kHz 立体声；未叠加其他采样、未使用均衡或降噪。成品时长 2.400 s，56,230 字节，SHA-256 `34681435f20b2fbdc4c432ab8f0b789193188ae11a00bd6a90fe22ad12cadf11`。
- 前防空警报：Qvantor **Air Raid Siren** #882919（v3.25–v3.34.4）不再用于当前游戏，原件仅留作素材库历史归档；其 CC0 1.0 来源记录保留于下方历史说明。
- 2026-12-25 起所有活动源码/网页/桌面/单HTML/极昼整合版/无服务器版缓存参数由 `v=325` 更新为 `v=3345`。
