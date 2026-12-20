'use strict';
/* ===== src/app/16-admin.js · 管理员菜单（仅 isAdmin 账号显示；查看/更改/删除玩家；删除需再次输入管理员密码） ===== */
var ADMIN = { users: [], q: '', loading: false, msg: '', msgKind: '' };

function updateAdminEntry(){
  var b = $('bAdmin'); if(!b) return;
  var on = !!(S.user && S.user.isAdmin && $('home') && !$('home').classList.contains('hidden'));
  b.classList.toggle('hidden', !on);
}

function adminSetMsg(msg, kind){
  ADMIN.msg = msg || ''; ADMIN.msgKind = kind || '';
  var el = $('adminMsg'); if(!el) return;
  el.textContent = ADMIN.msg;
  el.className = 'admin-msg' + (kind ? ' ' + kind : '');
}

function adminPost(path, payload){
  var body = Object.assign({name: S.user && S.user.name, sid: SID}, payload || {});
  return fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
      if(!r.ok){ var e = new Error(j.message || j.error || ('HTTP ' + r.status)); e.code = j.error; e.status = r.status; throw e; }
      return j;
    }); });
}

function adminFmtPrefs(p){
  p = p || {};
  var langs = {'zh-Hans':'简体中文','zh-Hant':'繁體中文','en':'English','ru':'Русский'};
  var themes = {'default':'经典军绿','ocean':'深海蓝','violet':'暗夜紫','ember':'熔岩橙','crimson':'赤焰红'};
  var parts = [];
  parts.push(langs[p.lang] || p.lang || 'zh-Hans');
  parts.push(themes[p.theme] || p.theme || 'default');
  parts.push((p.volume == null ? 70 : p.volume) + '%');
  parts.push(p.aiWait ? 'AI 等待开' : 'AI 等待关');
  parts.push(p.allowInvite === false ? '不接受对战邀请' : '接受对战邀请');
  return parts.join(' · ');
}

function adminFiltered(){
  var q = (ADMIN.q || '').trim().toLowerCase();
  if(!q) return ADMIN.users.slice();
  return ADMIN.users.filter(function(u){
    return String(u.name || '').toLowerCase().indexOf(q) >= 0 || String(u.uid) === q;
  });
}

function renderAdmin(){
  var who = $('adminWho'), count = $('adminCount'), body = $('adminBody');
  if(who) who.textContent = '当前管理员：' + (S.user ? S.user.name : '') + ' · 共 ' + ADMIN.users.length + ' 人';
  var list = adminFiltered();
  if(count) count.textContent = '显示 ' + list.length + ' / ' + ADMIN.users.length + ' 人' + (ADMIN.q ? '（搜索：' + ADMIN.q + '）' : '');
  if(!body) return;
  if(!list.length){
    body.innerHTML = '<div class="adm-empty">' + (ADMIN.users.length ? '没有匹配的玩家。' : '还没有玩家数据。') + '</div>';
    return;
  }
  var html = '<table class="adm-table"><thead><tr><th>UID</th><th>账号</th><th>密码</th><th>游戏数据</th><th>创建时间</th><th>最后登录</th><th>操作</th></tr></thead><tbody>';
  list.forEach(function(u){
    var isSelf = !!(S.user && u.name === S.user.name);
    var ai = u.ai || {}, pv = u.pvp || {};
    var pw = u.pwSet ? (u.pwViewable ? ('<span class="adm-pw">密码：<b class="adm-pwval" data-no-i18n>' + escS(u.password) + '</b></span><div class="adm-sub">仅管理员可见 · 请勿外传</div>')
                                      : ('<span class="adm-pw none">暂不可查看（旧哈希）</span><div class="adm-sub">玩家下次登录或重置密码后可查看</div>'))
                     : '<span class="adm-pw none">未设置</span>';
    var stats = '<div>AI 积分 <b>' + Number(u.aiPoints || 0) + '</b></div><div class="adm-sub">AI ' + Number(ai.wins || 0) + ' 胜 / ' + Number(ai.games || 0) + ' 场 · PvP ' + Number(pv.wins || 0) + ' 胜 / ' + Number(pv.games || 0) + ' 场</div><div class="adm-sub">' + escS(adminFmtPrefs(u.prefs)) + '</div>';
    var ops = '<button type="button" data-adm="history" data-name="' + escS(u.name) + '">战绩</button><button type="button" data-adm="edit" data-name="' + escS(u.name) + '">更改</button>';
    if(u.isAdmin || isSelf) ops += '<span class="adm-sub" style="align-self:center">管理员</span>';
    else ops += '<button type="button" class="danger" data-adm="delete" data-name="' + escS(u.name) + '">删除</button>';
    html += '<tr>' +
      '<td>' + Number(u.uid || 0) + '</td>' +
      '<td><span class="adm-name" data-no-i18n>' + escS(u.name) + '</span>' + (u.isAdmin ? '<span class="adm-badge">管理员</span>' : '') + '</td>' +
      '<td>' + pw + '</td>' +
      '<td>' + stats + '</td>' +
      '<td class="adm-sub">' + escS(u.createdAt || '—') + '</td>' +
      '<td class="adm-sub">' + escS(u.lastLogin || '—') + '</td>' +
      '<td><div class="adm-ops">' + ops + '</div></td>' +
      '</tr>';
  });
  html += '</tbody></table>';
  body.innerHTML = html;
}

function loadAdminUsers(silent){
  if(!(S.user && S.user.isAdmin)) return;
  ADMIN.loading = true;
  if(!silent) adminSetMsg('加载中…', '');
  adminPost('/api/admin/users', {}).then(function(j){
    ADMIN.loading = false;
    ADMIN.users = j.users || [];
    if(!silent) adminSetMsg('', '');
    renderAdmin();
  }).catch(function(e){
    ADMIN.loading = false;
    if(e.status === 401 || e.status === 403){
      adminSetMsg('登录已失效或没有管理员权限，请重新登录。', 'err');
    } else adminSetMsg('加载失败：' + e.message, 'err');
  });
}

function openAdmin(){
if(loginRequired('请先登录管理员账号后查看管理员列表'))return;
if(!(S.user && S.user.isAdmin)){ toast('仅管理员可访问'); return; }
  ADMIN.q = ''; $('adminSearch').value = '';
  show('admin');
  $('adminWho').textContent = '当前管理员：' + S.user.name;
  adminSetMsg('', '');
  loadAdminUsers();
}

function adminCloseModal(){
  hideOverlay();
  var b = $('obox'); if(b) b.classList.remove('adm-box','hist-box','hist-admin-box');
}

/* ---------- 4.0 管理员编辑玩家 PvP 历史战绩 ---------- */
function adminHistoryRowHtml(r, isNew){
  var idAttr = isNew ? '' : (' data-hid="' + Number(r.id) + '"');
  var nowD = new Date();
  var pad2 = function(n){ return (n < 10 ? '0' : '') + n; };
  var time = isNew ? (nowD.getFullYear() + '-' + pad2(nowD.getMonth() + 1) + '-' + pad2(nowD.getDate()) + ' ' + pad2(nowD.getHours()) + ':' + pad2(nowD.getMinutes()) + ':' + pad2(nowD.getSeconds())) : (r.playedAt || '');
  var opp = isNew ? '' : (r.opponent || '');
  var map = isNew ? '' : (r.map || '');
  var res = isNew ? 'win' : (r.result === 'win' ? 'win' : 'lose');
  var rounds = isNew ? 1 : (Number(r.rounds) || 0);
  return '<tr' + idAttr + (isNew ? ' class="h-newrow" id="histNewRow"' : '') + '>' +
    '<td class="h-id">' + (isNew ? '新' : ('#' + Number(r.id))) + '</td>' +
    '<td><input class="h-time" maxlength="32" value="' + escS(time) + '" placeholder="2026-12-18 20:00:00"></td>' +
    '<td><input class="h-opp" maxlength="16" value="' + escS(opp) + '" placeholder="对手名"></td>' +
    '<td><input class="h-map" maxlength="40" value="' + escS(map) + '" placeholder="地图"></td>' +
    '<td><select class="h-res"><option value="win"' + (res === 'win' ? ' selected' : '') + '>胜</option><option value="lose"' + (res === 'lose' ? ' selected' : '') + '>负</option></select></td>' +
    '<td><input class="h-rounds" type="number" min="0" max="999" step="1" value="' + Number(rounds) + '"></td>' +
    '<td>' + (isNew
      ? '<button type="button" class="histAdd" data-hid="new">添加</button>'
      : '<button type="button" class="histSave">保存</button> <button type="button" class="histDel danger">删除</button>') + '</td>' +
    '</tr>';
}
function adminShowHistory(name, j, msg, isErr){
  var rows = (j && j.history) || [];
  var sm = (j && j.summary) || {};
  var html = '<h2>编辑 PvP 历史战绩</h2>' +
    '<div class="adm-hint">玩家：<b data-no-i18n>' + escS(name) + '</b> · 累计 PvP ' + Number(sm.games || 0) + ' 场 ' + Number(sm.wins || 0) + ' 胜（' + Number(sm.winRate || 0) + '%） · 共 ' + rows.length + ' 条记录<br>可修改每行的时间 / 对手 / 地图 / 结果 / 回合数；这里只编辑历史明细，不会改动账号的累计 PvP 场次与胜场。</div>' +
    '<div class="hist-table-wrap"><table class="adm-table hist-edit-table"><thead><tr><th>ID</th><th>时间</th><th>对手</th><th>地图</th><th>结果</th><th>回合数</th><th>操作</th></tr></thead><tbody>';
  if (!rows.length) html += '<tr><td colspan="7" class="hist-empty">暂无 PvP 历史记录，可在下方新增一条</td></tr>';
  rows.forEach(function(r){ html += adminHistoryRowHtml(r, false); });
  html += adminHistoryRowHtml({}, true);
  html += '</tbody></table></div><div class="hist-edit-msg' + (isErr ? ' err' : '') + '" id="histEditMsg">' + escS(msg || '') + '</div>' +
    '<div class="adm-row-btns"><button type="button" id="admHistClose">关闭</button></div>';
  $('obox').innerHTML = html;
  $('obox').classList.add('adm-box', 'hist-box', 'hist-admin-box');
  $('overlay').classList.remove('hidden');
  $('admHistClose').onclick = adminCloseModal;
  function gather(tr){
    return {
      opponent: (tr.querySelector('.h-opp').value || '').trim(),
      map: (tr.querySelector('.h-map').value || '').trim(),
      result: tr.querySelector('.h-res').value,
      rounds: tr.querySelector('.h-rounds').value,
      playedAt: (tr.querySelector('.h-time').value || '').trim()
    };
  }
  Array.prototype.forEach.call($('obox').querySelectorAll('.histSave'), function(btn){
    btn.onclick = function(){
      var tr = btn.closest('tr'); if (!tr) return;
      var fd = gather(tr); var id = Number(tr.getAttribute('data-hid'));
      btn.disabled = true;
      adminPost('/api/admin/history/save', Object.assign({target: name, id: id}, fd)).then(function(j2){
        adminShowHistory(name, j2, '已保存 #' + id + ' 的历史战绩');
      }).catch(function(e){ adminShowHistory(name, j, '保存失败：' + (e.message || '请稍后再试'), true); });
    };
  });
  Array.prototype.forEach.call($('obox').querySelectorAll('.histDel'), function(btn){
    btn.onclick = function(){
      var tr = btn.closest('tr'); if (!tr) return;
      var id = Number(tr.getAttribute('data-hid')); btn.disabled = true;
      adminPost('/api/admin/history/delete', {target: name, id: id}).then(function(j2){
        adminShowHistory(name, j2, '已删除 #' + id + ' 的历史战绩');
      }).catch(function(e){ adminShowHistory(name, j, '删除失败：' + (e.message || '请稍后再试'), true); });
    };
  });
  var addBtn = $('obox').querySelector('.histAdd');
  if (addBtn) addBtn.onclick = function(){
    var tr = $('histNewRow'); if (!tr) return;
    var fd = gather(tr); addBtn.disabled = true;
    adminPost('/api/admin/history/save', Object.assign({target: name}, fd)).then(function(j2){
      adminShowHistory(name, j2, '已新增历史战绩');
    }).catch(function(e){ adminShowHistory(name, j, '新增失败：' + (e.message || '请稍后再试'), true); });
  };
}
function adminOpenHistory(name){
  adminPost('/api/admin/history/list', {target: name}).then(function(j){
    adminShowHistory(name, j, '');
  }).catch(function(e){
    adminSetMsg('读取历史战绩失败：' + (e.message || '请稍后再试'), 'err');
  });
}

function adminOpenEdit(name){
  var u = null;
  ADMIN.users.forEach(function(z){ if(z.name === name) u = z; });
  if(!u){ adminSetMsg('该玩家不存在，已刷新列表。', 'err'); loadAdminUsers(true); return; }
  var langs = [['zh-Hans','简体中文'],['zh-Hant','繁體中文'],['en','English'],['ru','Русский']];
  var themes = [['default','经典军绿'],['ocean','深海蓝'],['violet','暗夜紫'],['ember','熔岩橙'],['crimson','赤焰红']];
  var p = u.prefs || {};
  var ai = u.ai || {}, pv = u.pvp || {};
  function opts(arr, val){
    return arr.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === val ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('');
  }
  var html = '<h2>更改玩家数据</h2>' +
    '<div class="adm-hint">账号：<b data-no-i18n>' + escS(u.name) + '</b>' + (u.isAdmin ? '（管理员账号不能改名，也不能被删除）' : '') + '</div>' +
    (u.pwViewable ? ('<div class="adm-hint">当前密码：<b class="adm-pwval" data-no-i18n>' + escS(u.password) + '</b>（仅管理员可见；下方留空则不修改）</div>') : '') +
    '<div class="adm-form">' +
      '<label>账号（用户名 1–16 字符）<input id="admName" maxlength="16" value="' + escS(u.name) + '"' + (u.isAdmin ? ' disabled title="管理员账号不能改名"' : '') + '></label>' +
      '<label>UID（正整数）<input id="admUid" type="number" min="1" step="1" value="' + Number(u.uid || 0) + '"></label>' +
      '<label class="adm-span2">重置密码（留空则不修改；1–64 字符）<div class="pw-wrap"><input id="admPw" type="password" maxlength="64" autocomplete="new-password" placeholder="留空则不修改"><button type="button" class="pw-eye" data-eye="admPw" aria-label="显示密码" aria-pressed="false">显示</button></div></label>' +
      '<label>AI 积分（≥0）<input id="admPts" type="number" min="0" step="1" value="' + Number(u.aiPoints || 0) + '"></label>' +
      '<div class="adm-form-row"><label style="flex:1">AI 胜场<input id="admAiW" type="number" min="0" step="1" value="' + Number(ai.wins || 0) + '"></label><label style="flex:1">AI 场数<input id="admAiG" type="number" min="0" step="1" value="' + Number(ai.games || 0) + '"></label></div>' +
      '<div class="adm-form-row"><label style="flex:1">PvP 胜场<input id="admPvpW" type="number" min="0" step="1" value="' + Number(pv.wins || 0) + '"></label><label style="flex:1">PvP 场数<input id="admPvpG" type="number" min="0" step="1" value="' + Number(pv.games || 0) + '"></label></div>' +
      '<label>语言<select id="admLang">' + opts(langs, p.lang || 'zh-Hans') + '</select></label>' +
      '<label>主题<select id="admTheme">' + opts(themes, p.theme || 'default') + '</select></label>' +
      '<div class="adm-span2"><label>音量（0–100）<div class="adm-form-row"><input id="admVol" type="range" min="0" max="100" step="1" value="' + Number(p.volume == null ? 70 : p.volume) + '"><span id="admVolVal">' + Number(p.volume == null ? 70 : p.volume) + '%</span></div></label></div>' +
      '<label class="adm-check"><input id="admAiWait" type="checkbox"' + (p.aiWait ? ' checked' : '') + '> AI 等待</label>' +
      '<label class="adm-check"><input id="admAllowInvite" type="checkbox"' + (p.allowInvite !== false ? ' checked' : '') + '> 接受对战邀请（允许空闲玩家邀请）</label>' +
      '<label>创建时间（可修改，1–32 字符）<input id="admCreated" maxlength="32" value="' + escS(u.createdAt || '') + '"></label>' +
      '<label>最后登录时间（可修改，1–32 字符）<input id="admLast" maxlength="32" value="' + escS(u.lastLogin || '') + '"></label>' +
    '</div>' +
    '<div id="admErr" class="adm-err"></div>' +
    '<div class="adm-row-btns"><button type="button" id="admCancel">取消</button><button type="button" class="primary" id="admSave">保存</button></div>';
  $('obox').innerHTML = html;
  $('obox').classList.add('adm-box');
  $('overlay').classList.remove('hidden');
  $('admVol').addEventListener('input', function(){ $('admVolVal').textContent = this.value + '%'; });
  $('admCancel').onclick = adminCloseModal;
  $('admSave').onclick = function(){ adminSaveEdit(name); };
}

function adminSaveEdit(origName){
  var errEl = $('admErr');
  function bad(m){ if(errEl) errEl.textContent = m; return; }
  function num(id){
    var v = $(id).value.trim();
    if(!/^\d+$/.test(v)) return NaN;
    return parseInt(v, 10);
  }
  var nameVal = $('admName').value.trim().replace(/\s+/g, ' ');
  var uid = num('admUid'), pts = num('admPts'), aw = num('admAiW'), ag = num('admAiG'), pwW = num('admPvpW'), pg = num('admPvpG');
  if(!nameVal || nameVal.length > 16) return bad('用户名需 1–16 个字符');
  if(!(uid > 0)) return bad('UID 必须是正整数');
  if(isNaN(pts) || isNaN(aw) || isNaN(ag) || isNaN(pwW) || isNaN(pg)) return bad('积分/战绩必须是非负整数');
  if(aw > ag) return bad('AI 胜场不能大于场数');
  if(pwW > pg) return bad('PvP 胜场不能大于场数');
  var vol = parseInt($('admVol').value, 10);
  if(isNaN(vol) || vol < 0 || vol > 100) return bad('音量需为 0–100');
  var created = $('admCreated').value.trim(), last = $('admLast').value.trim();
  if(!created || created.length > 32 || !last || last.length > 32) return bad('创建时间/最后登录时间需为 1–32 个字符');
  var pw = $('admPw').value;
  if(pw && pw.length > 64) return bad('新密码不能超过 64 个字符');
  var patch = {
    name: nameVal, uid: uid, aiPoints: pts, aiGames: ag, aiWins: aw, pvpGames: pg, pvpWins: pwW,
    prefs: {aiWait: $('admAiWait').checked, allowInvite: $('admAllowInvite').checked, lang: $('admLang').value, theme: $('admTheme').value, volume: vol},
    createdAt: created, lastLogin: last
  };
  if(pw) patch.newPassword = pw;
  var btn = $('admSave'); if(btn) btn.disabled = true;
  adminPost('/api/admin/update', {target: origName, patch: patch}).then(function(j){
    adminCloseModal();
    var wasSelf = !!(S.user && origName === S.user.name);
    if(wasSelf){
      var oldPrefs = S.user.prefs || {};
      S.user = Object.assign({}, S.user, j.user);
      if(pw) S.userPw = pw;
      if(JSON.stringify(oldPrefs) !== JSON.stringify(j.user.prefs)) applyUserPrefs(S.user);
      try{ localStorage.setItem('bp5_name', S.user.name); }catch(e){}
      renderUserBar();
      if(typeof renderSettings === 'function' && $('settings') && !$('settings').classList.contains('hidden')) renderSettings();
    }
    adminSetMsg('已保存：' + j.user.name + (j.renamedFrom ? '（由 ' + j.renamedFrom + ' 改名）' : ''), 'ok');
    loadAdminUsers(true);
  }).catch(function(e){
    if(errEl){
      if(e.status === 401) errEl.textContent = '登录已失效，请重新登录后再试。';
      else if(e.code === 'bad_password') errEl.textContent = '密码错误。';
      else errEl.textContent = '保存失败：' + e.message;
    }
    if(btn) btn.disabled = false;
  });
}

function adminOpenDelete(name){
  var u = null;
  ADMIN.users.forEach(function(z){ if(z.name === name) u = z; });
  if(!u){ adminSetMsg('该玩家不存在，已刷新列表。', 'err'); loadAdminUsers(true); return; }
  if(u.isAdmin || (S.user && u.name === S.user.name)){ adminSetMsg('不能删除管理员账号。', 'err'); return; }
  var html = '<h2>删除玩家</h2>' +
    '<div class="adm-hint">将删除账号 <b data-no-i18n>' + escS(u.name) + '</b> 的全部数据（账号、密码、战绩、设置、创建/登录时间）。<br><b>此操作不可恢复。</b>删除前必须再次输入管理员密码确认：</div>' +
    '<div class="pw-wrap" style="margin-top:8px"><input id="admDelPw" type="password" maxlength="64" autocomplete="current-password" placeholder="管理员密码"><button type="button" class="pw-eye" data-eye="admDelPw" aria-label="显示密码" aria-pressed="false">显示</button></div>' +
    '<div id="admDelErr" class="adm-err"></div>' +
    '<div class="adm-row-btns"><button type="button" id="admDelCancel">取消</button><button type="button" class="danger" id="admDelGo">确认删除</button></div>';
  $('obox').innerHTML = html;
  $('obox').classList.add('adm-box');
  $('overlay').classList.remove('hidden');
  $('admDelCancel').onclick = adminCloseModal;
  $('admDelGo').onclick = function(){
    var pw = $('admDelPw').value || '';
    var errEl = $('admDelErr');
    if(!pw){ errEl.textContent = '请输入管理员密码'; return; }
    var btn = $('admDelGo'); btn.disabled = true;
    adminPost('/api/admin/delete', {target: name, password: pw}).then(function(){
      adminCloseModal();
      adminSetMsg('已删除玩家：' + name, 'ok');
      loadAdminUsers(true);
    }).catch(function(e){
      if(e.code === 'bad_password') errEl.textContent = '密码错误，删除已取消。';
      else if(e.status === 401) errEl.textContent = '登录已失效，请重新登录后再试。';
      else errEl.textContent = '删除失败：' + e.message;
      btn.disabled = false;
    });
  };
  setTimeout(function(){ try{$('admDelPw').focus()}catch(e){} }, 30);
}

if($('bAdmin')) $('bAdmin').onclick = openAdmin;
if($('adminBack')) $('adminBack').onclick = function(){ show('home'); renderUserBar(); };
if($('adminRefresh')) $('adminRefresh').onclick = function(){ loadAdminUsers(); };
if($('adminSearch')) $('adminSearch').addEventListener('input', function(){ ADMIN.q = this.value || ''; renderAdmin(); });
if($('adminBody')) $('adminBody').addEventListener('click', function(e){
  var b = e.target && e.target.closest ? e.target.closest('[data-adm]') : null;
  if(!b) return;
  var nm = b.getAttribute('data-name') || '';
  if(b.getAttribute('data-adm') === 'edit') adminOpenEdit(nm);
  else if(b.getAttribute('data-adm') === 'delete') adminOpenDelete(nm);
  else if(b.getAttribute('data-adm') === 'history') adminOpenHistory(nm);
});
