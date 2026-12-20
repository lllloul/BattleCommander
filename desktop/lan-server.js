'use strict';

// 空战指挥官 · 桌面版局域网房间中继（仅本机回环/局域网，不连接互联网）
// 与 server.py 的 /api/create /api/join /api/send /api/poll /api/leave 协议兼容：
// 只做两件事：为同房间的两名玩家转发消息，以及通过 UDP 广播让同一局域网的客机按房间号找到房主。
const http = require('http');
const dgram = require('dgram');
const os = require('os');
const crypto = require('crypto');
const net = require('net');

const PROTOCOL = 'battlecommander-lan-v1';
const DEFAULT_DISCOVERY_PORT = 47831;
const MAX_BODY = 512 * 1024;
const MAX_ROOM_TTL_MS = 24 * 60 * 60 * 1000;

function httpError(status, code, message) {
  const e = new Error(message || code);
  e.status = status;
  e.code = code;
  return e;
}

function normalizePeer(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return /^[A-Za-z0-9_-]{1,40}$/.test(s) ? s : null;
}

function normalizeRoom(value) {
  const s = String(value == null ? '' : value).trim();
  return /^\d{4}$/.test(s) ? s : null;
}

function ipToInt(ip) {
  return ip.split('.').reduce((n, part) => ((n << 8) >>> 0) + Number(part), 0) >>> 0;
}

function intToIp(n) {
  return [24, 16, 8, 0].map(shift => (n >>> shift) & 255).join('.');
}

function getInterfaceInfo() {
  const out = [];
  const seen = new Set();
  const all = os.networkInterfaces();
  for (const list of Object.values(all)) {
    for (const item of list || []) {
      if (item.internal) continue;
      if (item.family !== 'IPv4' && item.family !== 4) continue;
      if (!item.address || seen.has(item.address)) continue;
      if (item.address.startsWith('169.254.')) continue;
      seen.add(item.address);
      let score = 9;
      if (item.address.startsWith('192.168.')) score = 0;
      else if (item.address.startsWith('10.')) score = 1;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(item.address)) score = 2;
      out.push({ address: item.address, netmask: item.netmask, score });
    }
  }
  out.sort((a, b) => a.score - b.score);
  return out;
}

function getLanAddresses() {
  return getInterfaceInfo().map(x => x.address);
}

function getBroadcastTargets() {
  const targets = new Set(['127.0.0.1', '255.255.255.255']);
  for (const info of getInterfaceInfo()) {
    try {
      const ip = ipToInt(info.address);
      const mask = ipToInt(info.netmask);
      const broadcast = (ip | (~mask >>> 0)) >>> 0;
      if (broadcast && broadcast !== ip) targets.add(intToIp(broadcast));
    } catch (e) {}
  }
  return Array.from(targets);
}

function isGlobalIPv6Address(address) {
  const s = String(address || '').toLowerCase();
  if (!net.isIPv6(s)) return false;
  // 仅展示全球单播地址；跳过链路本地、ULA、回环、Teredo/6to4/文档地址。
  const first = parseInt(s.split(':')[0], 16);
  if (!(first >= 0x2000 && first <= 0x3fff)) return false;
  if (s.startsWith('2001:0:')) return false;       // Teredo
  if (s.startsWith('2001:db8:')) return false;     // documentation
  if (s.startsWith('2002:')) return false;          // 6to4 (deprecated)
  return true;
}

function getIpv6InterfaceInfo() {
  const out = [];
  const seen = new Set();
  const all = os.networkInterfaces();
  for (const [name, list] of Object.entries(all)) {
    for (const item of list || []) {
      if (item.internal) continue;
      if (item.family !== 'IPv6' && item.family !== 6) continue;
      if (!isGlobalIPv6Address(item.address) || seen.has(item.address)) continue;
      seen.add(item.address);
      const low = String(name).toLowerCase();
      let score = 9;
      if (low.includes('wlan') || low.includes('wifi') || low.includes('wi-fi') || low.includes('无线')) score = 0;
      else if (low.includes('eth') || low.includes('ethernet') || low.includes('以太网')) score = 2;
      if (/vmnet|vmware|vbox|virtual|docker|veth|radmin|tun|tap/.test(low)) score = 80;
      out.push({ address: item.address, netmask: item.netmask, score });
    }
  }
  out.sort((a, b) => a.score - b.score);
  return out;
}

function getIpv6Addresses() {
  return getIpv6InterfaceInfo().map(x => x.address);
}

function isLocalPeerAddress(value) {
  let s = String(value || '').toLowerCase().replace(/%.*$/, '');
  if (s.startsWith('::ffff:')) s = s.slice(7);
  if (s === '::1' || s === '127.0.0.1' || /^127\./.test(s)) return true;
  if (/^10\./.test(s) || /^192\.168\./.test(s) || /^172\.(1[6-9]|2\d|3[01])\./.test(s) || /^169\.254\./.test(s)) return true;
  // 100.64.0.0/10 是共享地址段（CGNAT/Tailscale 等虚拟局域网常用），不是公网单播。
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(s)) return true;
  if (/^fe[89ab][0-9a-f]:/.test(s)) return true; // IPv6 link-local
  if (s.startsWith('fc') || s.startsWith('fd')) return true; // IPv6 unique-local
  return false;
}

function closeHttpServer(server) {
  return new Promise(resolve => {
    if (!server) { resolve(); return; }
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    try { if (server.closeAllConnections) server.closeAllConnections(); } catch (e) {}
    try { server.close(finish); } catch (e) { finish(); }
    setTimeout(finish, 800).unref();
  });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(httpError(413, 'payload_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const value = raw ? JSON.parse(raw) : {};
        resolve(value && typeof value === 'object' ? value : {});
      } catch (e) {
        reject(httpError(400, 'bad_json'));
      }
    });
    req.on('error', reject);
  });
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Private-Network': 'true',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return;
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, Object.assign({}, CORS_HEADERS, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length
  }));
  res.end(body);
}

class LanRoom {
  constructor(id, hostPeer) {
    this.id = id;
    this.hostPeer = hostPeer;
    this.matchId = crypto.randomBytes(6).toString('hex');
    this.inboxes = new Map();
    this.waiters = new Set();
    this.closed = false;
    this.createdAt = Date.now();
    this.lastActive = Date.now();
    this.addPeer(hostPeer);
  }

  addPeer(peer) {
    if (this.inboxes.has(peer)) return 'ok';
    if (this.inboxes.size >= 2) return 'full';
    if (this.closed) return 'closed';
    this.inboxes.set(peer, { queue: [], seq: 0 });
    this.lastActive = Date.now();
    return 'ok';
  }

  take(peer, since) {
    const inbox = this.inboxes.get(peer);
    if (!inbox) return null;
    while (inbox.queue.length && inbox.queue[0].seq <= since) inbox.queue.shift();
    if (!inbox.queue.length) return null;
    const msgs = [];
    let next = since;
    while (inbox.queue.length) {
      const item = inbox.queue.shift();
      next = item.seq;
      msgs.push(item.msg);
    }
    this.lastActive = Date.now();
    return { msgs, next };
  }

  send(sender, msg) {
    if (this.closed) return 'closed';
    if (!this.inboxes.has(sender)) return 'not_in_room';
    for (const [peer, inbox] of this.inboxes) {
      if (peer === sender) continue;
      inbox.queue.push({ seq: ++inbox.seq, msg });
      this.resolveWaiters(peer);
    }
    this.lastActive = Date.now();
    return 'ok';
  }

  resolveWaiters(peer) {
    for (const waiter of Array.from(this.waiters)) {
      if (waiter.peer !== peer) continue;
      const result = this.take(peer, waiter.since);
      if (!result) continue;
      clearTimeout(waiter.timer);
      this.waiters.delete(waiter);
      sendJson(waiter.res, 200, result);
    }
  }

  failWaiters(peer) {
    for (const waiter of Array.from(this.waiters)) {
      if (peer != null && waiter.peer !== peer) continue;
      clearTimeout(waiter.timer);
      this.waiters.delete(waiter);
      sendJson(waiter.res, 404, { error: 'not_in_room' });
    }
  }

  poll(peer, since, timeout, res) {
    if (this.closed || !this.inboxes.has(peer)) {
      sendJson(res, 404, { error: 'not_in_room' });
      return;
    }
    const immediate = this.take(peer, since);
    if (immediate) {
      sendJson(res, 200, immediate);
      return;
    }
    if (!(timeout > 0)) {
      sendJson(res, 200, { msgs: [], next: since });
      return;
    }
    const waiter = { peer, since, res, timer: null };
    this.waiters.add(waiter);
    waiter.timer = setTimeout(() => {
      if (!this.waiters.has(waiter)) return;
      this.waiters.delete(waiter);
      sendJson(res, 200, { msgs: [], next: since });
    }, Math.min(timeout, 25) * 1000);
    res.on('close', () => {
      if (!this.waiters.has(waiter)) return;
      clearTimeout(waiter.timer);
      this.waiters.delete(waiter);
    });
  }

  leave(peer, forfeit) {
    if (!this.inboxes.has(peer)) return { removed: false, empty: this.inboxes.size === 0 };
    if (forfeit) {
      const limit = Math.max(1, Math.min(999, Number.isFinite(Number(forfeit.rounds)) ? Number(forfeit.rounds) : 1));
      this.send(peer, { type: 'surrender', reason: String(forfeit.reason || 'page_closed').slice(0, 32) || 'page_closed', rounds: limit });
    }
    this.inboxes.delete(peer);
    this.failWaiters(peer);
    this.lastActive = Date.now();
    return { removed: true, empty: this.inboxes.size === 0 };
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.failWaiters(null);
    this.inboxes.clear();
  }
}

class LanServer {
  constructor(options) {
    options = options || {};
    const n = Number(options.discoveryPort || process.env.BATTLE_LAN_DISCOVERY_PORT || DEFAULT_DISCOVERY_PORT);
    this.discoveryPort = Number.isInteger(n) && n > 0 && n < 65536 ? n : DEFAULT_DISCOVERY_PORT;
    this.rooms = new Map();
    this.httpServer = null;
    this.http6Server = null;
    this.udpSocket = null;
    this.port = 0;
    this.started = false;
    this.ipv6Listening = false;
    this.ipv6Error = null;
    // IPv6 全局地址对应的邀请路径会带此随机口令；远程（非私有/本地）请求必须带它。
    this.remoteToken = crypto.randomBytes(16).toString('hex');
  }

  info() {
    const addresses = getLanAddresses();
    const ipv6Addresses = this.ipv6Listening ? getIpv6Addresses() : [];
    const ipv6Urls = this.ipv6Listening
      ? ipv6Addresses.map(address => 'http://[' + address + ']:' + this.port + '/t/' + this.remoteToken)
      : [];
    return {
      ok: true,
      port: this.port,
      discoveryPort: this.discoveryPort,
      addresses,
      primaryAddress: addresses[0] || '127.0.0.1',
      localUrl: 'http://127.0.0.1:' + this.port,
      ipv6Listening: this.ipv6Listening,
      ipv6Addresses,
      ipv6Urls,
      ipv6Error: this.ipv6Error
    };
  }

  async start() {
    if (this.started) return this.info();
    const onRequest = (req, res) => {
      Promise.resolve(this.handleRequest(req, res)).catch(err => {
        if (!res.headersSent) sendJson(res, err.status || 500, { error: err.code || 'server_error' });
        else try { res.end(); } catch (e) {}
      });
    };
    const server = http.createServer(onRequest);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '0.0.0.0', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
    this.httpServer = server;
    this.port = server.address().port;
    server.on('error', () => {});

    // 同一端口另开 IPv6-only 监听，IPv4 与 IPv6 共用同一份房间状态。
    // 某些机器/Node 不支持 IPv6 时自动退回纯 IPv4，不影响原局域网功能。
    this.http6Server = null;
    this.ipv6Listening = false;
    this.ipv6Error = null;
    const server6 = http.createServer(onRequest);
    try {
      await new Promise((resolve, reject) => {
        const onError = err => { server6.removeListener('listening', onListening); reject(err); };
        const onListening = () => { server6.removeListener('error', onError); resolve(); };
        server6.once('error', onError);
        server6.once('listening', onListening);
        server6.listen({ port: this.port, host: '::', ipv6Only: true });
      });
      this.http6Server = server6;
      this.ipv6Listening = true;
      server6.on('error', () => {});
    } catch (err) {
      this.ipv6Error = err && err.code ? String(err.code) : 'ipv6_bind_failed';
      try { server6.close(); } catch (e) {}
    }

    const udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    try {
      await new Promise((resolve, reject) => {
        const onError = err => { udp.removeListener('listening', onListening); reject(err); };
        const onListening = () => { udp.removeListener('error', onError); resolve(); };
        udp.once('error', onError);
        udp.once('listening', onListening);
        udp.bind(this.discoveryPort, '0.0.0.0');
      });
    } catch (err) {
      await closeHttpServer(server);
      await closeHttpServer(server6);
      this.httpServer = null;
      this.http6Server = null;
      this.ipv6Listening = false;
      try { udp.close(); } catch (e) {}
      const e = new Error('discovery_port_unavailable');
      e.code = 'discovery_port_unavailable';
      e.cause = err;
      throw e;
    }
    this.udpSocket = udp;
    udp.on('error', () => {});
    udp.on('message', (buf, rinfo) => {
      if (buf.length > 2048) return;
      try {
        const msg = JSON.parse(buf.toString('utf8'));
        if (!msg || msg.app !== PROTOCOL || msg.type !== 'discover') return;
        if (!this.rooms.has(msg.room)) return;
        const answer = Buffer.from(JSON.stringify({
          app: PROTOCOL,
          type: 'offer',
          room: msg.room,
          port: this.port,
          hostname: os.hostname().slice(0, 40)
        }), 'utf8');
        udp.send(answer, rinfo.port, rinfo.address, () => {});
      } catch (e) {}
    });
    this.started = true;
    return this.info();
  }

  async stop() {
    if (!this.started) return;
    this.started = false;
    for (const room of this.rooms.values()) room.close();
    this.rooms.clear();
    const udp = this.udpSocket;
    this.udpSocket = null;
    if (udp) {
      try { udp.close(); } catch (e) {}
    }
    const server = this.httpServer;
    this.httpServer = null;
    const server6 = this.http6Server;
    this.http6Server = null;
    this.ipv6Listening = false;
    await closeHttpServer(server);
    await closeHttpServer(server6);
  }

  // 桌面临时主机退出：在关闭自己的本地中继前，把房主的“关闭软件视为投降”
  // 放进客机收件箱，等客机长轮询取走，再让主进程停止服务。
  async forfeitHostAndWait(timeoutMs) {
    const pending = [];
    for (const room of Array.from(this.rooms.values())) {
      if (room.closed || !room.inboxes.has(room.hostPeer)) continue;
      const others = Array.from(room.inboxes.keys()).filter(peer => peer !== room.hostPeer);
      if (!others.length) continue;
      room.leave(room.hostPeer, { reason: 'app_closed', rounds: 1 });
      for (const peer of others) pending.push({ room, peer });
    }
    if (!pending.length) return 0;
    const deadline = Date.now() + Math.max(100, Math.min(5000, Number(timeoutMs) || 1500));
    while (Date.now() < deadline) {
      let waiting = false;
      for (const item of pending) {
        const box = item.room.inboxes.get(item.peer);
        if (box && box.queue.length) { waiting = true; break; }
      }
      if (!waiting) break;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    await new Promise(resolve => setTimeout(resolve, 80));
    return pending.length;
  }

  createRoom(peer) {
    for (let i = 0; i < 9000; i++) {
      const n = 1000 + Math.floor(Math.random() * 9000);
      const id = String(n).padStart(4, '0');
      if (!this.rooms.has(id)) {
        const room = new LanRoom(id, peer);
        this.rooms.set(id, room);
        return room;
      }
    }
    throw httpError(503, 'no_room_available');
  }

  async handleRequest(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }
    let url;
    try { url = new URL(req.url, 'http://127.0.0.1'); } catch (e) { throw httpError(400, 'bad_request'); }
    let path = url.pathname;
    let tokenOK = false;
    const tm = path.match(/^\/t\/([0-9a-f]{32})(\/api\/.*)$/);
    if (tm) {
      if (tm[1] !== this.remoteToken) { sendJson(res, 404, { error: 'not_found' }); return; }
      tokenOK = true;
      path = tm[2];
    }
    if (!tokenOK && path !== '/api/health' && !isLocalPeerAddress(req.socket.remoteAddress)) {
      sendJson(res, 403, { error: 'remote_invite_required' });
      return;
    }
    if (req.method === 'GET' && path === '/api/health') {
      sendJson(res, 200, { ok: true, app: PROTOCOL, rooms: this.rooms.size, time: Date.now() });
      return;
    }
    if (req.method === 'POST') {
      let data;
      try { data = await readJson(req); } catch (e) { sendJson(res, e.status || 400, { error: e.code || 'bad_request' }); return; }
      if (path === '/api/create') {
        const peer = normalizePeer(data.peer);
        if (!peer) { sendJson(res, 400, { error: 'bad_request' }); return; }
        const room = this.createRoom(peer);
        sendJson(res, 200, { room: room.id, matchId: room.matchId });
        return;
      }
      if (path === '/api/join') {
        const peer = normalizePeer(data.peer);
        const id = normalizeRoom(data.room);
        if (!peer || !id) { sendJson(res, 400, { error: 'bad_request' }); return; }
        const room = this.rooms.get(id);
        if (!room || room.closed) { sendJson(res, 404, { error: 'room_not_found' }); return; }
        const status = room.addPeer(peer);
        if (status === 'full') { sendJson(res, 409, { error: 'room_full' }); return; }
        if (status !== 'ok') { sendJson(res, 404, { error: 'room_not_found' }); return; }
        sendJson(res, 200, { ok: true, matchId: room.matchId });
        return;
      }
      if (path === '/api/send') {
        const peer = normalizePeer(data.peer);
        const id = normalizeRoom(data.room);
        if (!peer || !id) { sendJson(res, 400, { error: 'bad_request' }); return; }
        if (!('msg' in data)) { sendJson(res, 400, { error: 'bad_request' }); return; }
        const room = this.rooms.get(id);
        if (!room || room.closed) { sendJson(res, 404, { error: 'room_not_found' }); return; }
        const status = room.send(peer, data.msg);
        if (status === 'ok') { sendJson(res, 200, { ok: true }); return; }
        sendJson(res, 404, { error: status });
        return;
      }
      if (path === '/api/leave') {
        const peer = normalizePeer(data.peer);
        const id = normalizeRoom(data.room);
        if (!peer || !id) { sendJson(res, 400, { error: 'bad_request' }); return; }
        const room = this.rooms.get(id);
        if (!room) { sendJson(res, 200, { ok: true }); return; }
        let forfeit = null;
        if (data.forfeit) {
          let rounds = 1;
          try { rounds = Math.max(1, Math.min(999, parseInt(data.rounds, 10) || 1)); } catch (e) {}
          forfeit = { reason: data.reason, rounds };
        }
        const result = room.leave(peer, forfeit);
        if (result.empty) {
          this.rooms.delete(id);
          room.close();
        }
        sendJson(res, 200, { ok: true });
        return;
      }
      sendJson(res, 404, { error: 'not_found' });
      return;
    }
    if (req.method === 'GET' && path === '/api/poll') {
      const peer = normalizePeer(url.searchParams.get('peer'));
      const id = normalizeRoom(url.searchParams.get('room'));
      if (!peer || !id) { sendJson(res, 400, { error: 'bad_request' }); return; }
      let since = Number(url.searchParams.get('since') || 0);
      let timeout = Number(url.searchParams.get('timeout') || 20);
      if (!Number.isFinite(since) || since < 0) since = 0;
      if (!Number.isFinite(timeout) || timeout < 0) timeout = 0;
      timeout = Math.min(timeout, 20);
      const room = this.rooms.get(id);
      if (!room || room.closed) { sendJson(res, 404, { error: 'room_not_found' }); return; }
      room.poll(peer, since, timeout, res);
      return;
    }
    sendJson(res, 404, { error: 'not_found' });
  }
}

function parseManualAddress(value) {
  let s = String(value == null ? '' : value).trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:') return null;
    if (!u.hostname) return null;
    if (u.username || u.password) return null;
    let path = u.pathname || '';
    if (path === '/') path = '';
    if (path && !/^\/t\/[0-9a-f]{32}\/?$/.test(path)) return null;
    if (path.endsWith('/')) path = path.slice(0, -1);
    return 'http://' + u.host + path;
  } catch (e) { return null; }
}

function discoverRoom(room, options) {
  options = options || {};
  const id = normalizeRoom(room);
  if (!id) return Promise.resolve({ ok: false, reason: 'bad_room' });
  const addressText = String(options.address == null ? '' : options.address).trim();
  if (addressText) {
    const manual = parseManualAddress(addressText);
    if (!manual) return Promise.resolve({ ok: false, reason: 'bad_address' });
    return Promise.resolve({ ok: true, manual: true, base: manual, room: id });
  }
  const port = Number(options.discoveryPort || process.env.BATTLE_LAN_DISCOVERY_PORT || DEFAULT_DISCOVERY_PORT);
  const timeout = Math.max(500, Math.min(10000, Number(options.timeoutMs) || 2600));
  return new Promise(resolve => {
    const sock = dgram.createSocket('udp4');
    let done = false;
    let timer = null;
    let interval = null;
    const finish = result => {
      if (done) return;
      done = true;
      if (interval) clearInterval(interval);
      if (timer) clearTimeout(timer);
      try { sock.close(); } catch (e) {}
      resolve(result);
    };
    sock.on('error', () => finish({ ok: false, reason: 'network_error' }));
    sock.on('message', (buf, rinfo) => {
      if (buf.length > 2048) return;
      try {
        const msg = JSON.parse(buf.toString('utf8'));
        if (!msg || msg.app !== PROTOCOL || msg.type !== 'offer' || msg.room !== id) return;
        const p = Number(msg.port);
        if (!Number.isInteger(p) || p <= 0 || p > 65535) return;
        const host = rinfo.address.includes(':') ? '[' + rinfo.address + ']' : rinfo.address;
        finish({ ok: true, manual: false, base: 'http://' + host + ':' + p, room: id, host: rinfo.address, port: p });
      } catch (e) {}
    });
    sock.bind(0, '0.0.0.0', () => {
      try { sock.setBroadcast(true); } catch (e) {}
      const packet = Buffer.from(JSON.stringify({ app: PROTOCOL, type: 'discover', room: id }), 'utf8');
      const send = () => {
        for (const host of getBroadcastTargets()) {
          try { sock.send(packet, port, host, () => {}); } catch (e) {}
        }
      };
      send();
      interval = setInterval(send, 350);
      timer = setTimeout(() => finish({ ok: false, reason: 'not_found' }), timeout);
    });
  });
}

module.exports = {
  LanServer, discoverRoom, getLanAddresses, getIpv6Addresses, parseManualAddress,
  isLocalPeerAddress, isGlobalIPv6Address, PROTOCOL, DEFAULT_DISCOVERY_PORT
};
