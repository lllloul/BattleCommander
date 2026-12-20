/* ===== src/app/16b-social.js · 4.0 在线玩家列表 / PvP 邀请（地图选择·等待·同意/拒绝/5min屏蔽/取消/30s）/ PvP 战绩历史 ===== */
var SOCIAL = {
  pollTimer: null, inboxBusy: false, lastPresence: '', clockOffset: 0, serverNow: 0,
  listOpen: false, listTimer: null,
  incoming: null, incomingShown: null, outgoing: null, handled: {},
  layerMode: null, layerInvite: null, layerExpires: 0, waitingId: null, layerTick: null, mapTarget: null,
  cooldownUntil: 0, historyBack: '', historyName: ''
};
var SOCIAL_MAP_KEYS = ['small', 'medium', 'large'];
var SOCIAL_MAP_BUDGET = {small: 450, medium: 600, large: 750};

function socialMapInfo(key) {
  var i = SOCIAL_MAP_KEYS.indexOf(key);
  if (i < 0 || !MAPS[i]) return null;
  return {key: key, c: MAPS[i].c, r: MAPS[i].r, name: MAPS[i].name, note: MAPS[i].note, budget: SOCIAL_MAP_BUDGET[key] || 0};
}
function socialMapLabel(cols, rows) {
  for (var i = 0; i < MAPS.length; i++) if (MAPS[i].c === cols && MAPS[i].r === rows) return MAPS[i].name;
  return cols + '×' + rows;
}
function socialFmtDur(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}
function socialEnc(s) { return encodeURIComponent(String(s == null ? '' : s)); }
function socialNowMs() { return Date.now() + (SOCIAL.clockOffset || 0); }
function socialRemaining(expires) { return Math.max(0, Math.ceil((Number(expires || 0) * 1000 - socialNowMs()) / 1000)); }
function socialPost(path, body) {
  return fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {})})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
      if (!r.ok) { var e = new Error(j.message || j.error || ('HTTP ' + r.status)); e.code = j.error; e.status = r.status; e.data = j; throw e; }
      return j;
    }); });
}
function socialReasonText(reason) {
  if (reason === 'inviter_left') return '对方已离线';
  if (reason === 'target_left') return '对方已离线';
  if (reason === 'inviter_busy') return '对方已开始其他游戏';
  if (reason === 'target_busy') return '对方已开始其他游戏';
  if (reason === 'timeout') return '对方未在 30 秒内回应';
  if (reason === 'cancelled_by_inviter') return '邀请已取消';
  return '邀请已失效';
}

/* ---------- 在线状态上报 ---------- */
function socialCurrentPresence() {
  if (!S.user || !Store.online || !S.user.uid) return null;
  if (Net.lan) return null;
  if (Net.room && (Net.role === 'host' || Net.role === 'guest')) return {state: 'pvp', room: String(Net.room)};
  if (S.mode === 'ai' || S.mode === 'tutorial') return {state: 'pve', room: ''};
  return {state: 'idle', room: ''};
}
function syncPresence(force) {
  if (!S.user || !Store.online || !S.user.uid) return null;
  var p = socialCurrentPresence(); if (!p) return null;
  S.presence = {state: p.state, room: p.room};
  var sig = p.state + '|' + p.room;
  if (!force && sig === SOCIAL.lastPresence) return p;
  SOCIAL.lastPresence = sig;
  try {
    fetch('/api/presence', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name: S.user.name, sid: SID, state: p.state, room: p.room})}).catch(function(){});
  } catch (e) {}
  return p;
}

/* ---------- 邀请层基础 ---------- */
function socialLayerOpen() { return $('inviteLayer') && !$('inviteLayer').classList.contains('hidden'); }
function socialCloseInvite() {
  var l = $('inviteLayer'); if (l) l.classList.add('hidden');
  var b = $('inviteBox'); if (b) b.innerHTML = '';
  if (SOCIAL.layerTick) { clearInterval(SOCIAL.layerTick); SOCIAL.layerTick = null; }
  SOCIAL.layerMode = null; SOCIAL.layerInvite = null; SOCIAL.layerExpires = 0; SOCIAL.waitingId = null; SOCIAL.mapTarget = null;
}
function socialEnsureTick() {
  if (SOCIAL.layerTick) return;
  SOCIAL.layerTick = setInterval(function(){
    if (!socialLayerOpen()) { clearInterval(SOCIAL.layerTick); SOCIAL.layerTick = null; return; }
    var rem = SOCIAL.layerExpires ? socialRemaining(SOCIAL.layerExpires) : 0;
    var nodes = document.querySelectorAll('[data-inv-remain]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = String(rem);
    if (SOCIAL.layerMode === 'incoming' && SOCIAL.layerExpires && rem <= 0) {
      SOCIAL.incoming = null; SOCIAL.incomingShown = null; socialCloseInvite(); toast('邀请已超时');
    } else if (SOCIAL.layerMode === 'waiting' && SOCIAL.layerExpires && rem <= 0) {
      // 等待服务器把该邀请标为 expired 并关闭窗口（最多 ~1s）
      var cc = document.getElementById('invWaitCancel'); if (cc) cc.disabled = true;
    }
  }, 200);
}
function socialSetErr(id, msg) { var e = $(id); if (e) e.textContent = msg || ''; }
function socialShowNotice(title, html) {
  SOCIAL.layerMode = 'notice'; SOCIAL.layerExpires = 0; SOCIAL.layerInvite = null;
  $('inviteBox').innerHTML = '<h2>' + escS(title) + '</h2><div class="invite-notice">' + html + '</div><div class="row"><button type="button" id="invNoticeOk" class="primary">知道了</button></div>';
  $('inviteLayer').classList.remove('hidden');
  $('invNoticeOk').onclick = function(){ socialCloseInvite(); };
}

/* ---------- 在线列表 ---------- */
function socialStopListTimer() {
  if (SOCIAL.listTimer) { clearInterval(SOCIAL.listTimer); SOCIAL.listTimer = null; }
}
function socialCloseOnlineList() {
  SOCIAL.listOpen = false; socialStopListTimer();
  var b = $('obox'); if (b) b.classList.remove('hist-box');
  hideOverlay();
}
function socialOnlineActionHtml(p, meIdle) {
  if (S.user && p.name === S.user.name) return '<span class="ol-none">自己</span>';
  if (p.state !== 'idle') return '<span class="ol-none">—</span>';
  if (p.allowInvite === false) return '<span class="ol-none">不接受邀请</span>';
  if (SOCIAL.outgoing && SOCIAL.outgoing.status === 'pending' && SOCIAL.outgoing.to === p.name) return '<button type="button" class="ol-invite" disabled>邀请中…</button>';
  if (!meIdle) return '<span class="ol-none">非空闲</span>';
  var cd = Math.ceil((SOCIAL.cooldownUntil - Date.now()) / 1000);
  if (cd > 0) return '<button type="button" class="ol-invite" disabled>冷却 ' + cd + 's</button>';
  return '<button type="button" class="ol-invite" data-invite="' + escS(p.name) + '">邀请对战</button>';
}
function socialOnlineMeIdle(players) {
  var me = S.user ? S.user.name : '';
  var meP = null; for (var i = 0; i < players.length; i++) if (players[i].name === me) meP = players[i];
  return !meP || meP.state === 'idle';
}
function socialOnlineCells(p, meIdle) {
  var stateHtml, durHtml = '—', roomHtml = '—';
  if (p.state === 'pve') { stateHtml = '<span class="st-badge st-pve">PvE 游玩中</span>'; durHtml = '<span class="ol-dur">' + socialFmtDur(p.duration) + '</span>'; }
  else if (p.state === 'pvp') { stateHtml = '<span class="st-badge st-pvp">PvP 对战中</span>'; durHtml = '<span class="ol-dur">' + socialFmtDur(p.duration) + '</span>'; roomHtml = p.room ? '<span class="ol-room">' + escS(p.room) + '</span>' : '—'; }
  else { stateHtml = '<span class="st-badge st-idle">空闲中</span>'; }
  return '<td>' + Number(p.uid || 0) + '</td><td><button type="button" class="ol-name" data-history="' + escS(p.name) + '">' + escS(p.name) + '</button>' + (p.allowInvite === false ? ' <span class="adm-sub">· 不接受邀请</span>' : '') + '</td><td>' + stateHtml + '</td><td>' + durHtml + '</td><td>' + roomHtml + '</td><td>' + socialOnlineActionHtml(p, meIdle) + '</td>';
}
function socialOnlineRowHtml(p, meIdle) {
  return '<tr data-olname="' + escS(p.name) + '">' + socialOnlineCells(p, meIdle) + '</tr>';
}
function socialRenderOnline(players, now) {
  var meIdle = socialOnlineMeIdle(players);
  var html = '<div class="hist-table-wrap" id="onlineWrap"><table class="adm-table online-table"><thead><tr><th>UID</th><th>玩家</th><th>状态</th><th>游玩时长</th><th>房间号</th><th>操作</th></tr></thead><tbody>';
  if (!players.length) html += '<tr><td colspan="6" class="hist-empty">当前没有在线玩家</td></tr>';
  players.forEach(function(p){ html += socialOnlineRowHtml(p, meIdle); });
  html += '</tbody></table></div>';
  return html;
}
// 手机端在线列表可横向滑动：轮询时不要重建外层滚动容器（否则 scrollLeft 被重置，滑到右侧列后立刻弹回）。
// 同名玩家行原地更新；行数/名单变化时也只替换 tbody，并恢复横向与纵向滚动位置。
function socialPatchOnline(wrap, players) {
  var tbody = wrap.querySelector('tbody'); if (!tbody) return false;
  var meIdle = socialOnlineMeIdle(players);
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr[data-olname]'));
  var byName = {}; rows.forEach(function(tr){ byName[tr.getAttribute('data-olname')] = tr; });
  var same = rows.length === players.length && players.every(function(p){ return !!byName[p.name]; });
  if (!same) {
    tbody.innerHTML = players.length ? players.map(function(p){ return socialOnlineRowHtml(p, meIdle); }).join('') : '<tr><td colspan="6" class="hist-empty">当前没有在线玩家</td></tr>';
    return true;
  }
  players.forEach(function(p, i){
    var tr = byName[p.name];
    var cells = socialOnlineCells(p, meIdle);
    if (tr._olCells !== cells) { tr.innerHTML = cells; tr._olCells = cells; }
    if (tbody.children[i] !== tr) tbody.appendChild(tr);
  });
  return true;
}
function socialFetchOnline(initial) {
  fetch('/api/online/list', {cache: 'no-store'}).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){
    if (!SOCIAL.listOpen) return;
    var body = $('onlineBody'); if (!body) return;
    var wrap = document.getElementById('onlineWrap');
    var kept = !!(wrap && wrap.querySelector('tbody'));
    var oldLeft = wrap ? wrap.scrollLeft : 0;
    var oldTop = wrap ? wrap.scrollTop : 0;
    var players = j.players || [];
    if (kept) socialPatchOnline(wrap, players);
    else {
      body.innerHTML = socialRenderOnline(players, j.now || 0);
      var w2 = document.getElementById('onlineWrap');
      if (w2) { if (oldLeft) w2.scrollLeft = oldLeft; if (oldTop) w2.scrollTop = oldTop; }
    }
    var cnt = $('onlineCount'); if (cnt) { var txt = '当前在线 ' + (j.online || 0) + ' 人'; if (cnt.textContent !== txt) cnt.textContent = txt; }
  }).catch(function(){
    var body = $('onlineBody'); if (body && !body.querySelector('table')) body.innerHTML = '<div class="hist-empty">在线玩家获取失败，稍后自动重试…</div>';
  });
}
function openOnlineList() {
  if (loginRequired('请先登录在线账号后查看在线玩家')) return;
  if (!S.user) { toast('请先登录'); return; }
  if (!Store.online) { toast('离线模式无法查看在线玩家'); return; }
  SOCIAL.listOpen = true;
  var box = $('obox'); box.classList.add('hist-box');
  box.innerHTML = '<h2>在线玩家</h2><div class="hist-sub">点击玩家名查看 PvP 历史战绩 · 向空闲玩家发出对战邀请（同一玩家每 30 秒最多一次）</div>' +
    '<div class="online-tools"><span class="online-tip" id="onlineCount">加载中…</span><span class="sp"></span><button type="button" id="onlineRefresh" class="ol-refresh">刷新</button><button type="button" id="onlineClose">关闭</button></div>' +
    '<div id="onlineBody"><div class="hist-empty">加载中…</div></div>';
  $('overlay').classList.remove('hidden');
  $('onlineCount').textContent = '当前在线 …';
  $('onlineRefresh').onclick = function(){ socialFetchOnline(false); };
  $('onlineClose').onclick = socialCloseOnlineList;
  socialFetchOnline(true);
  socialStopListTimer();
  SOCIAL.listTimer = setInterval(function(){
    if (!SOCIAL.listOpen || !document.querySelector('#obox .online-box, #obox #onlineBody') || $('overlay').classList.contains('hidden')) { socialStopListTimer(); SOCIAL.listOpen = false; return; }
    socialFetchOnline(false);
  }, 1000);
  try { socialPollInbox(); } catch (e) {}
}

/* ---------- 邀请：发送 / 等待 / 来邀 ---------- */
function socialOpenInviteMap(target) {
  if (!S.user) return;
  if (!target || target === S.user.name) return;
  var cd = Math.ceil((SOCIAL.cooldownUntil - Date.now()) / 1000);
  if (cd > 0) { toast('对战请求每 30 秒最多发送一次，请 ' + cd + ' 秒后再试'); return; }
  SOCIAL.mapTarget = target; SOCIAL.layerMode = 'map'; SOCIAL.layerExpires = 0; SOCIAL.layerInvite = null;
  var h = '<h2>邀请对战</h2><p>向 <b class="invite-big-name" data-no-i18n>' + escS(target) + '</b> 发出对战邀请</p><div class="invite-sub">选择地图大小（对方有 30 秒时间选择同意或拒绝）</div><div class="invite-maplist">';
  MAPS.forEach(function(m, i){ h += '<button type="button" class="invite-map-btn" data-mk="' + SOCIAL_MAP_KEYS[i] + '"><span>' + escS(m.name) + ' · 预算 $' + SOCIAL_MAP_BUDGET[SOCIAL_MAP_KEYS[i]] + '</span><small>' + escS(m.note) + '</small></button>'; });
  h += '</div><div class="adm-err" id="invErr"></div><div class="row"><button type="button" id="invMapCancel">取消</button></div>';
  $('inviteBox').innerHTML = h; $('inviteLayer').classList.remove('hidden');
  $('invMapCancel').onclick = function(){ socialCloseInvite(); };
  var btns = $('inviteBox').querySelectorAll('.invite-map-btn');
  btns.forEach(function(btn){ btn.onclick = function(){
    if (SOCIAL.layerMode !== 'map' || SOCIAL.mapTarget !== target) return;
    var mk = btn.getAttribute('data-mk');
    btns.forEach(function(x){ x.disabled = true; });
    socialSetErr('invErr', '');
    socialPost('/api/invite/send', {name: S.user.name, sid: SID, target: target, mapKey: mk, peer: Net.id}).then(function(j){
      if (SOCIAL.layerMode !== 'map' || SOCIAL.mapTarget !== target) return;
      var inv = j.invite;
      SOCIAL.outgoing = inv; SOCIAL.handled[inv.id] = 'pending';
      if (j.cooldownRemaining) SOCIAL.cooldownUntil = Date.now() + j.cooldownRemaining * 1000 + 150;
      SOCIAL.waitingId = inv.id; SOCIAL.layerMode = 'waiting'; SOCIAL.layerInvite = inv; SOCIAL.layerExpires = inv.expires;
      socialShowWaiting(inv);
    }).catch(function(e){
      if (e.data && e.data.retryIn) SOCIAL.cooldownUntil = Date.now() + Number(e.data.retryIn || 0) * 1000 + 150;
      if (SOCIAL.layerMode === 'map') { socialSetErr('invErr', e.message || '发送邀请失败'); btns.forEach(function(x){ x.disabled = false; }); }
    });
  }; });
  socialEnsureTick();
}
function socialShowWaiting(inv) {
  SOCIAL.layerMode = 'waiting'; SOCIAL.layerInvite = inv; SOCIAL.layerExpires = inv.expires; SOCIAL.waitingId = inv.id;
  var mi = socialMapInfo(inv.mapKey);
  $('inviteBox').innerHTML = '<h2>等待对方回应</h2><p>已向 <b class="invite-big-name" data-no-i18n>' + escS(inv.to) + '</b> 发出对战邀请</p>' +
    '<div class="invite-map">地图：<b>' + escS(inv.mapName || (mi ? mi.name : '')) + '</b>' + (mi ? ' · 预算 $' + mi.budget : '') + '</div>' +
    '<div class="invite-count">等待对方选择… 剩余 <b data-inv-remain>' + socialRemaining(inv.expires) + '</b> 秒</div>' +
    '<p class="invite-sub">对方同意后将自动进入对局；关闭窗口会取消邀请。</p><div class="row"><button type="button" id="invWaitCancel">取消邀请</button></div>';
  $('inviteLayer').classList.remove('hidden');
  $('invWaitCancel').onclick = function(){ socialCancelWaiting(); };
  socialEnsureTick();
}
function socialCancelWaiting() {
  var inv = SOCIAL.layerInvite; if (!inv) { socialCloseInvite(); return; }
  SOCIAL.handled[inv.id] = 'cancelled';
  if (SOCIAL.outgoing && SOCIAL.outgoing.id === inv.id) SOCIAL.outgoing = null;
  socialCloseInvite();
  socialPost('/api/invite/cancel', {name: S.user.name, sid: SID, id: inv.id}).catch(function(){});
}
function socialShowIncoming(inc) {
  SOCIAL.layerMode = 'incoming'; SOCIAL.layerInvite = inc; SOCIAL.layerExpires = inc.expires; SOCIAL.incomingShown = inc.id;
  var mi = socialMapInfo(inc.mapKey);
  $('inviteBox').innerHTML = '<h2>对战邀请</h2><p><b class="invite-big-name" data-no-i18n>' + escS(inc.from) + '</b> 邀请你对战</p>' +
    '<div class="invite-map">地图：<b>' + escS(inc.mapName || (mi ? mi.name : '')) + '</b>' + (mi ? ' · 预算 $' + mi.budget : '') + '</div>' +
    '<div class="invite-count">请在 <b data-inv-remain>' + socialRemaining(inc.expires) + '</b> 秒内选择同意或拒绝</div>' +
    '<label class="invite-check"><input type="checkbox" id="invBlock"><span>5 分钟内不接受该玩家邀请（勾选后点「拒绝」生效）</span></label>' +
    '<div class="adm-err" id="invErr"></div><div class="row"><button type="button" id="invReject">拒绝</button><button type="button" class="primary" id="invAccept">同意</button></div>';
  $('inviteLayer').classList.remove('hidden');
  $('invAccept').onclick = function(){
    if (this.disabled) return; this.disabled = true; $('invReject').disabled = true;
    socialPost('/api/invite/respond', {name: S.user.name, sid: SID, id: inc.id, accept: true, peer: Net.id}).then(function(j){
      SOCIAL.incoming = null; SOCIAL.incomingShown = null;
      socialEnterInviteRoom(j, 'guest');
    }).catch(function(e){
      this.disabled = false; $('invReject').disabled = false;
      if (e.status === 410 || e.status === 404) { SOCIAL.incoming = null; SOCIAL.incomingShown = null; socialCloseInvite(); toast('邀请已失效'); }
      else socialSetErr('invErr', '接受失败：' + (e.message || '请稍后再试'));
    }.bind(this));
  };
  $('invReject').onclick = function(){
    if (this.disabled) return; this.disabled = true; $('invAccept').disabled = true;
    var block = !!$('invBlock').checked;
    socialPost('/api/invite/respond', {name: S.user.name, sid: SID, id: inc.id, accept: false, block: block}).then(function(){
      SOCIAL.incoming = null; SOCIAL.incomingShown = null; socialCloseInvite();
      toast(block ? '已拒绝邀请，并设置 5 分钟内不接受该玩家邀请' : '已拒绝对战邀请');
    }).catch(function(e){
      this.disabled = false; $('invAccept').disabled = false;
      if (e.status === 410 || e.status === 404) { SOCIAL.incoming = null; SOCIAL.incomingShown = null; socialCloseInvite(); toast('邀请已失效'); }
      else socialSetErr('invErr', '拒绝失败：' + (e.message || '请稍后再试'));
    }.bind(this));
  };
  socialEnsureTick();
}
function socialHandleIncoming(inc) {
  if (inc && inc.status === 'pending') {
    SOCIAL.incoming = inc;
    if (SOCIAL.layerMode === 'incoming' && SOCIAL.incomingShown === inc.id) return;
    socialShowIncoming(inc);
  } else {
    SOCIAL.incoming = null;
    if (SOCIAL.layerMode === 'incoming') {
      var was = SOCIAL.incomingShown; SOCIAL.incomingShown = null;
      socialCloseInvite();
      if (was) toast('邀请已取消或超时');
    }
  }
}
function socialHandleOutgoing(out) {
  if (!out) return;
  if (out.status === 'pending') {
    SOCIAL.outgoing = out;
    if (SOCIAL.layerMode === 'waiting' && SOCIAL.waitingId === out.id) SOCIAL.layerInvite = out;
    return;
  }
  if (SOCIAL.handled[out.id] === out.status) return;
  SOCIAL.handled[out.id] = out.status;
  if (SOCIAL.outgoing && SOCIAL.outgoing.id === out.id) SOCIAL.outgoing = null;
  var waiting = SOCIAL.layerMode === 'waiting' && SOCIAL.waitingId === out.id;
  if (out.status === 'accepted') {
    // 即使邀请方刚点了取消（窗口已关），只要服务端已同意建房，仍应作为房主进入对局，避免客机空等
    if (waiting) socialCloseInvite();
    socialEnterInviteRoom(out, 'host');
    return;
  }
  if (out.status === 'rejected') {
    if (waiting) socialCloseInvite();
    toast('对方拒绝了你的对战邀请');
    return;
  }
  if (out.status === 'blocked') {
    if (waiting) socialCloseInvite();
    var rem = out.blockRemaining || 300;
    socialShowNotice('邀请被拒绝', '<b class="invite-big-name" data-no-i18n>' + escS(out.to || '对方') + '</b> 拒绝了你的邀请，并勾选了「5 分钟内不接受该玩家邀请」。<br>约 <b>' + socialFmtDur(rem) + '</b> 后可再次邀请。');
    return;
  }
  if (out.status === 'expired') {
    if (waiting) socialCloseInvite();
    toast('对方 30 秒内未回应，邀请已过期');
    return;
  }
  if (out.status === 'cancelled') {
    if (waiting) {
      socialCloseInvite();
      if (out.reason && out.reason !== 'cancelled_by_inviter') toast('邀请已取消：' + socialReasonText(out.reason));
    }
  }
}
function socialPollInbox() {
  if (!S.user || !Store.online || SOCIAL.inboxBusy) return;
  SOCIAL.inboxBusy = true;
  fetch('/api/invite/inbox?name=' + socialEnc(S.user.name) + '&sid=' + socialEnc(SID), {cache: 'no-store'})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) { var e = new Error(j.error || 'inbox'); e.status = r.status; throw e; } return j; }); })
    .then(function(j){
      SOCIAL.inboxBusy = false;
      if (!j || !j.ok) return;
      if (j.serverNow) { SOCIAL.clockOffset = Number(j.serverNow) * 1000 - Date.now(); SOCIAL.serverNow = j.serverNow; }
      if (j.cooldownRemaining) SOCIAL.cooldownUntil = Math.max(SOCIAL.cooldownUntil, Date.now() + Number(j.cooldownRemaining) * 1000 + 150);
      else if (SOCIAL.cooldownUntil && SOCIAL.cooldownUntil < Date.now()) SOCIAL.cooldownUntil = 0;
      // 「接受对战邀请」跟随账户：管理员在后台改完后，在线玩家无需重新登录，轮询即同步到本页设置
      if (typeof j.allowInvite === 'boolean' && S.user) {
        if (!S.user.prefs) S.user.prefs = {};
        if (S.user.prefs.allowInvite !== j.allowInvite || (S.prefs && S.prefs.allowInvite !== j.allowInvite)) {
          S.user.prefs.allowInvite = j.allowInvite;
          if (S.prefs) S.prefs.allowInvite = j.allowInvite;
          var allowCb = document.getElementById('setAllowInvite');
          if (allowCb) allowCb.checked = j.allowInvite;
          toast(j.allowInvite ? '管理员已允许你接受对战邀请' : '管理员已关闭你的对战邀请');
        }
      }
      socialHandleIncoming(j.incoming || null);
      socialHandleOutgoing(j.outgoing || null);
    }).catch(function(){ SOCIAL.inboxBusy = false; });
}
function socialEnterInviteRoom(j, role) {
  socialCloseInvite();
  SOCIAL.incoming = null; SOCIAL.incomingShown = null; SOCIAL.outgoing = null;
  SOCIAL.listOpen = false; socialStopListTimer();
  if (!$('overlay').classList.contains('hidden')) { hideOverlay(); var ob = $('obox'); if (ob) ob.classList.remove('hist-box'); }
  Net.since = 0; Net.room = j.room; Net.role = role; S.role = role; Net.matchId = j.matchId || ''; S.matchId = Net.matchId;
  S.size = {c: Number(j.cols) || 26, r: Number(j.rows) || 54};
  S.oppName = j.opponent || '';
  S.mode = null; S.guestHere = false; S.guestLayout = null; S.hostPlaced = false; S.guestLayout = null; S.lobbyBase = '';
  lobbyShow(j.room, '邀请对战 · ' + S.size.c + '×' + S.size.r, false);
  Net.loop(); syncPresence(true);
  if (role === 'host') {
    setTimeout(function(){
      if (Net.room !== j.room || Net.role !== 'host') return;
      try { Net.send({type: 'go'}); } catch (e) {}
      startRoster('host');
    }, 750);
  } else {
    Net.send({type: 'hello'});
    Net.send({type: 'name', name: S.user ? S.user.name : ''});
  }
}

/* ---------- PvP 历史战绩（公开） ---------- */
function socialCloseHistory(back) {
  var ob = $('obox'); if (ob) ob.classList.remove('hist-box');
  hideOverlay();
  if (back === 'online') openOnlineList();
  else if (back === 'leaderboard') showLeaderboard();
}
function socialHistoryModalHtml(name, j) {
  var rows = j.history || [], sm = j.summary || {};
  var h = '<h2>PvP 历史战绩</h2><div class="hist-sub">玩家 <b class="invite-big-name" data-no-i18n>' + escS(name) + '</b> · PvP ' + Number(sm.games || 0) + ' 场 ' + Number(sm.wins || 0) + ' 胜（' + Number(sm.winRate || 0) + '%） · 共 ' + rows.length + ' 条记录</div>';
  h += '<div class="hist-table-wrap"><table class="adm-table hist-table"><thead><tr><th>时间</th><th>对手</th><th>地图</th><th>结果</th><th>回合数</th></tr></thead><tbody>';
  if (!rows.length) h += '<tr><td colspan="5" class="hist-empty">暂无 PvP 对战记录</td></tr>';
  rows.forEach(function(r){
    h += '<tr><td class="adm-sub">' + escS(r.playedAt || '—') + '</td><td><span class="adm-name">' + escS(r.opponent || '—') + '</span></td><td>' + escS(r.map || '—') + '</td><td><span class="' + (r.result === 'win' ? 'res-win' : 'res-lose') + '">' + (r.result === 'win' ? '胜' : '负') + '</span></td><td>' + (r.rounds ? Number(r.rounds) : '—') + '</td></tr>';
  });
  h += '</tbody></table></div><div class="hist-btns"><button type="button" id="histClose" class="primary">关闭</button></div>';
  return h;
}
function showPvpHistory(name, back) {
  if (!name) return;
  SOCIAL.historyName = name; SOCIAL.historyBack = back || '';
  if (back === 'online') { SOCIAL.listOpen = false; socialStopListTimer(); }
  fetch('/api/pvp_history?name=' + socialEnc(name), {cache: 'no-store'})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) { var e = new Error(j.message || j.error || ('HTTP ' + r.status)); throw e; } return j; }); })
    .then(function(j){
      var box = $('obox'); box.classList.add('hist-box');
      box.innerHTML = socialHistoryModalHtml(name, j);
      $('overlay').classList.remove('hidden');
      $('histClose').onclick = function(){ socialCloseHistory(SOCIAL.historyBack); };
    }).catch(function(e){ toast('获取战绩失败：' + (e.message || '请稍后重试')); });
}

/* ---------- 生命周期 / 轮询 ---------- */
function startSocial() {
  if (!S.user || !Store.online || !S.user.uid) return;
  SOCIAL.handled = {}; SOCIAL.lastPresence = ''; SOCIAL.incoming = null; SOCIAL.incomingShown = null; SOCIAL.outgoing = null;
  SOCIAL.cooldownUntil = 0; SOCIAL.inboxBusy = false;
  syncPresence(true);
  if (SOCIAL.pollTimer) clearInterval(SOCIAL.pollTimer);
  SOCIAL.pollTimer = setInterval(function(){ if (S.user && Store.online) socialPollInbox(); }, 800);
  socialPollInbox();
}
function stopSocial() {
  if (SOCIAL.pollTimer) { clearInterval(SOCIAL.pollTimer); SOCIAL.pollTimer = null; }
  socialStopListTimer(); SOCIAL.listOpen = false;
  socialCloseInvite();
  SOCIAL.incoming = null; SOCIAL.incomingShown = null; SOCIAL.outgoing = null; SOCIAL.lastPresence = ''; SOCIAL.cooldownUntil = 0; SOCIAL.inboxBusy = false;
}

/* ---------- 事件委派 ---------- */
(function(){
  var ol = $('onlineLine');
  if (ol) {
    ol.setAttribute('role', 'button'); ol.setAttribute('tabindex', '0'); ol.setAttribute('title', '点击查看在线玩家');
    ol.addEventListener('click', function(){ if (loginRequired('请先登录在线账号后查看在线玩家')) return; if (Store.online && S.user) openOnlineList(); else if (Store.online) toast('请先登录'); });
    ol.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (loginRequired('请先登录在线账号后查看在线玩家')) return; if (Store.online && S.user) openOnlineList(); } });
  }
  var box = $('obox');
  if (box) box.addEventListener('click', function(e){
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('button'); if (!b) return;
    if (b.id === 'onlineClose') { socialCloseOnlineList(); return; }
    if (b.id === 'histClose') { socialCloseHistory(SOCIAL.historyBack); return; }
    if (b.classList.contains('ol-invite')) { socialOpenInviteMap(b.getAttribute('data-invite') || ''); return; }
    if (b.classList.contains('ol-name') || b.classList.contains('lb-name')) {
      var nm = b.getAttribute('data-history') || '';
      showPvpHistory(nm, b.classList.contains('lb-name') ? 'leaderboard' : 'online');
    }
  });
  var layer = $('inviteLayer');
  if (layer) layer.addEventListener('click', function(e){
    if (e.target !== layer) return;
    if (SOCIAL.layerMode === 'waiting') socialCancelWaiting();
    else if (SOCIAL.layerMode === 'map' || SOCIAL.layerMode === 'notice') socialCloseInvite();
  });
})();

window.BPSocial = {
  state: SOCIAL, syncPresence: syncPresence, openOnlineList: openOnlineList, pollInbox: socialPollInbox,
  showHistory: showPvpHistory, start: startSocial, stop: stopSocial, currentPresence: socialCurrentPresence
};
