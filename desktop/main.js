'use strict';

// 空战指挥官 · Electron 桌面版入口（离线可玩；登录后连接网页版同一服务器）。
// 网页与音频来自本地 app.asar；/api 请求由页面内的桌面桥指向服务器。不启用 Node 集成。
const path = require('path');
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const { LanServer, discoverRoom } = require('./lan-server');

const APP_ID = 'com.battlecommander.offline';
const DEFAULT_API_BASE = ''; // 公开版不内置在线服务器；需要在线账号时设置 BATTLE_API_BASE
const API_BASE = String(process.env.BATTLE_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, '');
app.setName('空战指挥官');
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let mainWindow = null;
let lanServer = null;
let quitCleanupStarted = false;
let quitReady = false;
let windowCloseStarted = false;
let allowWindowClose = false;

// 局域网联机：主机在 Electron 主进程内启动仅监听本机/局域网的 HTTP 房间中继；
// 客机通过 UDP 广播按 4 位房间号找到主机（也可由页面传入手动地址兜底）。
ipcMain.handle('battle-lan:host', async () => {
  if (lanServer) return lanServer.info();
  const server = new LanServer();
  try {
    const info = await server.start();
    lanServer = server;
    return info;
  } catch (err) {
    try { await server.stop(); } catch (e) {}
    return { ok: false, error: err.code || 'lan_start_failed' };
  }
});
ipcMain.handle('battle-lan:stop', async () => {
  const server = lanServer;
  lanServer = null;
  if (server) {
    try { await server.stop(); } catch (e) {}
  }
  return { ok: true };
});
ipcMain.handle('battle-lan:discover', async (_event, options) => {
  const room = options && options.room;
  const address = options && options.address;
  return discoverRoom(room, { address });
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    title: '空战指挥官',
    backgroundColor: '#0d1118',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      additionalArguments: ['--battle-api-base=' + API_BASE],
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: false,
      spellcheck: false
    }
  });
  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.loadFile(path.join(__dirname, 'standalone.html'));

  // 游戏本身没有站外链接；若未来加入，统一交给系统浏览器，窗口内不打开新页面。
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  // 用户点窗口关闭（包括客机/在线对局，这时没有本地房主服务器）：
  // 先把页面里的“对局中离开→自动投降”请求发出去，再放行真正的窗口关闭。
  // 页面卸载期 pagehide 在不同 WebView/Chromium 版本不一定可靠，所以由主进程确认执行一次。
  mainWindow.on('close', (event) => {
    if (allowWindowClose || quitReady) return;
    event.preventDefault();
    if (windowCloseStarted) return;
    windowCloseStarted = true;
    try {
      const p = mainWindow.webContents.executeJavaScript(
        "if(window.__DBG&&window.__DBG.Net&&window.__DBG.Net.forfeitOnLeave)window.__DBG.Net.forfeitOnLeave('app_closed');1", true);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {}
    setTimeout(() => {
      allowWindowClose = true;
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    }, 450);
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  app.whenReady().then(createWindow);
  app.on('before-quit', (event) => {
    if (quitReady) return;
    // 关闭软件时先在本地中继里给客机发“房主关闭软件 → 自动投降”，
    // 等客机的长轮询取走后再停止服务并真正退出。
    if (quitCleanupStarted) { event.preventDefault(); return; }
    const server = lanServer;
    if (!server) return;
    event.preventDefault();
    quitCleanupStarted = true;
    lanServer = null;
    (async () => {
      try { if (typeof server.forfeitHostAndWait === 'function') await server.forfeitHostAndWait(1500); } catch (e) {}
      try { await server.stop(); } catch (e) {}
      quitReady = true;
      app.quit();
    })();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
