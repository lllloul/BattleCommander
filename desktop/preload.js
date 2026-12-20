'use strict';

// 只暴露“服务器地址”这一条不可变配置给页面。不暴露 Node/Electron API。
const { contextBridge, ipcRenderer } = require('electron');
const DEFAULT_API_BASE = ''; // 公开版不内置在线服务器
const PREFIX = '--battle-api-base=';
const arg = process.argv.find(a => a.startsWith(PREFIX));
let apiBase = String((arg ? arg.slice(PREFIX.length) : '') || process.env.BATTLE_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, '');
if (!/^https?:\/\//i.test(apiBase)) apiBase = DEFAULT_API_BASE;

contextBridge.exposeInMainWorld('BattleDesktop', Object.freeze({
  desktop: true,
  apiBase,
  version: '3.34.0'
}));

// 局域网联机桥：只能调用主进程提供的三个受限操作，不暴露 Node/Electron。
contextBridge.exposeInMainWorld('BattleLAN', Object.freeze({
  available: true,
  host: () => ipcRenderer.invoke('battle-lan:host'),
  stop: () => ipcRenderer.invoke('battle-lan:stop'),
  discover: (room, address) => ipcRenderer.invoke('battle-lan:discover', {
    room: String(room == null ? '' : room),
    address: String(address == null ? '' : address)
  })
}));
