/* ===== src/i18n/01-languages-en.js · 语言列表 LANGS、English 词典 ===== */
/* 空战指挥官 i18n：简体中文 / 繁體中文 / English / Русский
   默认语言为简体中文；繁體中文用字级转换（覆盖全部界面、指南、教学与战报），
   English / Русский 使用界面词典 + 动态文本模式；长文规则提供本地化速览，30 步教学由 app/15a-tutorial-i18n.js 提供完整本地化。 */
(function () {
  'use strict';
  var LANGS = [
    { code: 'zh-Hans', native: '简体中文', html: 'zh-CN' },
    { code: 'zh-Hant', native: '繁體中文', html: 'zh-Hant' },
    { code: 'en', native: 'English', html: 'en' },
    { code: 'ru', native: 'Русский', html: 'ru' }
  ];

  var EN = {
    '空战指挥官': 'Air Combat Commander',
    '用户名': 'Username', '密码': 'Password', '进入': 'Enter',
'首次登录会自动注册；之后请用同一密码': 'First login creates an account; use the same password afterwards.',
      '登录': 'Log in', '未登录 · 点击登录后联机': 'Not logged in · Click to log in for online play',
      '登录在线账号后可使用联机对战、在线玩家、排行榜与管理员功能': 'Log in with an online account to use online battles, the online player list, the leaderboard and admin features.',
      '请先登录在线账号后再创建房间': 'Please log in to an online account before creating a room.', '请先登录在线账号后再加入房间': 'Please log in to an online account before joining a room.',
      '请先登录在线账号后再随机匹配': 'Please log in to an online account before matchmaking.', '请先登录在线账号后查看排行榜': 'Please log in to an online account to view the leaderboard.',
      '请先登录在线账号后查看在线玩家': 'Please log in to an online account to view online players.', '请先登录管理员账号后查看管理员列表': 'Please log in to an admin account to view the admin list.',
      '请先登录在线账号': 'Please log in to an online account first.', '登录失败：无法连接服务器，请检查网络后重试': 'Login failed: cannot reach the server. Check your connection and try again.',
      '游客模式：本局不计入账号积分与战绩': 'Guest mode: this match does not count toward account points or records.',
    '用户名需 1–16 个字符': 'Username must be 1–16 characters.',
    '请输入密码': 'Please enter a password.', '登录中…': 'Logging in…',
    '密码错误': 'Wrong password.', '该账号已在另一个页面登录': 'This account is already logged in on another page.',
    '登录失败：请确认已运行 server.py，并用 http://电脑IP:8000 打开': 'Login failed: make sure server.py is running and open http://PC-IP:8000',
    '当前在线：-- 人': 'Online now: --', '人机对战': 'AI Battle', '自定义 PvE': 'Custom PvE',
    '随机匹配': 'Random Match', '创建房间': 'Create Room', '加入房间': 'Join Room',
    '局域网联机': 'LAN Play', '局域网联机（无需登录）': 'LAN Play (No Login)',
    '未登录 · 在线对战请先登录 · 局域网可直接联机': 'Not logged in · Log in for online play · LAN Play needs no login',
    '局域网创建房间 · 选择地图': 'Create LAN Room · Choose Map',
    '创建局域网房间': 'Create LAN Room', '加入局域网房间': 'Join LAN Room',
    '房主地址（可选）：': 'Host address (optional):',
    '自动发现失败时填，如 192.168.1.20:54321': 'Only if auto-discovery fails, e.g. 192.168.1.20:54321',
    '局域网对战 · 不计入账号积分与战绩': 'LAN match · Not counted toward account points or records',
    '请输入 4 位房间号': 'Enter the 4-digit room code',
    '正在开启局域网房间…': 'Starting LAN room…',
    '正在局域网中查找房间': 'Searching the LAN for room',
    '需要允许“附近设备/本地网络”权限才能局域网联机；请在系统权限弹窗中点允许，或到系统设置→应用→空战指挥官→权限中开启后重试': 'Allow Nearby devices / Local network access to play on LAN. Tap Allow in the system prompt, or enable it in Settings → Apps → 空战指挥官 → Permissions and retry.',
    '排行榜': 'Leaderboard', '游戏简介': 'Game Guide', '教学关卡': 'Tutorial', '设置': 'Settings',
    '返回主页': 'Back to Home', '返回主页面': 'Back to Home', '游戏简介 · 规则 · 单位': 'Game Guide · Rules · Units',
    '软件开发者：': 'Software Developer: ', '软件开发者': 'Software Developer', '制作人：': 'Producers: ', '特别鸣谢：': 'Special Thanks: ', '制作人': 'Producers', '特别鸣谢': 'Special Thanks', '测试': 'Testing', '宣发': 'Promotion',
    '人机对战 · 选择地图': 'AI Battle · Choose Map', '选择难度': 'Choose Difficulty', '人机对战 · 选择难度': 'AI Battle · Choose Difficulty',
    '自定义 PvE · 设置': 'Custom PvE · Setup', '随机匹配 · 选择地图': 'Random Match · Choose Map',
    '创建房间 · 选择地图': 'Create Room · Choose Map', '加入房间': 'Join Room',
    '房间号': 'Room code', '进入房间': 'Enter Room', '开始编队': 'Start Roster',
    '小图 26×36': 'Small 26×36', '中图 39×54': 'Medium 39×54', '大图 52×72': 'Large 52×72',
    '编队预算 $450 · 节奏快': 'Budget $450 · Fast pace', '编队预算 $600 · 节奏均衡': 'Budget $600 · Balanced', '编队预算 $750 · 侦察价值高': 'Budget $750 · Recon matters',
    '简单': 'Easy', '普通': 'Normal', '困难': 'Hard', '地狱（透视）': 'Hell (clairvoyant)',
    '侦察与攻击较随意，胜 +10 / 负 -8': 'Carefree scouting and attacks · win +10 / lose −8',
    '会侦察、利用已确认的命中，胜 +20 / 负 -5': 'Scouts and uses confirmed hits · win +20 / lose −5',
    '更积极侦察，优先攻击已确认 / 残血目标，胜 +35 / 负 -3': 'Active scouting; prefers confirmed / low-HP targets · win +35 / lose −3',
    '直接看到你的全部单位，胜 +60 / 负 -2': 'Sees all your units · win +60 / lose −2',
    '地图宽': 'Map width', '地图高': 'Map height', '编队总价上限': 'Squad budget cap', 'AI 难度': 'AI difficulty',
    '玩家编队至少 4 架、含 1 轰炸机 + 1 侦察机；双方总价均不得超过上限；不限制 AI 总价差；不计 AI 积分、不计 AI 场数、不上榜。': 'Each squad needs ≥4 units incl. 1 bomber + 1 recon; both stay within the cap; no AI budget-gap limit; no AI points, games or leaderboard.',
    '我方编队': 'My Squad', 'AI 编队': 'AI Squad', '我方': 'Mine', '敌方': 'Enemy',
    '编队教学': 'Squad Tutorial', '布阵教学': 'Deploy Tutorial', '退出教学': 'Exit Tutorial',
    '一键重置': 'Reset Squad', '布阵': 'Deploy', '已放': 'Placed', '剩余': 'left', '请选择单位': 'Choose unit',
    '选择单位': 'Choose unit', '撤销': 'Undo', '旋转': 'Rotate', '随机': 'Random', '重来': 'Restart', '确认': 'Confirm', '取消': 'Cancel',
    '取消放置': 'Remove', '已放置': 'Placed', '全部单位已放置': 'All units placed', '返回': 'Back',
    '轰炸机': 'Bomber', '战斗机': 'Fighter', '侦察机': 'Recon', '预警机': 'AWACS', '战略轰炸机': 'Strategic Bomber',
    '防空导弹': 'SAM', '诱饵': 'Decoy', '维修车': 'Repair Truck', '防空气球': 'Barrage Balloon', '运输机': 'Transport',
    '你的回合': 'Your Turn', '对方回合': 'Enemy Turn', '等待对方…': 'Waiting for opponent…', '结束回合': 'End Turn', '投降': 'Surrender',
    '音效:开': 'Sound: On', '音效:关': 'Sound: Off', '选择单位': 'Select unit', '方向': 'Direction', '侦察': 'Recon', '修理': 'Repair', '修理 1K': 'Repair 1K',
    '加速': 'Boost', '干扰': 'Jam', '放弃': 'Skip', '继续': 'Continue', '确定': 'OK', '关闭': 'Close',
    '对战': 'Battle', '返回主页': 'Back to Home', '返回设置': 'Back to settings',
    'AI 等待': 'AI wait', 'AI 等待已开启：AI 每次行动等待 0–2 秒': 'AI wait enabled: AI pauses 0–2 s per action.',
    'AI 等待已关闭': 'AI wait disabled.',
    '开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭保持原快速节奏；选择按账户保存。': 'When on, the AI waits 0–2 s before each action in its turn (0–1 s more likely); off keeps the fast pace. Saved to your account.',
    '设置与账户': 'Settings & Account', '语言': 'Language', '语言 / Language': 'Language / Язык',
    '界面语言：选择后立即生效，并保存到账户。': 'Interface language: applies immediately and is saved to your account.',
    '主题颜色': 'Theme color', '主题': 'Theme', '经典军绿（默认）': 'Green (default)', '深海蓝': 'Ocean Blue',
    '暗夜紫': 'Violet', '熔岩橙': 'Ember', '赤焰红': 'Crimson',
    '主题会改变背景、面板、按钮与棋盘颜色，并随账户保存。': 'Theme changes backgrounds, panels, buttons and boards; saved to your account.',
    '音效': 'Sound', '音效音量': 'Sound volume', '试听音效': 'Test sound', '静音': 'Muted',
    '背景音乐': 'Background music', '背景音乐音量': 'Music volume',
    '主页与对局中循环播放背景音乐《钢铁苍穹》': 'Loop the background music "Steel Sky" on the home screen and in battles',
    '开启背景音乐（关闭后所有页面静音）': 'Enable background music (all screens are silent when off)',
    '对战音乐': 'Battle music', '《低空余电》': 'Low-Altitude Residual Current', '《钢铁苍穹》（原曲）': 'Steel Sky (original)',
    '进入布阵、对战与战后画面时播放所选曲目；主页、大厅、选机与其他页面仍播放《钢铁苍穹》。选择保存在本设备；一键重置恢复《低空余电》。': 'The selected track plays during placement, battle and post-battle screens. Home, lobby, roster and other screens still play "Steel Sky". The choice is saved on this device; Reset restores "Low-Altitude Residual Current".',
    '背景音乐音量与开关保存在本设备（不影响音效音量）；「一键重置设置」会恢复默认（开启 / 55%）。': 'Music volume and on/off are saved on this device (independent of sound effects). "Reset all settings" restores on / 55%.',
    '拖动滑块调整音量（0 = 静音）；游戏内「音效」按钮也可快速开关。': 'Drag to adjust volume (0 = mute). The in-game Sound button also toggles mute quickly.',
    '开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭保持快速节奏。': 'When on, the AI waits 0–2 s before each action in its turn (0–1 s more likely). Off keeps the fast pace.',
    '人机对战地图界面也有同一开关，两处同步并保存在账户中。': 'The AI map screen has the same switch; both stay in sync and are saved to your account.',
    '重置': 'Reset', '一键重置设置': 'Reset all settings',
    '将语言、主题、音效音量与 AI 等待恢复为默认值（不影响战绩、密码与账号）。': 'Restores language, theme, volume and AI wait to defaults (stats, password and account are untouched).',
    '已恢复默认设置': 'Settings restored to defaults.', '已恢复默认设置。': 'Settings restored to defaults.',
    '账户': 'Account', '当前账户': 'Current account', '注销账户': 'Log out of account',
    '注销后需要重新输入用户名和密码才能登录；账户数据与设置仍然保留。': 'After logging out you must enter your username and password again; account data and settings are kept.',
    '注销账户（需验证密码，两次确认）': 'Log out (password + two confirmations)',
    '请输入当前账户的密码': 'Enter your current password', '密码错误，无法注销': 'Wrong password. Cannot log out.',
    '验证中…': 'Verifying…', '下一步': 'Next', '第一次确认：确定要注销账户吗？': 'First confirmation: log out of this account?',
    '第二次确认：立即注销并退出登录？': 'Second confirmation: log out and exit now?', '确认注销': 'Confirm log out',
    '注销成功': 'Logged out.', '设置已保存': 'Settings saved.', '保存失败，请稍后再试': 'Save failed. Try again later.',
    '返回主页并保持登录': 'Back to home (stay signed in)', '取消注销': 'Cancel log out',
    '账号：': 'Account: ', 'AI 积分': 'AI Score', 'PvP': 'PvP', '场': ' games',
    '语言已切换': 'Language switched.', '主题已切换': 'Theme switched.', '音量已调整': 'Volume updated.',
    '按账户保存，下次登录自动加载。': 'Saved to your account and loaded on next login.',
    '当前设置': 'Current settings', '默认': 'Default', '是': 'On', '否': 'Off',
    '我要注销账户': 'Log out', '返回（不注销）': 'Back (stay signed in)', '继续注销': 'Continue log out',
    '正在保存…': 'Saving…', '已保存': 'Saved', '未保存': 'Not saved',
    '我的账户': 'My account', '设置保存在账户中，下次登录自动加载。': 'Settings are saved in your account and load automatically next time.',
    '打开设置': 'Open settings', '更改语言、主题、音量、AI 等待或注销账户。': 'Change language, theme, volume, AI wait, or log out.',
    '战斗中音效开关': 'In-game sound toggle', '音量': 'Volume', '试听': 'Test',
    '关闭设置': 'Close settings', '完成': 'Done',
    '英文 / 俄文规则速览': 'Rules overview (English / Russian)',
    'AI 积分': 'AI Score', '玩家': 'Player', '在线': 'Online',
    '注销账户：密码验证 → 第一次确认 → 第二次确认': 'Log out: password → first confirmation → second confirmation',
    '验证失败，请稍后再试': 'Verification failed. Try again later.',
    '修改密码': 'Change password', '无需输入原密码；输入两遍新密码确认。修改后下次登录请使用新密码。': 'No current password needed; enter the new password twice. Use the new password at your next login.',
    '新密码': 'New password', '再次输入新密码': 'Confirm new password', '确认修改密码': 'Change password', '修改中…': 'Changing…',
    '显示': 'Show', '隐藏': 'Hide', '显示密码': 'Show password', '隐藏密码': 'Hide password',
    '请输入新密码': 'Enter a new password.', '请再次输入新密码': 'Enter the new password again.',
    '两次输入的新密码不一致': 'The two passwords do not match.', '新密码不能超过 32 个字符': 'New password must be at most 32 characters.',
    '密码修改成功': 'Password changed.', '登录已失效，请重新登录后再修改密码': 'Session expired. Log in again to change your password.',
    '修改失败，请稍后再试': 'Change failed. Try again later.', '更换账户': 'Switch Account',
    '布阵（积分对局）': 'Deploy (Ranked)', '布阵（自定义 PvE）': 'Deploy (Custom PvE)', '布阵（练习模式）': 'Deploy (Practice)',
    '结束': 'Finished', '预警机反击': 'AWACS Strike', '等待反击': 'Awaiting Counter', '选择反击目标': 'Choose Counter Target',
    '敌机': 'Enemy', '攻击机': 'Attackers', '敌': 'Enemy ', '攻': 'Atk', '积分': 'Ranked', '练习': 'Practice', '不计分': 'Unranked', '对手': 'Opponent',
    '本回合不可行动': 'Cannot act this turn', '已行动': 'Acted', '休整 1 回合': 'Resting 1 turn', '准备': 'Prep', '可用': 'Ready', '预警冷却': 'AWACS cooldown'
  };

/* ===== src/i18n/02-ru.js · Русский 词典 ===== */
  var RU = {
    '空战指挥官': 'Командующий авиацией',
    '用户名': 'Имя пользователя', '密码': 'Пароль', '进入': 'Войти',
'首次登录会自动注册；之后请用同一密码': 'При первом входе аккаунт создаётся автоматически; затем используйте тот же пароль.',
      '登录': 'Войти', '未登录 · 点击登录后联机': 'Вход не выполнен · Нажмите, чтобы войти онлайн',
      '登录在线账号后可使用联机对战、在线玩家、排行榜与管理员功能': 'Войдите в онлайн-аккаунт, чтобы использовать онлайн-бои, список игроков, рейтинг и функции администратора.',
      '请先登录在线账号后再创建房间': 'Сначала войдите в онлайн-аккаунт, чтобы создать комнату.', '请先登录在线账号后再加入房间': 'Сначала войдите в онлайн-аккаунт, чтобы войти в комнату.',
      '请先登录在线账号后再随机匹配': 'Сначала войдите в онлайн-аккаунт для случайного подбора.', '请先登录在线账号后查看排行榜': 'Войдите в онлайн-аккаунт, чтобы посмотреть рейтинг.',
      '请先登录在线账号后查看在线玩家': 'Войдите в онлайн-аккаунт, чтобы посмотреть список игроков.', '请先登录管理员账号后查看管理员列表': 'Войдите в аккаунт администратора, чтобы посмотреть список администраторов.',
      '请先登录在线账号': 'Сначала войдите в онлайн-аккаунт.', '登录失败：无法连接服务器，请检查网络后重试': 'Не удалось войти: нет связи с сервером. Проверьте сеть и повторите попытку.',
      '游客模式：本局不计入账号积分与战绩': 'Гостевой режим: результат не влияет на очки и статистику аккаунта.',
    '用户名需 1–16 个字符': 'Имя пользователя: от 1 до 16 символов.',
    '请输入密码': 'Введите пароль.', '登录中…': 'Вход…',
    '密码错误': 'Неверный пароль.', '该账号已在另一个页面登录': 'Аккаунт уже открыт на другой странице.',
    '登录失败：请确认已运行 server.py，并用 http://电脑IP:8000 打开': 'Ошибка входа: убедитесь, что server.py запущен, и откройте http://IP-ПК:8000',
    '当前在线：-- 人': 'Сейчас в сети: --', '人机对战': 'Бой с ИИ', '自定义 PvE': 'Своя PvE',
    '随机匹配': 'Случайный матч', '创建房间': 'Создать комнату', '加入房间': 'Войти в комнату',
    '局域网联机': 'Игра по локальной сети', '局域网联机（无需登录）': 'Игра по LAN (без входа)',
    '未登录 · 在线对战请先登录 · 局域网可直接联机': 'Вход не выполнен · Для онлайн-боя войдите · Для LAN вход не нужен',
    '局域网创建房间 · 选择地图': 'Создать LAN-комнату · Выбор карты',
    '创建局域网房间': 'Создать LAN-комнату', '加入局域网房间': 'Войти в LAN-комнату',
    '房主地址（可选）：': 'Адрес хоста (необязательно):',
    '自动发现失败时填，如 192.168.1.20:54321': 'Только если автопоиск не удался, например 192.168.1.20:54321',
    '局域网对战 · 不计入账号积分与战绩': 'Матч по LAN · Не влияет на очки и статистику аккаунта',
    '请输入 4 位房间号': 'Введите 4-значный код комнаты',
    '正在开启局域网房间…': 'Запуск LAN-комнаты…',
    '正在局域网中查找房间': 'Поиск комнаты в локальной сети',
    '需要允许“附近设备/本地网络”权限才能局域网联机；请在系统权限弹窗中点允许，或到系统设置→应用→空战指挥官→权限中开启后重试': 'Для игры по LAN разрешите доступ к «Устройства рядом / локальная сеть». Нажмите «Разрешить» в системном запросе или включите разрешение в Настройки → Приложения → 空战指挥官 → Разрешения.',
    '排行榜': 'Рейтинг', '游戏简介': 'Об игре', '教学关卡': 'Обучение', '设置': 'Настройки',
    '返回主页': 'На главную', '返回主页面': 'На главную', '游戏简介 · 规则 · 单位': 'Об игре · Правила · Отряды',
    '软件开发者：': 'Разработчик ПО: ', '软件开发者': 'Разработчик ПО', '制作人：': 'Продюсеры: ', '特别鸣谢：': 'Особая благодарность: ', '制作人': 'Продюсеры', '特别鸣谢': 'Особая благодарность', '测试': 'Тестирование', '宣发': 'Продвижение',
    '人机对战 · 选择地图': 'Бой с ИИ · Выбор карты', '选择难度': 'Выбор сложности', '人机对战 · 选择难度': 'Бой с ИИ · Выбор сложности',
    '自定义 PvE · 设置': 'Своя PvE · Настройка', '随机匹配 · 选择地图': 'Случайный матч · Карта',
    '创建房间 · 选择地图': 'Создать комнату · Карта', '加入房间': 'Войти в комнату',
    '房间号': 'Код комнаты', '进入房间': 'Войти', '开始编队': 'К отряду',
    '小图 26×36': 'Малая 26×36', '中图 39×54': 'Средняя 39×54', '大图 52×72': 'Большая 52×72',
    '编队预算 $450 · 节奏快': 'Бюджет $450 · Быстрый темп', '编队预算 $600 · 节奏均衡': 'Бюджет $600 · Баланс', '编队预算 $750 · 侦察价值高': 'Бюджет $750 · Разведка важна',
    '简单': 'Легко', '普通': 'Обычно', '困难': 'Сложно', '地狱（透视）': 'Ад (всё видит)',
    '侦察与攻击较随意，胜 +10 / 负 -8': 'Разведка и атаки без плана · победа +10 / поражение −8',
    '会侦察、利用已确认的命中，胜 +20 / 负 -5': 'Разведывает и бьёт по подтверждённым целям · победа +20 / поражение −5',
    '更积极侦察，优先攻击已确认 / 残血目标，胜 +35 / 负 -3': 'Активная разведка; приоритет подтверждённым / раненым целям · победа +35 / поражение −3',
    '直接看到你的全部单位，胜 +60 / 负 -2': 'Видит все ваши единицы · победа +60 / поражение −2',
    '地图宽': 'Ширина карты', '地图高': 'Высота карты', '编队总价上限': 'Лимит бюджета отряда', 'AI 难度': 'Сложность ИИ',
    '玩家编队至少 4 架、含 1 轰炸机 + 1 侦察机；双方总价均不得超过上限；不限制 AI 总价差；不计 AI 积分、不计 AI 场数、不上榜。': 'В отряде ≥4 машин, включая 1 бомбардировщик и 1 разведчик; сумма обоих отрядов в пределах лимита; разница бюджета ИИ не ограничена; без очков ИИ, матчей и рейтинга.',
    '我方编队': 'Мой отряд', 'AI 编队': 'Отряд ИИ', '我方': 'Мои', '敌方': 'Противник',
    '编队教学': 'Обучение отряду', '布阵教学': 'Обучение расстановке', '退出教学': 'Выйти из обучения',
    '一键重置': 'Сбросить отряд', '布阵': 'Расставить', '已放': 'Размещено', '剩余': 'осталось', '请选择单位': 'Выберите единицу',
    '选择单位': 'Выбрать единицу', '撤销': 'Отменить', '旋转': 'Повернуть', '随机': 'Случайно', '重来': 'Заново', '确认': 'Готово', '取消': 'Отмена',
    '取消放置': 'Убрать', '已放置': 'Размещено', '全部单位已放置': 'Все единицы размещены', '返回': 'Назад',
    '轰炸机': 'Бомбардировщик', '战斗机': 'Истребитель', '侦察机': 'Разведчик', '预警机': 'ДРЛО', '战略轰炸机': 'Стратегический бомбардировщик',
    '防空导弹': 'ЗРК', '诱饵': 'Приманка', '维修车': 'Ремонтная машина', '防空气球': 'Аэростат заграждения', '运输机': 'Транспорт',
    '你的回合': 'Ваш ход', '对方回合': 'Ход противника', '等待对方…': 'Ожидание противника…', '结束回合': 'Завершить ход', '投降': 'Сдаться',
    '音效:开': 'Звук: вкл', '音效:关': 'Звук: выкл', '选择单位': 'Выбрать юнит', '方向': 'Направление', '侦察': 'Разведка', '修理': 'Ремонт', '修理 1K': 'Ремонт 1K',
    '加速': 'Ускорить', '干扰': 'Глушение', '放弃': 'Пропустить', '继续': 'Продолжить', '确定': 'ОК', '关闭': 'Закрыть',
    '对战': 'Бой', '返回设置': 'Назад к настройкам',
    'AI 等待': 'Задержка ИИ', 'AI 等待已开启：AI 每次行动等待 0–2 秒': 'Задержка ИИ включена: ИИ ждёт 0–2 с перед действием.',
    'AI 等待已关闭': 'Задержка ИИ выключена.',
    '开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭保持原快速节奏；选择按账户保存。': 'Если включено, ИИ ждёт 0–2 с перед каждым действием (чаще 0–1 с); выключено — быстрый темп. Сохраняется в аккаунте.',
    '设置与账户': 'Настройки и аккаунт', '语言': 'Язык', '语言 / Language': 'Язык / Language',
    '界面语言：选择后立即生效，并保存到账户。': 'Язык интерфейса: применяется сразу и сохраняется в аккаунте.',
    '主题颜色': 'Цветовая тема', '主题': 'Тема', '经典军绿（默认）': 'Зелёный (умолч.)', '深海蓝': 'Океан',
    '暗夜紫': 'Фиалка', '熔岩橙': 'Лава', '赤焰红': 'Алый',
    '主题会改变背景、面板、按钮与棋盘颜色，并随账户保存。': 'Тема меняет фон, панели, кнопки и доски; сохраняется в аккаунте.',
    '音效': 'Звук', '音效音量': 'Громкость звука', '试听音效': 'Проверить звук', '静音': 'Без звука',
    '背景音乐': 'Фоновая музыка', '背景音乐音量': 'Громкость музыки',
    '主页与对局中循环播放背景音乐《钢铁苍穹》': 'Зацикливать фоновую музыку «Steel Sky» на главном экране и в боях',
    '开启背景音乐（关闭后所有页面静音）': 'Включить фоновую музыку (при выключении все экраны без звука)',
    '对战音乐': 'Музыка боя', '《低空余电》': 'Low-Altitude Residual Current', '《钢铁苍穹》（原曲）': '«Steel Sky» (исходная)',
    '进入布阵、对战与战后画面时播放所选曲目；主页、大厅、选机与其他页面仍播放《钢铁苍穹》。选择保存在本设备；一键重置恢复《低空余电》。': 'Выбранная композиция звучит на расстановке, в бою и на экране результатов. На главном экране, в лобби, выборе состава и других экранах по-прежнему играет «Steel Sky». Выбор сохраняется на этом устройстве; сброс возвращает Low-Altitude Residual Current.',
    '背景音乐音量与开关保存在本设备（不影响音效音量）；「一键重置设置」会恢复默认（开启 / 55%）。': 'Громкость и вкл/выкл музыки сохраняются на этом устройстве (независимо от звуков). «Сбросить все настройки» возвращает вкл / 55%.',
    '拖动滑块调整音量（0 = 静音）；游戏内「音效」按钮也可快速开关。': 'Перетащите ползунок (0 = без звука). Кнопка «Звук» в игре тоже быстро переключает звук.',
    '开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭保持快速节奏。': 'Если включено, ИИ ждёт 0–2 с перед каждым действием (чаще 0–1 с). Выключено — быстрый темп.',
    '人机对战地图界面也有同一开关，两处同步并保存在账户中。': 'На экране карты для боя с ИИ есть тот же переключатель; значения синхронизированы и сохраняются в аккаунте.',
    '重置': 'Сброс', '一键重置设置': 'Сбросить все настройки',
    '将语言、主题、音效音量与 AI 等待恢复为默认值（不影响战绩、密码与账号）。': 'Сбрасывает язык, тему, громкость и задержку ИИ (статистика, пароль и аккаунт не затрагиваются).',
    '已恢复默认设置': 'Настройки сброшены по умолчанию.', '已恢复默认设置。': 'Настройки сброшены по умолчанию.',
    '账户': 'Аккаунт', '当前账户': 'Текущий аккаунт', '注销账户': 'Выйти из аккаунта',
    '注销后需要重新输入用户名和密码才能登录；账户数据与设置仍然保留。': 'После выхода потребуется снова ввести имя и пароль; данные и настройки сохранятся.',
    '注销账户（需验证密码，两次确认）': 'Выйти (пароль и два подтверждения)',
    '请输入当前账户的密码': 'Введите пароль текущего аккаунта', '密码错误，无法注销': 'Неверный пароль. Выход невозможен.',
    '验证中…': 'Проверка…', '下一步': 'Далее', '第一次确认：确定要注销账户吗？': 'Первое подтверждение: выйти из аккаунта?',
    '第二次确认：立即注销并退出登录？': 'Второе подтверждение: выйти и завершить сеанс?', '确认注销': 'Подтвердить выход',
    '注销成功': 'Выход выполнен.', '设置已保存': 'Настройки сохранены.', '保存失败，请稍后再试': 'Не удалось сохранить. Повторите позже.',
    '返回主页并保持登录': 'На главную (остаться в аккаунте)', '取消注销': 'Отменить выход',
    '账号：': 'Аккаунт: ', 'AI 积分': 'Очки ИИ', 'PvP': 'PvP', '场': ' матчей',
    '语言已切换': 'Язык изменён.', '主题已切换': 'Тема изменена.', '音量已调整': 'Громкость изменена.',
    '按账户保存，下次登录自动加载。': 'Сохранено в аккаунте; загрузится при следующем входе.',
    '当前设置': 'Текущие настройки', '默认': 'По умолчанию', '是': 'Да', '否': 'Нет',
    '我要注销账户': 'Выйти из аккаунта', '返回（不注销）': 'Назад (не выходить)', '继续注销': 'Продолжить выход',
    '正在保存…': 'Сохранение…', '已保存': 'Сохранено', '未保存': 'Не сохранено',
    '我的账户': 'Мой аккаунт', '设置保存在账户中，下次登录自动加载。': 'Настройки хранятся в аккаунте и загружаются при следующем входе.',
    '打开设置': 'Открыть настройки', '更改语言、主题、音量、AI 等待或注销账户。': 'Язык, тема, громкость, задержка ИИ и выход из аккаунта.',
    '战斗中音效开关': 'Переключатель звука в бою', '音量': 'Громкость', '试听': 'Проверить',
    '关闭设置': 'Закрыть настройки', '完成': 'Готово',
    '英文 / 俄文规则速览': 'Краткие правила (English / Русский)',
    '玩家': 'Игрок', '在线': 'В сети',
    '注销账户：密码验证 → 第一次确认 → 第二次确认': 'Выход: пароль → первое подтверждение → второе подтверждение',
    '验证失败，请稍后再试': 'Ошибка проверки. Повторите позже.',
    '修改密码': 'Сменить пароль', '无需输入原密码；输入两遍新密码确认。修改后下次登录请使用新密码。': 'Текущий пароль не нужен; введите новый пароль дважды. При следующем входе используйте новый пароль.',
    '新密码': 'Новый пароль', '再次输入新密码': 'Повторите новый пароль', '确认修改密码': 'Сменить пароль', '修改中…': 'Сохранение…',
    '显示': 'Показать', '隐藏': 'Скрыть', '显示密码': 'Показать пароль', '隐藏密码': 'Скрыть пароль',
    '请输入新密码': 'Введите новый пароль.', '请再次输入新密码': 'Введите новый пароль ещё раз.',
    '两次输入的新密码不一致': 'Пароли не совпадают.', '新密码不能超过 32 个字符': 'Новый пароль — не более 32 символов.',
    '密码修改成功': 'Пароль изменён.', '登录已失效，请重新登录后再修改密码': 'Сеанс истёк. Войдите снова, чтобы сменить пароль.',
    '修改失败，请稍后再试': 'Не удалось изменить. Повторите позже.', '更换账户': 'Сменить аккаунт',
    '布阵（积分对局）': 'Расставить (рейтинг)', '布阵（自定义 PvE）': 'Расставить (своя PvE)', '布阵（练习模式）': 'Расставить (тренировка)',
    '结束': 'Завершено', '预警机反击': 'Удар ДРЛО', '等待反击': 'Ожидание ответа', '选择反击目标': 'Выбор цели ответа',
    '敌机': 'Самолёты', '攻击机': 'Атакующие', '敌': 'Враг ', '攻': 'Атака', '积分': 'Рейтинг', '练习': 'Тренировка', '不计分': 'Без рейтинга', '对手': 'Соперник',
    '本回合不可行动': 'Не может действовать в этом ходу', '已行动': 'Уже действовал', '休整 1 回合': 'Отдых 1 раунд', '准备': 'Подготовка', '可用': 'Готов', '预警冷却': 'Перезарядка ДРЛО'
  };

/* ===== src/i18n/02b-ui-extra.js · 教学常用动态按钮/状态词补充（EN/RU）；与既有词典同闭包 ===== */
/* 07-game-ui.js 在拼接动态 HUD 标签后调用 TT()，此处提供精确匹配，避免教学提示已翻译而按钮仍为中文。 */
Object.assign(EN, {
  '方向:横': 'Direction: Horizontal', '方向:纵': 'Direction: Vertical',
  '方向:横 (R)': 'Direction: Horizontal (R)', '方向:纵 (R)': 'Direction: Vertical (R)',
  '横': 'Horizontal', '纵': 'Vertical', '基础': 'Basic', '高级': 'Advanced', '（雷暴）': ' (thunderstorm)',
  '侦察 2K': 'Recon 2K', '侦察 3K': 'Recon 3K',
  '侦察 2K（雷暴）': 'Recon 2K (thunderstorm)', '侦察 3K（雷暴）': 'Recon 3K (thunderstorm)',
  '干扰 1K': 'Jam 1K', '干扰 2K': 'Jam 2K',
  '侦察:基础': 'Recon: Basic', '侦察:高级': 'Recon: Advanced',
  '自杀攻击 2K': 'Suicide Attack 2K', '自杀攻击 3K': 'Suicide Attack 3K',
  '放置运输机': 'Place Transport', '跳过': 'Skip', '用战斗机反击': 'Counter with fighter',
  '查看完整战报': 'View Full Report', '再学一次': 'Learn Again', '开始战斗教学': 'Start Combat Tutorial',
  '返回登录': 'Back to Login', '教学完成': 'Tutorial Complete', '教学关卡：请选择战斗机完成一次预警反击。': 'Tutorial: choose a fighter to perform one AWACS reaction.'
});
Object.assign(RU, {
  '方向:横': 'Направление: Горизонтально', '方向:纵': 'Направление: Вертикально',
  '方向:横 (R)': 'Направление: Горизонтально (R)', '方向:纵 (R)': 'Направление: Вертикально (R)',
  '横': 'Горизонтально', '纵': 'Вертикально', '基础': 'Базовая', '高级': 'Продвинутая', '（雷暴）': ' (гроза)',
  '侦察 2K': 'Разведка 2K', '侦察 3K': 'Разведка 3K',
  '侦察 2K（雷暴）': 'Разведка 2K (гроза)', '侦察 3K（雷暴）': 'Разведка 3K (гроза)',
  '干扰 1K': 'Глушение 1K', '干扰 2K': 'Глушение 2K',
  '侦察:基础': 'Разведка: базовая', '侦察:高级': 'Разведка: продвинутая',
  '自杀攻击 2K': 'Таран 2K', '自杀攻击 3K': 'Таран 3K',
  '放置运输机': 'Разместить транспортник', '跳过': 'Пропустить', '用战斗机反击': 'Контратака истребителем',
  '查看完整战报': 'Полный отчёт', '再学一次': 'Пройти снова', '开始战斗教学': 'Начать боевое обучение',
  '返回登录': 'Вернуться ко входу', '教学完成': 'Обучение завершено', '教学关卡：请选择战斗机完成一次预警反击。': 'Обучение: выберите истребитель и выполните одну реакцию ДРЛО.'
});

/* ===== src/i18n/03-zh-hant-patterns.js · EN/RU 动态模式 PATTERNS、繁體词组优先表与逐字映射、toTrad ===== */
  var DICTS = { en: EN, ru: RU };
  var PATTERNS = {
    en: [
      [/^当前在线：(\d+) 人$/, 'Online now: $1'],
      [/^当前在线：-- 人$/, 'Online now: --'],
      [/^已放 (\d+) \/ (\d+)（剩余 (\d+)） · 请选择单位$/, 'Placed $1 / $2 ($3 left) · Choose unit'],
      [/^已放 (\d+) \/ (\d+)（剩余 (\d+)）$/, 'Placed $1 / $2 ($3 left)'],
      [/^总价 \$(\d+) 超过预算 \$(\d+)$/, 'Total $1 exceeds budget $2'],
      [/^总价 \$(\d+) \/ 预算 \$(\d+) · 合法$/, 'Total $1 / budget $2 · Legal'],
      [/^总价 \$(\d+) \/ 预算 \$(\d+) · 超过预算 \$(\d+)$/, 'Total $1 / budget $2 · over budget $3'],
      [/^第 (\d+) 回合$/, 'Round $1'],
      [/^对手 (.+)$/, 'Opponent $1']
    ],
    ru: [
      [/^当前在线：(\d+) 人$/, 'Сейчас в сети: $1'],
      [/^当前在线：-- 人$/, 'Сейчас в сети: --'],
      [/^已放 (\d+) \/ (\d+)（剩余 (\d+)） · 请选择单位$/, 'Размещено $1 / $2 (осталось $3) · Выберите единицу'],
      [/^已放 (\d+) \/ (\d+)（剩余 (\d+)）$/, 'Размещено $1 / $2 (осталось $3)'],
      [/^总价 \$(\d+) 超过预算 \$(\d+)$/, 'Сумма $1 превышает бюджет $2'],
      [/^总价 \$(\d+) \/ 预算 \$(\d+) · 合法$/, 'Сумма $1 / бюджет $2 · Допустимо'],
      [/^总价 \$(\d+) \/ 预算 \$(\d+) · 超过预算 \$(\d+)$/, 'Сумма $1 / бюджет $2 · превышение $3'],
      [/^第 (\d+) 回合$/, 'Раунд $1'],
      [/^对手 (.+)$/, 'Соперник $1']
    ]
  };

  // 繁體中文：常见词组（优先于逐字转换）+ 逐字表（占位符由生成脚本补齐）
  var PHRASE_T2 = {
    '设置': '設定', '账户': '帳戶', '账号': '帳號', '注销': '註銷', '登录': '登入', '加载': '載入',
    '网络': '網路', '服务器': '伺服器', '保存': '儲存', '信息': '資訊', '软件': '軟體', '默认': '預設',
    '鼠标': '滑鼠', '屏幕': '螢幕', '点击': '點擊', '文件': '檔案', '支持': '支援', '复制': '複製',
    '复杂': '複雜', '重复': '重複', '恢复': '恢復', '回复': '回覆', '公里': '公里', '干扰': '干擾',
    '分钟': '分鐘', '时钟': '時鐘', '这里': '這裡', '那里': '那裡', '哪里': '哪裡', '里面': '裡面',
    '外面': '外面', '后台': '後台', '以后': '以後', '然后': '然後', '最后': '最後', '发现': '發現',
    '发送': '發送', '头发': '頭髮', '干净': '乾淨', '干嘛': '幹嘛', '计划': '計劃', '划船': '划船',
    '战斗': '戰鬥', '斗争': '鬥爭', '占用': '佔用', '占领': '佔領', '复杂': '複雜', '复习': '複習',
    '内存': '記憶體', '视频': '影片', '音频': '音訊', '窗口': '視窗', '程序': '程式', '运行': '執行',
    '账号数据': '帳號資料', '账号设置': '帳號設定', '密码': '密碼', '邮箱': '信箱', '光标': '游標',
    '修复': '修復', '复原': '復原', '发布': '發佈', '积累': '累積', '重启': '重啟', '开启': '開啟', '启用': '啟用',
    '软件开发者': '軟體開發者', '制作人': '製作人', '特别鸣谢': '特別鳴謝', '鸣谢': '鳴謝', '测试': '測試', '宣发': '宣發'
  };
  var T2_KEYS = '与两个为义习争于产亲仅从们价优会伤体余侦侧关内册军决净准减击划则刚创别务动区单占却压双发变叠台号后吗听启响围图场块处备复头学实宽对导将岩带干并应开异弃弹当录径态总戏战户执扫扰报拦择挡挥损换据摆敌数斗断无时显暂机杂权条来极标样横欢残毁毕没测济浏游滚潜灭点状独狱环现电画盖盘码础确离种积竖简类紧红约级纵线练组终经结给络统继绩续绿编缩网联胜脑脚节范获蓝补袭见规视览觉触计认让记设证识诉词试话该语误诱请调负败账费资赢转轮软轰轻载较输达过运还这进适选邮里钟钮销错锚键长闭间队阵随隐难雾静页顶项顺须预领频题颜飞饵馈验骤黄齐';
  var T2_VALS = '與兩個爲義習爭於產親僅從們價優會傷體餘偵側關內冊軍決淨準減擊劃則剛創別務動區單佔卻壓雙發變疊臺號後嗎聽啓響圍圖場塊處備復頭學實寬對導將巖帶幹並應開異棄彈當錄徑態總戲戰戶執掃擾報攔擇擋揮損換據擺敵數鬥斷無時顯暫機雜權條來極標樣橫歡殘毀畢沒測濟瀏遊滾潛滅點狀獨獄環現電畫蓋盤碼礎確離種積豎簡類緊紅約級縱線練組終經結給絡統繼績續綠編縮網聯勝腦腳節範獲藍補襲見規視覽覺觸計認讓記設證識訴詞試話該語誤誘請調負敗賬費資贏轉輪軟轟輕載較輸達過運還這進適選郵裏鍾鈕銷錯錨鍵長閉間隊陣隨隱難霧靜頁頂項順須預領頻題顏飛餌饋驗驟黃齊';
  var T2 = {};
  for (var ti = 0; ti < T2_KEYS.length; ti++) T2[T2_KEYS.charAt(ti)] = T2_VALS.charAt(ti) || T2_KEYS.charAt(ti);
  T2['裏'] = '裡'; T2['干'] = '干'; T2['钟'] = '鐘'; T2['启'] = '啟'; T2['岩'] = '岩'; T2['为'] = '為';
  var phraseRe = null;
  (function () {
    var ks = Object.keys(PHRASE_T2).sort(function (a, b) { return b.length - a.length; });
    phraseRe = new RegExp(ks.join('|'), 'g');
  })();

  function toTrad(s) {
    if (!s) return s;
    s = s.replace(phraseRe, function (m) { return PHRASE_T2[m] || m; });
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      out += (T2[ch] || ch);
    }
    return out;
  }

/* ===== src/i18n/04-runtime.js · 当前语言状态、翻译函数、DOM 文本/属性翻译、MutationObserver ===== */
  var lang = 'zh-Hans';
  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var applying = false;

  function norm(s) { return String(s).replace(/^\s+|\s+$/g, ''); }

  function rawTranslate(s) {
    // s has no leading/trailing whitespace
    if (!s) return s;
    if (lang === 'zh-Hans') return s;
    if (lang === 'zh-Hant') return toTrad(s);
    var d = DICTS[lang] || {};
    if (Object.prototype.hasOwnProperty.call(d, s)) return d[s];
    var pats = PATTERNS[lang] || [];
    for (var i = 0; i < pats.length; i++) {
      if (pats[i][0].test(s)) return s.replace(pats[i][0], pats[i][1]);
    }
    // 支持整句前后带标点的字典项（只去掉尾部标点再查一次）
    var m = s.match(/^([\s\S]*?)([：:。.!！?？]+)$/);
    if (m) {
      var base = m[1];
      if (Object.prototype.hasOwnProperty.call(d, base)) return d[base] + m[2];
      for (var j = 0; j < pats.length; j++) if (pats[j][0].test(base)) return base.replace(pats[j][0], pats[j][1]) + m[2];
    }
    return s;
  }

  function translate(s) {
    if (!s) return s;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return s;
    return m[1] + rawTranslate(m[2]) + m[3];
  }

  function okEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest) {
      if (el.closest('script,style,noscript,textarea,[data-no-i18n]')) return false;
    }
    return true;
  }

  function processText(node) {
    if (!node || node.nodeType !== 3) return;
    var parent = node.parentNode;
    if (parent && parent.nodeType === 1 && !okEl(parent)) return;
    var cur = node.nodeValue;
    var rec = origText.get(node);
    if (!rec || cur !== rec.out) {
      rec = { orig: cur, out: cur };
      origText.set(node, rec);
    }
    var out = translate(rec.orig);
    rec.out = out;
    if (out !== cur) {
      applying = true;
      try { node.nodeValue = out; } finally { applying = false; }
    }
  }

  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function processAttr(el, attr) {
    if (!el || el.nodeType !== 1 || !okEl(el)) return;
    var cur = el.getAttribute(attr);
    if (cur == null) return;
    var map = origAttr.get(el);
    if (!map) { map = {}; origAttr.set(el, map); }
    var rec = map[attr];
    if (!rec || cur !== rec.out) {
      rec = { orig: cur, out: cur };
      map[attr] = rec;
    }
    var out = translate(rec.orig);
    rec.out = out;
    if (out !== cur) {
      applying = true;
      try { el.setAttribute(attr, out); } finally { applying = false; }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { processText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && !okEl(root)) return;
    if (root.nodeType === 1) ATTRS.forEach(function (a) { if (root.hasAttribute && root.hasAttribute(a)) processAttr(root, a); });
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = tw.nextNode())) processText(n);
    if (root.querySelectorAll) {
      var els = root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
      for (var i = 0; i < els.length; i++) ATTRS.forEach(function (a) { if (els[i].hasAttribute(a)) processAttr(els[i], a); });
    }
  }

  var observer = null;
  function init() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      if (applying) return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
        } else if (m.type === 'characterData') {
          processText(m.target);
        } else if (m.type === 'attributes') {
          processAttr(m.target, m.attributeName);
        }
      }
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS
    });
    walk(document.body);
  }

  function t(s) {
    if (s == null) return '';
    return rawTranslate(String(s));
  }

  function setLang(code) {
    var ok = LANGS.some(function (l) { return l.code === code; });
    lang = ok ? code : 'zh-Hans';
    var meta = LANGS.filter(function (l) { return l.code === lang; })[0] || LANGS[0];
    document.documentElement.lang = meta.html;
    document.documentElement.setAttribute('data-lang', lang);
    document.title = t('空战指挥官');
    if (observer) walk(document.body);
    return lang;
  }

  function getLang() { return lang; }

/* ===== src/i18n/05-guide.js · 英文/俄文规则速览 GUIDE、guideHtml 与 window.I18N 导出 ===== */
  // 英文 / 俄文规则速览（完整长文仍可在简体中文查看；切换繁中会转换全部长文）
  var GUIDE = {
    en: [
      '<h3>Air Combat Commander — Quick Rules (English)</h3>',
      '<p>Two-player turn-based air combat on a hidden board. Build a squad with a budget, deploy hidden units, then alternate turns. Destroy all enemy attack units (bombers, fighters, strategic bombers) to win.</p>',
      '<ul>',
      '<li><b>Budget &amp; roster:</b> Bomber $30, Fighter $25, Recon $20, AWACS $22, Repair Truck $45 (max 2 in standard matches), Barrage Balloon $5 (max 4 in standard matches), Strategic Bomber $60, SAM $25, Decoy $8. Repair Truck and Barrage Balloon caps do not apply in custom PvE. Maps: 26×36 = $450, 39×54 = $600, 52×72 = $750. Classic 15-unit squad = $398. At least 4 units incl. 1 bomber + 1 recon. AI squad total must be within $30 of yours.</li>',
      '<li><b>Turn &amp; K:</b> each round gives 2 K (3 K while a transport is alive). Attack: bomber 1K, fighter 2K (1K when both your bombers and recon are wiped out), strat 2K; suicide attack 2K (transport/strat, 7×7, attacker vanishes and gives the opponent K−1 on their next turn); recon 1K; repair 2K (1K within 7×7 of a live Repair Truck); decoy move 0K (each decoy once per turn); Repair Truck move 2K to any empty cell; AWACS jam 1K / silent recon 2K.</li>',
      '<li><b>Hidden &amp; recon:</b> Attacks give no hit feedback (only ?); confirmed misses are blue dots. Basic recon range scales with map size: 26×36 = 7 full rows / 5 full columns; 39×54 = 11 / 7; 52×72 = 13 / 9 (custom maps scale by the same ratio; core-damaged: 5/3, 7/5, 9/5). Basic recon confirms hit / miss / wreck; if jammed, already-attacked cells in the jammed 3×3 appear as misses (blue dots) with no jam notice. Advanced recon always scans 7×7 and reports undamaged targets; if any are found, the scan turns red, shakes, plays an alert and logs turn red-orange; if jammed, that area is excluded and the result is marked incomplete. Fighter attacks confirm hit/miss immediately after all your bombers OR all your recon are destroyed; if both groups are destroyed, fighter attacks cost only 1K.</li>',
      '<li><b>Attack ranges:</b> all attacks may target any cell. Bomber: 3-cell straight line (center becomes 2 cells after core damage); rest 1 round. Fighter: 1 cell, no counter trigger; fighters counter within 7×7 (max 2). Strat: 5×5 minus corners = 21 cells, prepare 4 rounds (normal attack); the attacked area cannot be repaired during the defender’s next turn, while other areas can be repaired normally; transport/strat suicide attack: 7×7 full, 2K, attacker vanishes, no prep needed for strat AWACS: warning 7×7 (5×5 after center 3×3 damaged), jam 3×3, silent basic recon, reaction strike by a fighter. SAM: one-time 9×9 intercept + 1-cell counter. Decoy: move along row/column, 3 hits to destroy. Transport: 28 cells, K=3, no attack.</li>',
      '<li><b>Repair Truck (new):</b> $45, max 2 per standard match (custom PvE exempt), one cell 1/1 — destroyed by any single hit; not an attack unit, does not count for victory. While alive, repairing a unit costs only 1K if any cell of that unit lies in the 7×7 area centered on the truck (otherwise 2K); the truck itself is passive. It may spend 2K to move to any empty cell on your board (no path limit; may cover a wreck); moving uses its action for the turn. It cannot attack, scout or jam, and leaves a 1-cell wreck when destroyed.</li>',
      '<li><b>Barrage Balloon (new):</b> $5, max 4 per standard match (custom PvE exempt), one cell 1/1; it can be destroyed ONLY when selected as the attack CENTER (bomber/strat center or fighter target) — splash, counters and AWACS reactions cannot destroy it, and it leaves no wreck. If selected as the CENTER, the balloon immediately vanishes — regardless of whether the attack damages any enemy unit — and randomly chooses one unhit wing cell of the attacking unit to take one hit: bomber wing cell 1/4 (3 HP), fighter wing cell 1/2 (6 HP), strat wing cell 1/6 (2 HP). Only that one wing cell is hit — not all wing cells, and the 12-HP attacker is not destroyed by the balloon alone. It triggers before SAM interception and normal damage. Cannot attack, move, scout, jam or be repaired.</li>',
      '<li><b>Suicide attack (new):</b> Transport and Strategic Bomber may spend 2K on a suicide attack covering the full 7×7 (49 cells, corners included, clipped at board edge) centered on the chosen cell; the strategic bomber does NOT need to be prepared. Select the unit → click 「自杀攻击 2K」 → pick the enemy center (7×7 preview) → confirm in the popup (Cancel costs nothing and executes nothing) → resolve the 7×7 hits as usual (SAM/balloon/counters apply) → the transport/strategic bomber then vanishes without leaving a wreck, and the opponent gets K−1 on their next turn. If it was your last attack unit (strat), you lose after it vanishes. Transport can no longer make normal attacks; only suicide. Only transport and strat can use it.</li>',
      '<li><b>Weather &amp; terrain (map seed):</b> Before deployment a Map Seed &amp; Terrain dialog opens. Seeds and terrain options depend on the mode. Normal AI matches: enter only your own seed; the enemy AI seed is system-random and cannot be set; terrain options follow you (the same toggles apply to both maps). Custom PvE is the exception: you can set both the friendly and enemy seeds, and choose separate terrain-option sets for both maps. Room PvP: each player enters only their own seed; terrain options follow the host, who sets them and syncs them to the guest (both maps use the host toggles). Random Match: both seeds are system-random; each player chooses terrain options before matchmaking, and only options checked by both players (the intersection) take effect. Enter <b>none</b> to generate no terrain on that side. Seven checkboxes are grouped into terrain (City, Mountain, Ocean, Forest) and weather (Thunderstorm, Strong Wind, Cold Wave) and start enabled. Terrain is deterministic from seed, map size and options and persists for the match. Weather is rolled each round from the side seed and round number, disappears at round end, and at most two weather types can appear per side in one round; weather avoids terrain and other weather in the same round. Both players see both seeds, terrains and current weather in the HUD. Thunderstorm: each round, seeded chance 35% for one 3×3 zone; +1K if the attack area covers it, and +1K for any aircraft with a cell inside it (stackable). Strong Wind: 15% each round for a 1×6 horizontal or vertical band; attacks/recon whose area covers it are fully rejected, and aircraft with any cell in it cannot act or be repaired or join counterattacks. Cold Wave: 12% each round for a rectangle smaller than 49 cells (positive integer width and height, area 1–48). Single-cell units inside (Repair Truck, Missile, Balloon, Decoy) cannot act or use their abilities this round: the Repair Truck gives no 1K repair support, Missile does not intercept or counter, Balloon does not counter and loses its non-center protection, and Decoy cannot move. Multi-cell units are unaffected. Terrain uses solid colored borders; weather uses dashed colored borders. Cities: seeded scattered 2×2 blocks (small 2, medium 3, large 5), cannot deploy; an attack covering a city makes that attacker pay K−1 on their next own turn (stacks). Mountains: seeded, at most 1 on small/medium and 2 on large maps, each shape 4-connected within 6×6; only single-cell units may deploy there, and only fighters may attack them (other aircraft attacks are rejected). Ocean: seeded, one 4-connected region covering 0 to 2/3 of the map (may be 0); all units except Repair Truck and Decoy can deploy there. Attacks covering ocean have a 3% chance to fail completely (max once per full round, cause hidden); each round, a unit whose body is mostly at sea (all cells in ocean or at most 2 cells outside it) can be chosen at 3% to lose its action for the round (max one unit). Forest: seeded 1–3 4-connected blocks; total-cell maximum scales with map area—64 on 26×36, 144 on 39×54, 256 on 52×72 (other sizes use round(64×area/(26×36)))—avoiding city/mountain/ocean. A unit in forest that takes damage cannot be confirmed by recon for one full round after the hit. An attack whose area includes forest has a 1/3 chance to spread: each 4-adjacent cell outside the original attack area independently has a 1/3 chance to take one normal hit; forest cells at attacked positions and forest cells hit by spread disappear at the start of the next round. Terrain is drawn only as colored per-cell borders (no text): grey City, purple Thunderstorm, cyan Strong Wind, ochre Mountain, green Forest, blue Ocean.</li>',
      '<li><b>AI &amp; AI wait:</b> four difficulties. AI wait (Settings or AI map screen) adds a random 0–2 s pause per AI action (0–1 s ~70%). Saved per account.</li>',
      '<li><b>Settings &amp; account:</b> language (简体中文 / 繁體中文 / English / Русский), 5 themes (military green, deep sea blue, night violet, lava orange, crimson), volume, AI wait, reset, change password (no old password; enter new twice), logout (password + two confirmations; account data kept), plus top-right Switch Account. Saved per account.</li>',
      '<li><b>Online:</b> online count refreshes every second; leaderboard lists all players sorted by PvP wins. Custom PvE uses custom width/height and budget cap, and is unranked. PvP forfeit: closing or reloading the page during a live PvP game counts as surrender (opponent wins; both players get the same match result recorded). Five consecutive own turns without a successful action also auto-forfeit; simply ending the turn or the 45 s timeout counts as inactivity, while any successful attack, scout, move, repair, jam or counter resets the counter. The turn timer shows “idle n/5”.</li>',
      '</ul>',
      '<p style="color:var(--muted)">Tips: the 30-step interactive tutorial now follows the selected interface language. The engine-generated detailed battle log remains in Chinese for now; switch to 简体中文 for the complete original rule book.</p>'
    ].join(''),
    ru: [
      '<h3>Командующий авиацией — краткие правила (Русский)</h3>',
      '<p>Пошаговая воздушная тактика для двух игроков на скрытой доске. Соберите отряд в рамках бюджета, расставьте единицы скрытно и действуйте по очереди. Победа — уничтожить все атакующие единицы противника (бомбардировщики, истребители, стратегические бомбардировщики).</p>',
      '<ul>',
      '<li><b>Бюджет и отряд:</b> Бомбардировщик $30, Истребитель $25, Разведчик $20, ДРЛО $22, Ремонтная машина $45 (макс. 2 в стандартном бою), Аэростат заграждения $5 (макс. 4 в стандартном бою), Стратегический бомбардировщик $60, ЗРК $25, Приманка $8. Лимиты Ремонтной машины и Аэростата не действуют в своей PvE. Карты: 26×36 = $450, 39×54 = $600, 52×72 = $750. Классический отряд из 15 машин = $398. Минимум 4 машины, включая 1 бомбардировщик и 1 разведчика. Бюджет отряда ИИ должен отличаться от вашего не более чем на $30.</li>',
      '<li><b>Ход и K:</b> каждый раунд даёт 2 K (3 K, пока жив транспорт). Атака: бомбардировщик 1K, истребитель 2K (1K, когда уничтожены все ваши бомбардировщики И разведчики), стратег 2K; самоуничтожение 2K (транспорт/стратег, 7×7, машина исчезает и даёт противнику K−1 в его следующий ход); разведка 1K; ремонт 2K (1K в зоне 7×7 живой Ремонтной машины); ход приманки 0K (каждая приманка — один раз за ход); ход Ремонтной машины 2K в любую пустую клетку; глушение ДРЛО 1K / тихая разведка 2K.</li>',
      '<li><b>Скрытность и разведка:</b> атака не сообщает о попадании (только ?); подтверждённый промах — синяя точка. Дальность базовой разведки зависит от размера карты: 26×36 = 7 полных строк / 5 полных столбцов; 39×54 = 11 / 7; 52×72 = 13 / 9 (на своих картах — пропорционально; при повреждённом ядре: 5/3, 7/5, 9/5). Базовая разведка подтверждает попадание / промах / обломки; под глушением уже атакованные клетки в зоне 3×3 показываются как промах (синие точки) без сообщения о глушении. Продвинутая разведка всегда 7×7 и сообщает о неповреждённых целях; при их наличии рамка краснеет, дрожит, звучит сигнал, а журнал становится красно-оранжевым; под глушением зона исключается и результат помечается как неполный. Когда все ваши бомбардировщики ИЛИ все разведчики уничтожены, атака истребителя сразу подтверждает попадание/промах; когда обе группы уничтожены, атака истребителя стоит 1K.</li>',
      '<li><b>Дальность атак:</b> атаковать можно любую клетку. Бомбардировщик: линия из 3 клеток (после повреждения ядра — 2), затем отдых 1 раунд. Истребитель: 1 клетка, не вызывает ответа; контратака в радиусе 7×7 (до 2 машин). Стратег: 5×5 без углов = 21 клетка, подготовка 4 раунда (обычная атака); атакованная область не ремонтируется в течение следующего хода защитника, остальные области ремонтируются как обычно; самоуничтожение транспорта/стратега: полный 7×7, 2K, машина исчезает, стратегу подготовка не нужна ДРЛО: зона 7×7 (5×5 при повреждении центра 3×3), глушение 3×3, тихая разведка, ответный удар истребителем. ЗРК: однократный перехват 9×9 + ответ 1 клетка. Приманка: ход по строке/столбцу, 3 попадания. Транспорт: 28 клеток, K=3, не атакует.</li>',
      '<li><b>Ремонтная машина (новая):</b> $45, максимум 2 в стандартном бою (своя PvE без ограничений), одна клетка 1/1 — уничтожается любым попаданием; не атакующая машина и не учитывается для победы. Пока жива, ремонт юнита стоит 1K, если хотя бы одна его клетка находится в зоне 7×7 с центром на машине (иначе 2K); сама машина пассивна. Может за 2K переехать в любую пустую клетку (без ограничения пути; можно поверх обломков); переезд расходует её действие. Не атакует, не разведывает и не глушит; при уничтожении оставляет обломок из 1 клетки.</li>',
      '<li><b>Аэростат заграждения (новый):</b> $5, максимум 4 в стандартном бою (своя PvE без ограничений), одна клетка 1/1; его можно уничтожить ТОЛЬКО выбрав его клетку ЦЕНТРОМ атаки — попадание по площади, контратаки и реакция ДРЛО не уничтожают его, обломков нет. Если выбрана клетка ЦЕНТРА (центр бомбардировщика/стратега или цель истребителя), аэростат сразу исчезает — независимо от того, нанесён ли урон вражеским единицам — и случайно выбирает ОДНУ неповреждённую клетку крыла атакующей машины и наносит ей одно попадание: у бомбардировщика клетка 1/4 (3 HP), у истребителя 1/2 (6 HP), у стратега 1/6 (2 HP). Повреждается только эта одна клетка крыла — не все клетки; самолёт с 12 HP не уничтожается аэростатом. Срабатывает до перехвата ЗРК и обычного урона. Не атакует, не двигается, не разведывает, не глушит и не ремонтируется.</li>',
      '<li><b>Самоуничтожение (новое):</b> Транспорт и стратегический бомбардировщик могут за 2K провести атаку-самоуничтожение по полному квадрату 7×7 (49 клеток, включая углы; за краем поля обрезается) с центром в выбранной клетке; стратегу НЕ нужна подготовка. Выберите машину → 「自杀攻击 2K」 → выберите центр у врага (предпросмотр 7×7) → подтвердите в окне (Отмена не тратит K и не выполняет атаку) → обычное попадание по 7×7 (ЗРК/аэростат/контратаки работают) → транспорт/стратег исчезает без обломков, а противник получает K−1 в свой следующий ход. Если это был последняя атакующая единица (стратег), после исчезновения вы проигрываете. Транспорт больше не может обычную атаку — только самоуничтожение. Доступно только транспорту и стратегу.</li>',
      '<li><b>Погода и ландшафт (семя карты):</b> Перед расстановкой открывается окно «Семя карты и ландшафт». Семена и параметры ландшафта зависят от режима. Обычный бой с ИИ: вводится только своё семя; семя вражеского ИИ генерируется системой случайно и не настраивается; параметры ландшафта следуют за вами (одни и те же флажки для обеих карт). Исключение — своя PvE: можно задать семена своей и вражеской карты по отдельности и выбрать отдельные наборы параметров ландшафта для обеих карт. PvP-комната: каждый игрок вводит только своё семя; параметры ландшафта следует за хозяином, который их выбирает и синхронизирует с гостем (обе карты используют флажки хозяина). Случайный матч: оба семени генерируются системой случайно; перед подбором каждый выбирает параметры ландшафта, и действует только пересечение выбранных обоими флажков. Введите <b>none</b> — на этой стороне не будет ландшафта. Семь флажков разделены на ландшафт (Город, Гора, Океан, Лес) и погоду (Гроза, Сильный ветер, Холодная волна) и включены по умолчанию. Ландшафт детерминирован по семени, размеру карты и флажкам и сохраняется на весь матч. Погода каждый раунд определяется заново по семени стороны и номеру раунда, исчезает в конце раунда; на каждой стороне за раунд может появиться не более двух видов погоды. Погода избегает ландшафта и другой погоды того же раунда. Оба игрока видят семена, ландшафт и текущую погоду обеих сторон в HUD. Гроза: шанс 35% на зону 3×3; атака по зоне стоит +1K, а любая машина с клеткой в зоне платит +1K за действие (складывается). Сильный ветер: шанс 15% на полосу 1×6 по горизонтали или вертикали; атака или разведка, чья зона её накрывает, отклоняется целиком, а машины с клеткой в полосе не могут действовать, не ремонтируются и не участвуют в контратаках. Холодная волна: шанс 12% на прямоугольник площадью меньше 49 клеток (ширина и высота — целые положительные числа, площадь от 1 до 48). Одноклеточные машины внутри (ремонтная машина, ракета, аэростат, приманка) в этом раунде не могут действовать и применять способности: ремонтная машина не даёт скидку ремонта за 1K, ракета не перехватывает и не контратакует, аэростат не контратакует и теряет защиту от попаданий не в центр, приманка не может двигаться. Многоклеточные машины не затрагиваются. Ландшафт рисуется сплошной цветной рамкой, погода — пунктирной. Города: рассыпанные по семени блоки 2×2 (малая карта 2, средняя 3, большая 5), там нельзя ставиться; атака, накрывшая город, даёт атакующему K−1 в его следующий собственный ход (суммируется). Горы: по семени, максимум 1 на малой/средней и 2 на большой карте; каждая — одна 4-связная форма в пределах 6×6; там можно ставить только одноклеточные единицы, и атаковать их можно только истребителями (атаки других самолётов отклоняются). Океан: по семени одна 4-связная область на 0–2/3 карты (может быть 0); на ней можно ставить всех, кроме Ремонтной машины и Приманки. Атака, накрывающая океан, с шансом 3% полностью проваливается (не более 1 раза за полный раунд, причина скрыта); в начале каждого раунда машина, большая часть корпуса которой находится в океане (все клетки в океане или не более чем 2 клетки вне него), может с шансом 3% лишиться действия на раунд (не более одной машины). Лес: по семени 1–3 связных блока; максимум общего числа клеток растёт пропорционально площади карты — 64 на 26×36, 144 на 39×54, 256 на 52×72 (для других размеров round(64×площадь/(26×36))) — в обход города/гор/океана. Машина в лесу, получившая урон, в течение следующего полного раунда не может быть подтверждена разведкой. Атака, чья зона задевает лес, с шансом 1/3 распространяется: каждая соседняя по четырём направлениям клетка вне исходной зоны независимо с шансом 1/3 получает одно обычное попадание; лес в атакованных клетках и клетках, поражённых распространением, исчезает в начале следующего раунда. Ландшафт рисуется только цветными рамками клеток без текста: серый Город, фиолетовая Гроза, голубой Сильный ветер, охранистая Гора, зелёный Лес, синий Океан.</li>',
      '<li><b>ИИ и задержка:</b> четыре сложности. «Задержка ИИ» (в настройках или на экране карты) — случайная пауза 0–2 с перед действием ИИ (0–1 с ≈70%). Хранится в аккаунте.</li>',
      '<li><b>Настройки и аккаунт:</b> язык (简体中文 / 繁體中文 / English / Русский), 5 тем (хаки, глубокое море, ночной фиолет, лава, багрянец), громкость, задержка ИИ, сброс, смена пароля (без старого, новый дважды), выход (пароль + два подтверждения; данные сохраняются) и кнопка «Сменить аккаунт» справа вверху. Всё сохраняется в аккаунте.</li>',
      '<li><b>Онлайн:</b> число игроков обновляется каждую секунду; рейтинг показывает всех по победам PvP. Своя PvE: свои размеры и лимит бюджета, без рейтинга. PvP-сдача: закрытие или перезагрузка страницы во время идущего PvP-боя считается сдачей (противник побеждает, обоим записывается результат этой партии). Пять своих ходов подряд без успешного действия — тоже автоматическая сдача; просто нажатие «завершить ход» и таймаут 45 с считаются бездействием, а успешная атака, разведка, ход, ремонт, глушение или контратака сбрасывают счётчик. В таймере отображается «простой n/5».</li>',
      '</ul>',
      '<p style="color:var(--muted)">Примечание: пошаговое обучение (30 шагов) теперь следует выбранному языку интерфейса. Подробный журнал боя, создаваемый движком, пока остаётся на китайском; переключитесь на 简体中文 для полной книги правил.</p>'
    ].join('')
  };

  function guideHtml() {
    if (lang === 'en' || lang === 'ru') return GUIDE[lang];
    return null;
  }

  window.I18N = {
    LANGS: LANGS, t: t, translate: translate, toTrad: toTrad,
    setLang: setLang, getLang: getLang, init: init, walk: walk, guideHtml: guideHtml
  };
})();
