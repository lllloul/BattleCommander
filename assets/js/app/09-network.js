'use strict';
/* ===== src/app/09-network.js · 联机 Net 请求、轮询、房主/客机消息分发 ===== */
/* network */
Net.endpoint=function(path){return (Net.lan&&Net.base)?Net.base+path:path};
Net.clearTransport=function(){Net.lan=false;Net.base='';Net.lanInfo=null;Net.lanHosting=false;Net.lanFailures=0};
Net.useLan=function(base,info,hosting){Net.lan=true;Net.base=String(base||'').replace(/\/+$/,'');Net.lanInfo=info||null;Net.lanHosting=!!hosting;Net.lanFailures=0};
Net.post=function(url,body){return fetch(Net.endpoint(url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||r.status);return j})})};
Net.create=function(){return Net.post('/api/create',{peer:Net.id}).then(function(j){Net.room=j.room;Net.role='host';S.role='host';Net.since=0;Net.matchId=j.matchId||'';return j.room})};
Net.join=function(room){return Net.post('/api/join',{room:room,peer:Net.id}).then(function(j){Net.room=room;Net.role='guest';S.role='guest';Net.since=0;Net.matchId=(j&&j.matchId)||''})};
Net.match=function(){return Net.post('/api/match',{peer:Net.id,cols:S.size.c,rows:S.size.r})};
Net.send=function(m){if(!Net.room||!Net.started)return;Net.post('/api/send',{room:Net.room,peer:Net.id,msg:m}).catch(function(){})};
Net.loop=function(){
  Net.started=true;Net.lanFailures=0;
  var gen=(Net.loopGen||0)+1;Net.loopGen=gen;
  (function poll(){
    if(gen!==Net.loopGen||!Net.room)return;
    fetch(Net.endpoint('/api/poll?room='+Net.room+'&peer='+Net.id+'&since='+Net.since+'&timeout=20'),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
      if(gen!==Net.loopGen)return;
      Net.lanFailures=0;Net.since=j.next;(j.msgs||[]).forEach(onNet);setTimeout(poll,30);
    }).catch(function(){
      if(gen!==Net.loopGen)return;
      if(Net.lan){
        Net.lanFailures=(Net.lanFailures||0)+1;
        if(Net.lanFailures>=5){
          toast('局域网连接已断开：请确认房主客户端仍在运行且在同一局域网');
          Net.endLan(0);S.mode=null;S.role=null;S.guestHere=false;S.guestLayout=null;S.hostPlaced=false;S.view=null;S.game=null;S.over=false;S.reported=false;S.oppName='';
          clearGamePrompts();hideOverlay();show('home');renderUserBar();
          return;
        }
      }
      setTimeout(poll,1200);
    });
  })();
};
Net.lanHost=function(){
  if(!window.BattleLAN||!window.BattleLAN.host)return Promise.reject(new Error('lan_unavailable'));
  return window.BattleLAN.host().then(function(info){
    if(!info||!info.ok)throw new Error((info&&info.error)||'lan_start_failed');
    Net.useLan(info.localUrl,info,true);
    return Net.create().then(function(room){return {room:room,info:info}}).catch(function(e){
      Net.clearTransport();
      try{window.BattleLAN.stop()}catch(x){}
      throw e;
    });
  });
};
Net.lanJoin=function(room,address){
  if(!window.BattleLAN||!window.BattleLAN.discover)return Promise.reject(new Error('lan_unavailable'));
  return window.BattleLAN.discover(room,address||'').then(function(info){
    if(!info||!info.ok)throw new Error((info&&info.reason)||'not_found');
    Net.useLan(info.base,info,false);
    return Net.join(room).then(function(){return info;}).catch(function(e){Net.clearTransport();throw e;});
  });
};
Net.endLan=function(delayStop){
  var stopIt=!!(Net.lan&&Net.lanHosting);
  Net.room=null;Net.started=false;Net.role=null;Net.since=0;Net.matchId='';S.matchId='';
  Net.loopGen=(Net.loopGen||0)+1;
  Net.clearTransport();
  if(stopIt&&window.BattleLAN&&window.BattleLAN.stop){
    setTimeout(function(){try{window.BattleLAN.stop().catch(function(){})}catch(e){}},delayStop==null?150:delayStop);
  }
};
function lanErrorText(e){
  var code=String((e&&e.message)||e||'');
  if(code==='not_found')return '未找到同浏览器局域网房间：请确认房主窗口已创建房间并保持打开，然后用另一个窗口输入相同 4 位房间号重试';
  if(code==='bad_address'||code==='bad_room')return '房主地址或房间号格式不正确：房间号为 4 位数字；IPv4 地址如 192.168.1.20:54321，IPv6 地址须带方括号并粘贴大厅的完整邀请地址';
  if(code==='remote_invite_required')return '远程直连需要房主大厅里复制的完整邀请地址（包含 /t/… 邀请口令），只填 IPv6 地址和端口不够';
  if(code==='room_full')return '该局域网房间已满（仅支持两名玩家）';
  if(code==='room_not_found')return '找不到该房间：请确认房主窗口仍然打开，房主可能已经退出或更换了房间号';
  if(code==='discovery_port_unavailable')return '局域网服务启动失败：发现端口被占用，请关闭其他房主窗口后重试';
  if(code==='local_network_permission_denied'||code==='permission_denied')return '需要允许“附近设备/本地网络”权限才能局域网联机；请在系统权限弹窗中点允许，或到系统设置→应用→空战指挥官→权限中开启后重试';
  if(code==='lan_unavailable')return '当前版本不支持局域网联机，请使用桌面客户端';
  return '局域网连接失败，请检查同一局域网、房主地址与防火墙设置';
}
function onNet(m){
  if(!m||!m.type)return;
  if(Net.role==='host'){
    if(m.type==='hello'){S.guestHere=true;Net.send({type:'size',cols:S.size.c,rows:S.size.r});Net.send({type:'name',name:S.user?S.user.name:'房主'});$('lobbyInfo').textContent=S.randomMatchActive?'对手已加入 · 正在交换地形与天气选项…':'对手已加入';$('lobbyGo').disabled=false;if(S.randomMatchActive)$('lobbyGo').disabled=true}
    else if(m.type==='name'){setOpp(m.name)}
    else if(m.type==='randomOptions'){S.guestRandomMatchOptions=BG.terrainNormalizeOptions(m.options);tryStartRandomMatchHost()}
    else if(m.type==='layout'){S.guestLayout=m.units;S.guestTerrain={seed:m.terrainSeed,options:m.terrainOptions};startHostGame()}
    else if(m.type==='action'){var r=S.game.act('B',m.action);if(!r.ok)Net.send({type:'error',text:r.error});sync()}
    else if(m.type==='surrender'){if(S.game&&!S.game.winner){S.game.surrender('B',m.reason||'surrender');sync()}}
    else if(m.type==='counter'){var r2=S.game.act('B',{type:'counter',targets:m.targets});if(!r2.ok)Net.send({type:'error',text:r2.error});S.counterWait=false;sync();S.counterWait=false;renderGame()}
  }else{
    if(m.type==='size'){S.size={c:m.cols,r:m.rows};$('lobbyInfo').textContent='地图 '+S.size.c+'×'+S.size.r+' · 等待房主'}
    else if(m.type==='name'){setOpp(m.name)}
    else if(m.type==='go'){if(m.terrainOptions)S.randomMatchFinalOptions=BG.terrainNormalizeOptions(m.terrainOptions);startRoster('guest')}
    else if(m.type==='terrainOptions'){S.hostTerrainOptions=BG.terrainNormalizeOptions(m.options);terrainSyncHostOptionsUI()}
    else if(m.type==='view'){S.view=m.view;S.counterWait=false;S.counterNeed=0;S.counterPick=[];S.awacsModal=false;S.awacsTarget=null;S.tp=null;S.tpPrompted=false;hideOverlay();show('game');renderGame()}
    else if(m.type==='error'){toast(m.text);S.tpPrompted=false;S.awacsModal=false;S.awacsTarget=null;if(S.view)renderGame()}
    else if(m.type==='surrender'){
      // 3.20：房主关闭页面时服务器直接把「视为投降」送到客机；客机本地没有完整 Game，
      // 因此直接按已收到的最后视图判胜并进入正常的 gameOver / 战绩上报流程。
      if(!S.view||S.view.winner)return;
      S.view.winner='you';S.view.winReason=m.reason||'surrender';
      var wtext=m.reason==='app_closed'?'对手关闭软件，视为投降，你获胜':
        (m.reason==='page_closed'?'对手关闭页面，视为投降，你获胜':
        (m.reason==='inactive'?'对手连续 5 个自己的回合未行动，自动判负（视为投降），你获胜':'对手投降，你获胜'));
      S.view.log=(S.view.log||[]).concat([{text:wtext,kind:'win'}]);
      if(S.view.fullLog)S.view.fullLog=S.view.fullLog.concat([{text:wtext,kind:'win'}]);
      // 房主已离开，客机拿不到终局 reveal；用自己的单位拼一个可查看的部分终局画面。
      if(!S.view.reveal){
        var rv={A:[],B:[]},own=S.view.you==='A'?'A':'B',oth=own==='A'?'B':'A';
        rv[own]=(S.view.units||[]).map(function(u){return {key:u.key,name:u.name,hp:u.hp,rot:u.rot||0,ax:u.ax,ay:u.ay,cells:u.cells}});
        S.view.reveal=rv;S.view.revealPartial=true;
      }
      S.over=false;renderGame();
    }
  }
}

// 3.20：PvP 对局进行中关闭页面 = 自动投降。pagehide 覆盖关闭标签/刷新/跳转；
// beforeunload 是旧浏览器兜底。sendBeacon 在页面卸载时仍会把请求交付服务器；
// 不支持时退回 fetch keepalive。同一场对局只发一次。
Net.forfeitOnLeave=function(reason){
  try{
    if(S.mode!=='host'&&S.mode!=='guest')return;
    if(!Net.room||!S.view||!S.view.started||S.view.winner||S.over)return;
    var key=Net.matchId||Net.room;
    if(Net._leaveNotified===key)return;
    Net._leaveNotified=key;
    var payload={room:Net.room,peer:Net.id,forfeit:true,reason:reason||'page_closed'};
    if(S.user&&S.user.name)payload.name=S.user.name;
    if(S.oppName)payload.opponent=S.oppName;
    if(S.view.round)payload.rounds=S.view.round;
    try{payload.map=(typeof socialMapLabel==='function')?socialMapLabel(S.size.c,S.size.r):(S.size.c+'×'+S.size.r)}catch(e){}
    var body=JSON.stringify(payload),leaveUrl=Net.endpoint('/api/leave');
    // 页面卸载期间的 sendBeacon 用 CORS 安全类型，避免 application/json 预检在卸载时来不及完成。
    // 有些 Chromium/WebView 卸载时 sendBeacon 会返回 true 但实际没交付，所以同时用 fetch keepalive；
    // 重复 leave 在服务端是幂等的（第一次移出/发投降，第二次只返回 ok）。
    try{if(navigator.sendBeacon)navigator.sendBeacon(leaveUrl,new Blob([body],{type:'text/plain;charset=UTF-8'}))}catch(e){}
    try{fetch(leaveUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:body,keepalive:true}).catch(function(){})}catch(e){}
  }catch(e){}
};

function showTransportPrompt(){
  var tut=(S.mode==='tutorial');
  var tpzh='<h2>运输机抵达</h2><p>第 10 回合：可在自己的棋盘放置一架运输机（可以覆盖残骸），在场时每回合 K 变为 3；被击毁后恢复 2。'+(tut?'<br><b style="color:var(--gold)">教学关卡：请放置运输机（不能跳过）。</b>':'也可以跳过。')+'</p><div class="row">'+(tut?'':'<button id="tpSkip">跳过</button>')+'<button id="tpGo" class="primary">放置运输机</button>'+(tut?'<button id="tpTutExit">退出教学</button>':'')+'</div>';
  $('obox').innerHTML=(tut?tutTr('transport.promptHtml',tpzh):tpzh);
  $('overlay').classList.remove('hidden');
  Sfx.play('transport');
  if(!tut)$('tpSkip').onclick=function(){hideOverlay();sendTransport(null)};
  if(tut)$('tpTutExit').onclick=tutExit;
  $('tpGo').onclick=function(){hideOverlay();S.tp={rot:0,preview:null};S.tab='own';renderGame()};
}
function sendTransport(p){
  if(S.mode==='tutorial'){
    var tst=tutCurrent();
    if(!tst||tst.kind!=='transport')return;
    if(!p){toast(tutTr('toast.transportPlace','教学关卡请放置运输机'));renderGame();return}
    if(!tst.transportOk||!tst.transportOk(p)){toast(tst.why||tutTr('step.transport.why','请放在高亮区域（中心 (18,18)，保持默认方向）'));S.tp={rot:0,preview:null};renderGame();return}
    var rt=S.game.act('A',{type:'transport',x:p[0],y:p[1],rot:S.tp?S.tp.rot:0});
    if(!rt.ok){toast(rt.error);renderGame();return}
    S.tp=null;sync();renderGame();tutAfterTransport();return;
  }
  var a=p?{type:'transport',x:p[0],y:p[1],rot:S.tp?S.tp.rot:0}:{type:'transport',skip:true};
  if(S.role==='guest'){S.tp=null;Net.send({type:'action',action:a});renderGame();return}
  var r=S.game.act('A',a);
  if(!r.ok){toast(r.error);if(p)S.tp={rot:0,preview:null};renderGame();return}
  S.tp=null;sync();renderGame();
}
function tpOk(u,v){
  var occ={};v.units.forEach(function(z){z.cells.forEach(function(cl){occ[cl.x+','+cl.y]=1})});
  return u.cells.every(function(cl){return inBoard(cl.x,cl.y)&&!occ[cl.x+','+cl.y]});
}
function aiPlaceTransport(){
  if(S.mode!=='ai'||!S.game||S.game.round<10)return;
  var g=S.game,B=g.players.B;if(!B.transportPending)return;
  for(var t=0;t<400;t++){
    var rot=[0,90,180,270][Math.floor(Math.random()*4)];
    if(g.act('B',{type:'transport',x:Math.floor(Math.random()*COLS),y:Math.floor(Math.random()*ROWS),rot:rot}).ok)return;
  }
  g.act('B',{type:'transport',skip:true});
}
