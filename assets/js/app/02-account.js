'use strict';
/* ===== src/app/02-account.js · Store、登录/自动注册、密码、prefs、会话心跳、退出与换号入口 ===== */
/* ---------- 账号 / 战绩 ---------- */
function hashPw(pw,name){
  var data='bp5$'+name+'$'+pw;
  if(window.crypto&&crypto.subtle&&window.TextEncoder){
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)).then(function(b){
      return 'sha256$'+Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
    });
  }
  var h=2166136261>>>0;for(var i=0;i<data.length;i++){h^=data.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  return Promise.resolve('fnv$'+h.toString(16));
}
var Store={
  online:!window.BattleDesktop&&(location.protocol==='http:'||location.protocol==='https:'),
  rememberToken:'',
  key:'bp5_users', users:{},
  init:function(){try{this.users=JSON.parse(localStorage.getItem(this.key)||'{}')||{}}catch(e){this.users={}};var self=this;Object.keys(this.users).forEach(function(k){var u=self.users[k];if(u&&typeof u.aiPoints!=='number')u.aiPoints=0})},
  save:function(){try{localStorage.setItem(this.key,JSON.stringify(this.users))}catch(e){}},
  local:function(n){var u=this.users[n];if(!u||!u.ai||!u.pvp){u={name:n,pw:'',aiPoints:0,ai:{games:0,wins:0},pvp:{games:0,wins:0},prefs:Object.assign({},DEFAULT_PREFS)};this.users[n]=u}if(typeof u.aiPoints!=='number')u.aiPoints=0;if(!u.prefs||typeof u.prefs!=='object')u.prefs={aiWait:false};u.prefs=Object.assign({},DEFAULT_PREFS,u.prefs);return u},
  lease:function(){try{return JSON.parse(localStorage.getItem('bp5_lease')||'null')}catch(e){return null}},
  setLease:function(n){try{localStorage.setItem('bp5_lease',JSON.stringify({name:n||(S.user&&S.user.name),sid:SID,ts:Date.now()}))}catch(e){}},
  clearLease:function(){try{var l=this.lease();if(l&&l.sid===SID)localStorage.removeItem('bp5_lease')}catch(e){}},
  localLogin:function(n,pw){
    var self=this,l=this.lease();
    if(l&&l.name===n&&l.sid!==SID&&Date.now()-(l.ts||0)<70000)return Promise.reject(new Error('already_online'));
    var u=this.local(n);
    if(u.pw){return hashPw(pw,n).then(function(h){if(h!==u.pw)throw new Error('bad_password');self.setLease(n);return u})}
    return hashPw(pw,n).then(function(h){u.pw=h;self.save();self.setLease(n);return u});
  },
  login:function(n,pw){
    var self=this;
    if(!this.online)return this.localLogin(n,pw);
    return fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,password:pw,sid:SID})})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'login');self.rememberToken=(typeof j.remember==='string')?j.remember:'';if(window.BattleDesktop&&j.remember)saveRememberedLogin(n,j.remember);return j.user})});
  },
  resume:function(name,remember){
    var self=this;
    return fetch('/api/resume',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name,remember:remember,sid:SID})})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'resume');self.rememberToken=remember;return j.user})});
  },
  report:function(n,pw,mode,win,extra){
    extra=extra||{};
    if(!this.online){
      if(mode==='ai'&&extra.scored===false)return Promise.resolve(this.local(n));
      var u=this.local(n);
      if(mode==='ai'){
        u.ai.games++;if(win)u.ai.wins++;
        u.aiPoints=Math.max(0,(u.aiPoints||0)+aiDelta(extra.difficulty||'normal',win));
      }else{u.pvp.games++;if(win)u.pvp.wins++}
      this.save();return Promise.resolve(u);
    }
    return fetch('/api/result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,password:pw||'',remember:this.rememberToken||'',mode:mode,win:!!win,difficulty:extra.difficulty||'normal',scored:extra.scored!==false,rounds:extra.rounds,opponent:extra.opponent,map:extra.map,matchId:extra.matchId,room:extra.room})})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'result');return j.user})});
  },
  ping:function(){
    if(!S.user)return;
    if(!this.online){this.setLease(S.user.name);return}
    var pr=S.presence||{state:'idle',room:''};
    fetch('/api/ping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:S.user.name,sid:SID,state:pr.state,room:pr.room})}).catch(function(){});
  },
  setPrefs:function(patch){
    if(!S.user){
      if(window.BattleDesktop){
        S.prefs=Object.assign({},DEFAULT_PREFS,S.prefs||{},patch||{});
        try{localStorage.setItem('bp5_guest_prefs',JSON.stringify(S.prefs))}catch(e){}
      }
      return Promise.resolve(null);
    }
    S.user.prefs=Object.assign({},DEFAULT_PREFS,S.user.prefs||{},patch||{});
    S.prefs=Object.assign({},DEFAULT_PREFS,S.prefs||{},patch||{});
    try{localStorage.setItem('bp_pref_aiWait_'+S.user.name,S.prefs.aiWait?'1':'0')}catch(e){}
    if(!this.online){var u=this.local(S.user.name);u.prefs=Object.assign({},S.user.prefs);this.save();return Promise.resolve(u)}
    return fetch('/api/prefs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:S.user.name,prefs:S.user.prefs})})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'prefs');if(j.user&&j.user.prefs)S.user.prefs=Object.assign({},DEFAULT_PREFS,j.user.prefs);return j.user})});
  },
  setPref:function(k,v){var p={};p[k]=v;return this.setPrefs(p).catch(function(){return null})},
  verifyPassword:function(name,pw){
    if(this.online){
      return fetch('/api/verify_password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name,password:pw})})
        .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'bad_password');return true})});
    }
    var u=this.users[name];
    if(u&&u.pw)return hashPw(pw,name).then(function(h){if(h!==u.pw)throw new Error('bad_password');return true});
    if(S.userPw&&pw!==S.userPw)return Promise.reject(new Error('bad_password'));
    return Promise.resolve(true);
  },
  changePassword:function(name,pw){
    var self=this;
    if(this.online){
      return fetch('/api/change_password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name,sid:SID,newPassword:pw})})
        .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'change_password');return true})});
    }
    var u=this.local(name);
    return hashPw(pw,name).then(function(h){u.pw=h;self.save();return true});
  },
  logout:function(keepRemember){
    var n=S.user&&S.user.name;if(!n)return;
    if(!this.online){this.clearLease();if(!keepRemember)clearRememberedLogin();return}
    try{fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,sid:SID,forget:!keepRemember}),keepalive:true})}catch(e){}
    if(!keepRemember)clearRememberedLogin();
  }
};
Store.init();
var REMEMBER_STORAGE_KEY='bp5_remember';
function readRememberedLogin(){
  try{var r=JSON.parse(localStorage.getItem(REMEMBER_STORAGE_KEY)||'null');if(r&&typeof r.name==='string'&&r.name&&typeof r.token==='string'&&r.token.length>=20)return {name:r.name,token:r.token};}catch(e){}
  return null;
}
function saveRememberedLogin(name,token){
  Store.rememberToken=token||'';
  if(!token)return;
  try{localStorage.setItem(REMEMBER_STORAGE_KEY,JSON.stringify({name:name,token:token,ts:Date.now()}))}catch(e){}
}
function clearRememberedLogin(){
  Store.rememberToken='';
  try{localStorage.removeItem(REMEMBER_STORAGE_KEY)}catch(e){}
}
function applyTheme(id){
  var th=THEMES.filter(function(t){return t.id===id})[0]||THEMES[0];
  document.body.setAttribute('data-theme',th.id);
  var mt=document.querySelector('meta[name="theme-color"]');
  if(mt)mt.setAttribute('content',th.bg);
  if(S.game&&typeof renderGame==='function'&&$('game')&&!$('game').classList.contains('hidden'))renderGame();
  return th.id;
}
function applySettings(){
  if(!S.prefs)S.prefs=Object.assign({},DEFAULT_PREFS);
  if(!THEMES.some(function(t){return t.id===S.prefs.theme}))S.prefs.theme='default';
  applyTheme(S.prefs.theme);
  if(window.I18N&&I18N.setLang)I18N.setLang(S.prefs.lang||'zh-Hans');
  if(typeof Sfx!=='undefined'&&Sfx.setVolume)Sfx.setVolume(S.prefs.volume==null?DEFAULT_PREFS.volume:S.prefs.volume);
}
function applyUserPrefs(u){
  u=u||{};
  var p=(u.prefs&&typeof u.prefs==='object')?u.prefs:{};
  var aiWait=(typeof p.aiWait==='boolean')?p.aiWait:false;
  if(typeof p.aiWait!=='boolean'){
    try{var l=localStorage.getItem('bp_pref_aiWait_'+(u.name||''));if(l==='1')aiWait=true;else if(l==='0')aiWait=false}catch(e){}
  }
  var lang=(p.lang==='zh-Hans'||p.lang==='zh-Hant'||p.lang==='en'||p.lang==='ru')?p.lang:'zh-Hans';
  var theme=THEMES.some(function(t){return t.id===p.theme})?p.theme:'default';
  var volume=Number(p.volume);if(!isFinite(volume))volume=DEFAULT_PREFS.volume;volume=Math.max(0,Math.min(100,Math.round(volume)));
  var allowInvite=(typeof p.allowInvite==='boolean')?p.allowInvite:true;
  var mapLineups=sanitizeMapLineups(p.mapLineups),mapAiLineups=sanitizeMapLineups(p.mapAiLineups);
  S.prefs={aiWait:!!aiWait,lang:lang,theme:theme,volume:volume,allowInvite:allowInvite,mapLineups:mapLineups,mapAiLineups:mapAiLineups};
  if(u.name){try{localStorage.setItem('bp_pref_aiWait_'+u.name,S.prefs.aiWait?'1':'0')}catch(e){}u.prefs=Object.assign({},p,S.prefs)}
  applySettings();
  return S.prefs;
}
function rate(m){return m&&m.games?Math.round(m.wins*100/m.games):0}
function renderUserBar(){
  var el=$('userBar');if(!el)return;
  var home=!$('home').classList.contains('hidden');
  var T=window.I18N?I18N.t:function(x){return x};
  if(home&&window.BattleDesktop&&!S.user){
    el.classList.remove('hidden');
    el.innerHTML='<button type="button" id="ubLogin">'+escS(T('登录'))+'</button>';
    $('ubLogin').onclick=function(){showLoginPrompt('登录在线账号后可使用联机对战、在线玩家、排行榜与管理员功能');};
    return;
  }
  if(!S.user||!home){el.classList.add('hidden');return}
  el.classList.remove('hidden');
  el.innerHTML='<b>'+escS(S.user.uid?'#'+S.user.uid+' ':'')+'<span data-no-i18n>'+escS(S.user.name)+'</span></b> · '+T('AI 积分')+' '+(S.user.aiPoints||0)+' ('+S.user.ai.games+T('场')+') · PvP '+S.user.pvp.games+T('场')+' '+rate(S.user.pvp)+'%<button id="ubOut" title="'+escS(T('更换账户'))+'">'+escS(T('更换账户'))+'</button>';
  $('ubOut').onclick=switchAccount;
}
// 桌面版：线上账号登录后才算“联网就绪”。网页版始终走原有的登录页面，不会用到这个门禁。
function onlineReady(){return !!(window.BattleDesktop&&Store.online&&S.user&&S.user.uid);}
function showLoginPrompt(message){
  if(!window.BattleDesktop)return false;
  var info=$('loginInfo');if(info)info.textContent=message||'请先登录在线账号';
  show('login');return true;
}
function loginRequired(message){
  if(!window.BattleDesktop)return false;
  if(onlineReady())return false;
  showLoginPrompt(message||'请先登录在线账号');
  return true;
}
function loadGuestPrefs(){
  try{var gp=JSON.parse(localStorage.getItem('bp5_guest_prefs')||'null');if(gp&&typeof gp==='object')S.prefs=Object.assign({},DEFAULT_PREFS,gp);}catch(e){}
  if(S.prefs){S.prefs.mapLineups=sanitizeMapLineups(S.prefs.mapLineups);S.prefs.mapAiLineups=sanitizeMapLineups(S.prefs.mapAiLineups);}
  applySettings();
}
function desktopBackFromLogin(){
  if(!window.BattleDesktop)return;
  if(!S.user){Store.online=false;loadGuestPrefs();}
  if($('loginInfo'))$('loginInfo').textContent='';
  show('home');renderUserBar();
}
function switchAccount(){
  if(!S.user)return;
  // 快速换号/取消登录：结束当前会话、撤销记住登录并回登录页；下一个账号仍需输入自己的用户名+密码。
  // 正式「注销账户」（设置 → 密码+两次确认）仍保留独立流程。
  if(typeof stopSocial==='function')stopSocial();
  try{Store.logout()}catch(e){}
  S.user=null;S.userPw='';S.mode=null;S.setup=null;S.presence={state:'idle',room:''};
  Net.endLan(0);
  S.lgStep=0;S.lgErr='';S.setMsg='';S.pwMsg='';S.pwMsgKind='';
  try{localStorage.removeItem('bp5_name')}catch(e){}
  if($('loginName'))$('loginName').value='';
  if($('loginPw'))$('loginPw').value='';
  if($('loginInfo'))$('loginInfo').textContent='';
  show('login');renderUserBar();
}
var hbTimer=null;
function startHeartbeat(){clearInterval(hbTimer);hbTimer=setInterval(function(){if(S.user)Store.ping()},5000)}
function finishLogin(u,pw){
  S.user=u;S.userPw=pw||'';
  S.mode=null;Net.endLan(0);S.presence={state:'idle',room:''};
  applyUserPrefs(u);
  try{localStorage.setItem('bp5_name',u.name)}catch(e){}
  startHeartbeat();
  if($('loginPw'))$('loginPw').value='';
  if($('loginInfo'))$('loginInfo').textContent='';
  show('home');renderUserBar();
  if(typeof startSocial==='function')startSocial();
}
function tryRememberedLogin(){
  if(!window.BattleDesktop)return false;
  var rec=readRememberedLogin();if(!rec)return false;
  Store.online=true;
  show('login');
  if($('loginName'))$('loginName').value=rec.name;
  if($('loginInfo'))$('loginInfo').textContent='正在恢复登录…';
  Store.resume(rec.name,rec.token).then(function(u){
    finishLogin(u,'');
  }).catch(function(e){
    Store.online=false;
    if(e&&e.message==='bad_remember')clearRememberedLogin();
    if($('loginInfo'))$('loginInfo').textContent=(e&&e.message==='bad_remember')?'已保存的登录已失效，请重新输入密码':(e&&e.message==='rate_limited')?'自动登录尝试过多，请稍后再试':'自动登录失败，请检查网络后重试';
  });
  return true;
}
function doLogin(){
  var n=($('loginName').value||'').trim().replace(/\s+/g,' ');
  var pw=$('loginPw').value||'';
  if(!n||n.length>16){$('loginInfo').textContent='用户名需 1–16 个字符';return}
  if(!pw){$('loginInfo').textContent='请输入密码';return}
  $('loginInfo').textContent='登录中…';
  var desktopLogin=!!window.BattleDesktop;
  if(desktopLogin)Store.online=true;
  Store.login(n,pw).then(function(u){
    finishLogin(u,pw);
  }).catch(function(e){
    if(desktopLogin&&!S.user)Store.online=false;
    var msg=(e&&e.message==='bad_password')?'密码错误':(e&&e.message==='already_online')?'该账号已在另一个页面登录':(e&&e.message==='rate_limited')?'登录尝试过于频繁，请稍后再试':'登录失败：请确认已运行 server.py，并用 http://电脑IP:8000 打开';
    if(desktopLogin&&!(e&&(e.message==='bad_password'||e.message==='already_online'||e.message==='rate_limited')))msg='登录失败：无法连接服务器，请检查网络后重试';
    $('loginInfo').textContent=msg;
  });
}
function initLogin(){
  $('loginGo').onclick=doLogin;
  $('loginName').addEventListener('keydown',function(e){if(e.key==='Enter')doLogin()});
  $('loginPw').addEventListener('keydown',function(e){if(e.key==='Enter')doLogin()});
  try{var saved=localStorage.getItem('bp5_name');if(saved)$('loginName').value=saved}catch(e){}
  $('loginInfo').textContent='首次登录会自动注册；之后请用同一密码';
  if($('loginBack')){
    $('loginBack').classList.toggle('hidden',!window.BattleDesktop);
    $('loginBack').onclick=desktopBackFromLogin;
  }
  if(window.BattleDesktop){
    Store.online=false;loadGuestPrefs();
    if(tryRememberedLogin())return;
    show('home');return;
  }
  show('login');
}
function setOpp(n){
  S.oppName=n||'';
  if(S.oppName&&!$('lobby').classList.contains('hidden'))$('lobbyInfo').textContent=(S.lobbyBase?S.lobbyBase+' · ':'')+'对手 '+S.oppName;
  if(S.view)renderGame();
}
