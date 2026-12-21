'use strict';
/* ===== src/app/03-home-timers.js · 主页子界面（地图/难度/房间/自定义 PvE）、在线人数、PvP 与回合倒计时 ===== */
/* 主页子界面：模式 → 地图 / 难度 / 房间号 / 自定义 PvE */
var MAPS=[{c:26,r:36,name:'小图 26×36',note:'编队预算 $450 · 节奏快'},{c:39,r:54,name:'中图 39×54',note:'编队预算 $600 · 节奏均衡'},{c:52,r:72,name:'大图 52×72',note:'编队预算 $750 · 侦察价值高'}];
var AI_LEVELS=[{k:'easy',name:'简单',note:'侦察与攻击较随意，胜 +10 / 负 -8'},{k:'normal',name:'普通',note:'会侦察、利用已确认的命中，胜 +20 / 负 -5'},{k:'hard',name:'困难',note:'更积极侦察，优先攻击已确认 / 残血目标，胜 +35 / 负 -3'},{k:'hell',name:'地狱（透视）',note:'直接看到你的全部单位，胜 +60 / 负 -2'}];
function setupHome(){S.setup=null;show('home')}
function openSetup(kind){S.hostTerrainOptions=null;S.randomMatchActive=false;S.randomMatchMyOptions=null;S.randomMatchFinalOptions=null;S.guestRandomMatchOptions=null;S.randomMatchOptionsSent=false;S.setup=kind;renderSetup(kind);show('setup')}
function customDefaultCounts(budget,cols,rows){
  cols=cols||26;rows=rows||36;
  var cands=(cols*rows<700)?[{bomber:1,fighter:1,recon:1,decoy:1},{bomber:1,recon:1,decoy:2}]:[BG.defaultRosterCounts(52,72),BG.defaultRosterCounts(39,54),Object.assign({},BG.CLASSIC),{bomber:1,fighter:1,recon:2,awacs:1,strat:1,missile:1,decoy:1},{bomber:1,fighter:1,recon:1,decoy:1},{bomber:1,recon:1,decoy:2}];
  for(var i=0;i<cands.length;i++){if(BG.rosterLegal(cands[i],26,36,budget).ok)return Object.assign({},cands[i])}
  return Object.assign({},cands[cands.length-1]);
}
function renderSetup(kind){
  S.setup=kind;
  var t=$('setupTitle'),b=$('setupBody'),h='';
  if(kind==='aiMap'||kind==='randomMap'||kind==='hostMap'||kind==='lanHostMap'){
    t.textContent=kind==='aiMap'?'人机对战 · 选择地图':(kind==='randomMap'?'随机匹配 · 选择地图':(kind==='lanHostMap'?'局域网创建房间 · 选择地图':'创建房间 · 选择地图'));
    MAPS.forEach(function(m,i){h+='<button class="map-opt" data-mi="'+i+'"><span>'+m.name+'</span><small>'+m.note+'</small></button>'});
    if(kind==='aiMap')h+='<label class="switch-row" for="aiWait"><input type="checkbox" id="aiWait"'+(S.prefs&&S.prefs.aiWait?' checked':'')+'><span><b>AI 等待</b>：开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭则保持原来的快速节奏。选择会按账户保存。</span></label>';
    h+='<div class="setup-actions"><button id="setupBack">返回主页</button></div>';
    b.innerHTML=h;
    if(kind==='aiMap'&&$('aiWait'))$('aiWait').onchange=function(){
      S.prefs.aiWait=!!this.checked;
      if(typeof Store!=='undefined'&&Store.setPref)Store.setPref('aiWait',S.prefs.aiWait);
      toast(S.prefs.aiWait?'AI 等待已开启：AI 每次行动等待 0–2 秒':'AI 等待已关闭');
    };
    b.querySelectorAll('.map-opt').forEach(function(btn){btn.onclick=function(){
      var m=MAPS[+btn.dataset.mi];S.size={c:m.c,r:m.r};
      if(kind==='aiMap')renderSetup('aiLevel');else if(kind==='randomMap')openRandomMatchOptions();else if(kind==='lanHostMap')beginLanHost();else beginHost();
    }});
    $('setupBack').onclick=setupHome;return;
  }
  if(kind==='aiLevel'){
    t.textContent='人机对战 · 选择难度';
    AI_LEVELS.forEach(function(l,i){h+='<button class="map-opt" data-li="'+i+'"><span>'+l.name+'</span><small>'+l.note+'</small></button>'});
    h+='<div class="setup-actions"><button id="setupPrev">返回选地图</button><button id="setupBack">退出主页</button></div>';
    b.innerHTML=h;
    b.querySelectorAll('.map-opt').forEach(function(btn){btn.onclick=function(){
      S.level=AI_LEVELS[+btn.dataset.li].k;S.aiLevel=S.level;S.custom=false;startRoster('ai');
    }});
    $('setupPrev').onclick=function(){renderSetup('aiMap')};$('setupBack').onclick=setupHome;return;
  }
  if(kind==='join'){
    t.textContent='加入房间';
    h='<div class="line">房间号：<input id="room" maxlength="4" inputmode="numeric" placeholder="4 位房间号" autocomplete="off"></div><div class="setup-note">输入 4 位房间号后加入；房间由房主创建。</div><div class="setup-actions"><button id="setupBack">返回主页</button><button id="bGo" class="primary">加入房间</button></div>';
    b.innerHTML=h;$('setupBack').onclick=setupHome;
    $('bGo').onclick=function(){if(loginRequired('请先登录在线账号后再加入房间'))return;var r=($('room').value||'').trim();if(!/^\d{4}$/.test(r)){toast('请输入 4 位房间号');return}
      Net.join(r).then(function(){lobbyShow(r,'等待房主… · 地图 '+sizeText(),false);Net.loop();Net.send({type:'hello'});Net.send({type:'name',name:S.user?S.user.name:''})}).catch(function(){toast('加入失败')})};
    $('room').addEventListener('keydown',function(e){if(e.key==='Enter')$('bGo').click()});
    return;
  }
  if(kind==='lan'){
    t.textContent='局域网联机（无需登录）';
    h='<div class="line">房间号：<input id="lanRoom" maxlength="4" inputmode="numeric" placeholder="4 位房间号" autocomplete="off"></div>'
      + '<div class="line">房主地址（可选）：<input id="lanAddr" placeholder="自动发现失败时填；IPv6 远程请粘贴大厅的完整邀请地址" autocomplete="off"></div>'
      + '<div class="setup-note"><b>单 HTML 完整复刻版 · 同浏览器多窗口联机</b>：无需登录、不计入账号积分与战绩。先在一个窗口点「创建房间」并选地图，得到 4 位房间号；在另一个窗口打开同一个 index.html，进入「局域网联机」输入房间号点「加入房间」。两个窗口需属于同一浏览器配置目录。浏览器不能监听系统端口，所以这里由同浏览器窗口之间的本地中继实现；原桌面版的跨设备 Wi-Fi/IPv6 直连不在此单文件版中。房主窗口需保持打开。</div>'
      + '<div class="setup-note" id="lanMsg"></div>'
      + '<div class="setup-actions"><button id="setupBack">返回主页</button><button id="lanHost">创建房间</button><button id="lanJoin" class="primary">加入房间</button></div>';
    b.innerHTML=h;
    $('setupBack').onclick=setupHome;
    $('lanHost').onclick=function(){openSetup('lanHostMap')};
    $('lanJoin').onclick=beginLanJoin;
    $('lanRoom').addEventListener('input',function(){this.value=this.value.replace(/\D/g,'').slice(0,4)});
    $('lanRoom').addEventListener('keydown',function(e){if(e.key==='Enter')beginLanJoin()});
    $('lanAddr').addEventListener('keydown',function(e){if(e.key==='Enter')beginLanJoin()});
    $('lanRoom').focus();
    return;
  }
  if(kind==='custom'){
    t.textContent='自定义 PvE';
    var ini=S.customInit||{c:26,r:36,budget:450};
    var lvOpts=AI_LEVELS.map(function(l){return '<option value="'+l.k+'"'+(l.k===(S.customLevel||'normal')?' selected':'')+'>'+l.name+'</option>'}).join('');
    h='<div class="line">地图大小：<input id="cCols" type="number" min="12" max="80" step="1" value="'+ini.c+'"> × <input id="cRows" type="number" min="16" max="120" step="1" value="'+ini.r+'"> <span>列 × 行</span></div>'+
      '<div class="line">编队总价上限：<b>$</b><input id="cBudget" type="number" min="70" max="3000" step="10" value="'+ini.budget+'"></div>'+
      '<div class="line">AI 难度：<select id="cLevel">'+lvOpts+'</select></div>'+
      '<div class="setup-note">自定义 PvE：地图宽高（宽 12–80、高 16–120）与编队总价上限（$70–$3000）由你决定；双方编队仍须 ≥4 架、至少 1 轰炸机 + 1 侦察机，总价均不得超过上限；不限制 AI 与玩家的总价差；较小地图默认给出 4 架轻编队；AI 等待沿用账户设置（人机对战地图界面开关）；<b>不计 AI 积分、不计 AI 场数、不上榜</b>。</div>'+
      '<div class="setup-actions"><button id="setupBack">返回主页</button><button id="bCustomGo" class="primary">开始编队</button></div>';
    b.innerHTML=h;$('setupBack').onclick=setupHome;
    $('bCustomGo').onclick=function(){
      var c=parseInt($('cCols').value,10),r=parseInt($('cRows').value,10),budget=parseInt($('cBudget').value,10),lv=$('cLevel').value||'normal';
      if(!(c>=12&&c<=80)||!(r>=16&&r<=120)){toast('地图大小：宽 12–80、高 16–120');return}
      if(!(budget>=70&&budget<=3000)){toast('编队总价上限需在 $70–$3000 之间');return}
      S.customInit={c:c,r:r,budget:budget};S.custom=true;S.customBudget=budget;S.customLevel=lv;S.level=lv;S.aiLevel=lv;S.size={c:c,r:r};S.counts=customDefaultCounts(budget,c,r);S.aiCounts=Object.assign({},S.counts);S.aiScored=false;startRoster('ai');
    };
    return;
  }
}

/* 在线人数 */
var onlineTimer=null,onlineBusy=false;
function refreshOnline(){
  var el=$('onlineLine');if(!el)return;
  if(!Store.online){
    el.textContent=window.BattleDesktop?(window.BattleLAN?TT('未登录 · 在线对战请先登录 · 局域网可直接联机'):TT('未登录 · 点击登录后联机')):TT('离线模式');
    return;
  }
  if(onlineBusy)return;onlineBusy=true;
  fetch('/api/online',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){onlineBusy=false;el.textContent='当前在线：'+(j.online||0)+' 人'}).catch(function(){onlineBusy=false;el.textContent='当前在线：-- 人'});
}
function startOnlineLoop(){refreshOnline();clearInterval(onlineTimer);onlineTimer=setInterval(function(){if(!$('home').classList.contains('hidden'))refreshOnline()},1000)}
document.addEventListener('visibilitychange',function(){if(!document.hidden){if(S.user)Store.ping();refreshOnline()}});
window.addEventListener('focus',function(){refreshOnline()});

/* PvP 计时器：电脑选机 30 秒 / 布阵 2 分钟；手机端 45 秒 / 3 分钟（按设备识别）；每回合固定 45 秒 */
var ROSTER_MS=IS_PHONE?45000:30000,PLACE_MS=IS_PHONE?180000:120000,TURN_MS=45000,timerRoster=null,timerPlace=null,timerTurn=null,turnKey='',turnDeadline=0,timerOverride=false;
function applyDevice(mobile){
  var was=IS_PHONE;
  if(mobile)IS_PHONE=true;
  try{document.body.classList.toggle('phone',IS_PHONE)}catch(e){}
  if(!timerOverride){ROSTER_MS=IS_PHONE?45000:30000;PLACE_MS=IS_PHONE?180000:120000}
  if(was!==IS_PHONE&&!$('roster').classList.contains('hidden'))renderRoster();
}
function fmtLeft(ms){var s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r}
function stopRosterTimer(){if(timerRoster){clearInterval(timerRoster);timerRoster=null}var el=$('rTimer');if(el)el.classList.add('hidden')}
function stopPlaceTimer(){if(timerPlace){clearInterval(timerPlace);timerPlace=null}var el=$('pTimer');if(el)el.classList.add('hidden')}
function startRosterTimer(){
  stopRosterTimer();
  if(!(S.mode==='host'||S.mode==='guest'))return;
  var end=Date.now()+ROSTER_MS,el=$('rTimer');el.classList.remove('hidden');
  function tick(){var left=end-Date.now();el.textContent='选机倒计时 '+fmtLeft(left)+(IS_PHONE?'（手机端）':'')+' · 超时自动使用默认编队';if(left<=0){stopRosterTimer();autoConfirmRoster()}}
  tick();timerRoster=setInterval(tick,200);
}
function autoConfirmRoster(){
  if($('roster').classList.contains('hidden'))return;
  if(!BG.rosterLegal(S.counts,S.size.c,S.size.r).ok)S.counts=mapDefaultCountsForCurrentMap();
  saveCurrentMapLineup('player');flushMapLineupSave();
  toast('时间到：已自动确认编队');
  if(S.randomMatchActive)beginRandomMatchPlacement();else openTerrainSetup();
}
function startPlaceTimer(){
  stopPlaceTimer();
  if(!(S.mode==='host'||S.mode==='guest'))return;
  var end=Date.now()+PLACE_MS,el=$('pTimer');el.classList.remove('hidden');
  function tick(){var left=end-Date.now();el.textContent='布阵倒计时 '+fmtLeft(left)+(IS_PHONE?'（手机端）':'');if(left<=0){stopPlaceTimer();autoPlaceConfirm()}}
  tick();timerPlace=setInterval(tick,200);
}
function autoFillRemaining(){
  var g=S.game,placed=0,skipped=0;
  Object.keys(S.place.remaining).forEach(function(k){
    var n=S.place.remaining[k]||0;
    for(var i=0;i<n;i++){
      var ok=false;
      for(var t=0;t<800&&!ok;t++){
        var rot=[0,90,180,270][Math.floor(Math.random()*4)];
        var r=g.place('A',k,rot,Math.floor(Math.random()*COLS),Math.floor(Math.random()*ROWS));
        if(r.ok){ok=true;S.place.order.push(r.unit.id);S.place.remaining[k]--;placed++}
      }
      if(!ok)skipped++;
    }
    delete S.place.remaining[k];
  });
  S.place.selKey=null;S.placePreview=null;
  renderPlace();
  return {placed:placed,skipped:skipped};
}
function autoPlaceConfirm(){
  if($('place').classList.contains('hidden'))return;
  S.placePreview=null;
  var left=placeTotal();
  var r=autoFillRemaining();
  if(left)toast('时间到：'+r.placed+' 架已随机放置'+(r.skipped?('，'+r.skipped+' 架放不下已跳过'):''));
  else toast('时间到：已自动确认布阵');
  confirmPlace();
}
/* PvP 每回合 45 秒：房主权威计时；超时自动放弃反击/预警/运输机并结束回合 */
function stopTurnTimer(){if(timerTurn){clearInterval(timerTurn);timerTurn=null}turnKey='';turnDeadline=0;var el=$('gTimer');if(el)el.classList.add('hidden')}
function hostTurnTimeout(){
  if(S.mode!=='host'||!S.game||S.game.winner)return;
  try{S.game.timeout()}catch(e){}
  S.counterNeed=0;S.counterPick=[];S.counterWait=false;S.awacsTarget=null;S.awacsModal=false;S.tp=null;S.tpPrompted=false;S.repair=false;S.suicide=false;S.move=false;S.sel=null;S.preview=null;
  hideOverlay();
  try{sync()}catch(e){}
}
function updateTurnTimer(v){
  var el=$('gTimer');if(!el)return;
  var pvp=(S.mode==='host'||S.mode==='guest');
  if(!pvp||!v||!v.started||v.winner){stopTurnTimer();return}
  var key=v.round+':'+v.turn;
  if(turnKey!==key||!timerTurn){
    turnKey=key;turnDeadline=Date.now()+TURN_MS;
    if(timerTurn)clearInterval(timerTurn);
    el.classList.remove('hidden');
    function tick(){
      if(!S.view||!(S.mode==='host'||S.mode==='guest')){stopTurnTimer();return}
      var left=turnDeadline-Date.now();
      el.textContent='回合 '+Math.max(0,Math.ceil(left/1000))+'s'+(v.idleLimit?' · 挂机 '+(v.idleCount||0)+'/'+v.idleLimit:'')+(left<=0?(S.role==='host'?' · 超时结束中…':' · 等待房主…'):'');
      if(left<=0&&S.role==='host'){clearInterval(timerTurn);timerTurn=null;hostTurnTimeout()}
    }
    tick();timerTurn=setInterval(tick,200);
  }else el.classList.remove('hidden');
}
