'use strict';
/* ===== src/app/14-events.js · 界面事件绑定、键盘、移动端触摸与选机事件 ===== */
/* events */
$('bAI').onclick=function(){S.custom=false;openSetup('aiMap')};
$('bCustom').onclick=function(){openSetup('custom')};
$('bHost').onclick=function(){if(loginRequired('请先登录在线账号后再创建房间'))return;openSetup('hostMap')};
$('bJoin').onclick=function(){if(loginRequired('请先登录在线账号后再加入房间'))return;openSetup('join')};
$('bLan').onclick=function(){if(!window.BattleLAN){toast('当前版本不支持局域网联机，请使用桌面客户端');return}openSetup('lan')};
if(window.BattleLAN&&$('bLan'))$('bLan').classList.remove('hidden');
$('bBoard').onclick=function(){if(loginRequired('请先登录在线账号后查看排行榜'))return;showLeaderboard()};
function beginHost(){
  if(loginRequired('请先登录在线账号后再创建房间'))return;
  Net.create().then(function(room){lobbyShow(room,'等待对手… · 地图 '+sizeText(),false);Net.loop()}).catch(function(){toast('需要先运行 server.py')});
}
function beginLanHost(){
  if(!window.BattleLAN){toast('当前版本不支持局域网联机，请使用桌面客户端');return}
  toast('正在开启局域网房间…');
  Net.lanHost().then(function(r){
    var a=(r.info&&r.info.primaryAddress)?r.info.primaryAddress+':'+r.info.port:'';
    lobbyShow(r.room,'等待对手… · 地图 '+sizeText()+(a?' · 房主地址 '+a:''),false);
    Net.loop();
  }).catch(function(e){toast(lanErrorText(e));if(S.setup==='lanHostMap')openSetup('lan')});
}
function beginLanJoin(){
  var r=($('lanRoom')&&$('lanRoom').value||'').trim();
  if(!/^\d{4}$/.test(r)){toast('请输入 4 位房间号');return}
  var a=($('lanAddr')&&$('lanAddr').value||'').trim(),msg=$('lanMsg'),btn=$('lanJoin');
  if(msg)msg.textContent='正在局域网中查找房间 '+r+'…';
  if(btn)btn.disabled=true;
  Net.lanJoin(r,a).then(function(info){
    var te=$('toast');if(te)te.classList.remove('on');
    lobbyShow(r,'局域网房间 '+r+' · 等待房主… · 地图 '+sizeText(),false);
    Net.loop();
    Net.send({type:'hello'});
    Net.send({type:'name',name:S.user?S.user.name:'访客'});
  }).catch(function(e){
    if(btn)btn.disabled=false;
    var text=lanErrorText(e);
    if(msg)msg.textContent=text;
    toast(text);
  });
}
function tryStartRandomMatchHost(){
  if(Net.role!=='host'||!S.randomMatchActive||S.randomMatchOptionsSent)return;
  if(!S.guestRandomMatchOptions)return;
  S.randomMatchFinalOptions=terrainOptionsIntersect(S.randomMatchMyOptions,S.guestRandomMatchOptions);
  S.randomMatchOptionsSent=true;
  Net.send({type:'go',terrainOptions:S.randomMatchFinalOptions});
  startRoster('host');
}
function beginMatch(){
  if(loginRequired('请先登录在线账号后再随机匹配'))return;
  S.randomMatchMyOptions=BG.terrainNormalizeOptions(S.randomMatchMyOptions);
  S.cancelMatch=false;
  lobbyShow('','匹配中…',false);
  (function tryMatch(){
    if(S.cancelMatch)return;
    Net.match().then(function(j){
      if(S.cancelMatch)return;
      if(j.waiting){setTimeout(tryMatch,600);return}
      Net.room=j.room;Net.role=j.role;S.role=j.role;
      Net.since=0;Net.matchId=j.matchId||'';S.matchId=Net.matchId;
      S.size={c:j.cols||S.size.c,r:j.rows||S.size.r};
      S.randomMatchActive=true;S.randomMatchFinalOptions=null;S.guestRandomMatchOptions=null;S.randomMatchOptionsSent=false;
      lobbyShow(j.room,'已匹配 · '+S.size.c+'×'+S.size.r+' · 交换地形与天气选项…',false);
      $('lobbyGo').disabled=true;Net.loop();
      Net.send({type:'randomOptions',options:BG.terrainNormalizeOptions(S.randomMatchMyOptions)});
      if(j.role!=='host'){Net.send({type:'hello'});Net.send({type:'name',name:S.user?S.user.name:''})}
    }).catch(function(){S.cancelMatch=true;toast('匹配服务不可用');show('home')});
  })();
}
$('bMatch').onclick=function(){if(loginRequired('请先登录在线账号后再随机匹配'))return;openSetup('randomMap')};
$('lobbyCancel').onclick=function(){
  S.cancelMatch=true;
  if(!Net.lan){try{fetch('/api/match/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({peer:Net.id}),keepalive:true}).catch(function(){})}catch(e){}}
  if(Net.room){try{fetch(Net.endpoint('/api/leave'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:Net.room,peer:Net.id}),keepalive:true}).catch(function(){})}catch(e){}}
  Net.endLan(180);
  S.mode=null;S.role=null;S.guestHere=false;S.guestLayout=null;S.lobbyBase='';S.counterWait=false;S.hostTerrainOptions=null;S.randomMatchActive=false;S.randomMatchMyOptions=null;S.randomMatchFinalOptions=null;S.guestRandomMatchOptions=null;S.randomMatchOptionsSent=false;
  hideOverlay();
  show('home');renderUserBar();
};
$('gSur').onclick=function(){
  if(S.mode==='tutorial'){toast(tutTr('toast.surrenderDisabled','教学关卡无需投降，可点提示条上的「退出教学」'));return}
  if(!S.view||S.view.winner)return;
  askConfirm('确认投降？',function(){
    clearGamePrompts();
    if(S.role==='guest'){Net.send({type:'surrender'});return}
    S.game.surrender('A');sync();renderGame();
  });
};
$('rGo').onclick=function(){
  if(S.mode==='tutorial'){if(typeof tutRosterConfirm==='function')tutRosterConfirm();return}
  if(S.mode==='ai'){
    var capO=S.custom?S.customBudget:null;
    var pl=BG.rosterLegal(S.counts,S.size.c,S.size.r,capO);
    if(!pl.ok){toast(pl.errors[0]);return}
    var al=BG.rosterLegal(S.aiCounts,S.size.c,S.size.r,capO);
    if(!al.ok){toast('AI 编队：'+al.errors[0]);return}
    if(!S.custom&&Math.abs(BG.rosterStats(S.aiCounts).total-BG.rosterStats(S.counts).total)>BG.ROSTER.aiGap+1e-9){toast('AI 编队总价与玩家相差需 ≤ $'+BG.ROSTER.aiGap);return}
    S.aiLevel=S.custom?(S.customLevel||S.level):S.level;
    S.level=S.aiLevel;
  }
  try{Sfx.play('confirm')}catch(e){}
  saveCurrentMapLineup('player');
  if(S.mode==='ai')saveCurrentMapLineup('ai');
  flushMapLineupSave();
  if(S.randomMatchActive)beginRandomMatchPlacement();else openTerrainSetup();
};
$('rTabP').onclick=function(){S.rTarget='player';renderRoster();try{Sfx.play('toggle')}catch(e){}};
$('rTabA').onclick=function(){S.rTarget='ai';renderRoster();try{Sfx.play('toggle')}catch(e){}};
function exitAiRoster(){
  if(S.mode!=='ai')return;
  stopRosterTimer();stopPlaceTimer();
  S.mode=null;S.rTarget='player';S.custom=false;
  show('home');
}
$('rBack').onclick=exitAiRoster;
function resetLegalRoster(){
  if(S.mode==='tutorial')return;
  var isAI=S.mode==='ai',target=(isAI&&S.rTarget==='ai')?'ai':'player';
  if(isAI&&S.custom){
    var dd=customDefaultCounts(S.customBudget,S.size.c,S.size.r);
    S.counts=Object.assign({},dd);S.aiCounts=Object.assign({},dd);
    toast('已重置为自定义 PvE 合法编队（总价 $'+BG.rosterStats(dd).total+' / 预算 $'+S.customBudget+'）');
    renderRoster();return;
  }
  var MD=function(){return mapDefaultCountsForCurrentMap()};
  if(!isAI){S.counts=MD();var mds=BG.rosterStats(S.counts);toast('已重置为本图默认编队（'+mds.n+' 架，总价 $'+mds.total+'）');renderRoster();return}
  if(target==='player'){
    S.counts=MD();
    var syncAI=Math.abs(BG.rosterStats(S.aiCounts).total-BG.rosterStats(S.counts).total)>BG.ROSTER.aiGap+1e-9;
    if(syncAI)S.aiCounts=MD();
    toast('我方已重置为本图默认编队'+(syncAI?'，AI 编队同步为本图默认编队':''));
  }else{
    if(BG.rosterLegal(S.counts,S.size.c,S.size.r).ok){
      S.aiCounts=Object.assign({},S.counts);
      toast('AI 编队已重置为与玩家一致（差值 0）');
    }else{
      S.counts=MD();S.aiCounts=MD();
      var mdb=BG.rosterStats(S.counts);
      toast('双方已重置为本图默认编队（'+mdb.n+' 架，总价 $'+mdb.total+'）');
    }
  }
  renderRoster();
}
$('rFix').onclick=function(){resetLegalRoster();saveCurrentMapLineup('player');if(S.mode==='ai')saveCurrentMapLineup('ai');flushMapLineupSave();try{Sfx.play('reset')}catch(e){}};
$('pRot').onclick=function(){if(S.mode==='tutorial'&&Tut.phase==='place'){toast(tutTr('toast.placeKeepRotation','教学布阵请保持默认方向'));return}S.place.rot=(S.place.rot+90)%360;renderPlace();try{Sfx.play('rotate')}catch(e){}};
$('pRand').onclick=randomPlace;
$('pUndo').onclick=undoPlace;
$('pPick').onclick=togglePlacePanel;
$('pReset').onclick=function(){
  S.game=newPlacementGame();
  var rem={};Object.keys(S.counts).forEach(function(k){if(S.counts[k]>0)rem[k]=S.counts[k]});
  S.place={remaining:rem,order:[],selKey:null,rot:0,panel:false};S.placePreview=null;closePlacePanel();renderPlace();try{Sfx.play('reset')}catch(e){}
};
$('pOk').onclick=confirmPlace;
$('aDir').onclick=function(){S.dir=S.dir==='H'?'V':'H';S.suicide=false;S.preview=null;renderGame()};
$('aScout').onclick=function(){S.suicide=false;var u=S.view&&S.view.units.filter(function(z){return z.id===S.sel})[0];if(u&&u.key==='awacs'){S.jam=false;S.awacsMode='recon';S.preview=null;if(isMobile())S.tab='enemy';renderGame();return}S.scout=S.scout==='basic'?'advanced':'basic';S.preview=null;renderGame()};
$('aRepair').onclick=function(){S.repair=!S.repair;S.suicide=false;S.sel=null;S.preview=null;S.move=false;S.jam=false;S.awacsMode=null;if(S.repair&&isMobile())S.tab='own';renderGame()};
$('aSpeed').onclick=function(){if(S.sel)humanAct({type:'speedup',unitId:S.sel})};
$('aJam').onclick=function(){var u=S.view&&S.view.units.filter(function(z){return z.id===S.sel})[0];if(!u||u.key!=='awacs')return;S.jam=!S.jam;S.suicide=false;S.repair=false;S.preview=null;S.move=false;S.awacsMode=S.jam?'jam':'recon';if(S.jam&&isMobile())S.tab='own';if(S.jam)toast('点我方棋盘选择干扰中心（3×3，1K）');renderGame()};
$('aSuicide').onclick=function(){var v=S.view,u=v&&v.units.filter(function(z){return z.id===S.sel})[0];if(!u||(u.key!=='strat'&&u.key!=='transport')||S.mode==='tutorial')return;if(!v.canAct||u.acted||u.noAct){toast(u.acted?'该单位已行动':'该单位现在不能行动');return}if(v.k<2){toast('K 不足（自杀式攻击要 2K）');return}S.suicide=!S.suicide;S.repair=false;S.jam=false;S.preview=null;S.awacsTarget=null;if(S.suicide){if(isMobile())S.tab='enemy';toast('请选择敌方棋盘 7×7 中心；确认后消耗 2K，该单位消失')}renderGame()};
$('gEnd').onclick=function(){humanAct({type:'endTurn'})};
$('zi').onclick=function(){S.zoom=Math.min(3,(S.zoom||1)+1);renderGame()};
$('zo').onclick=function(){S.zoom=Math.max(1,(S.zoom||1)-1);renderGame()};
$('gPick').onclick=function(){if(isMobile())openUnitPanel()};
$('gupClose').onclick=closeUnitPanel;
$('gUnitPanel').onclick=function(e){if(e.target===this)closeUnitPanel()};

var pc=$('pc');
pc.addEventListener('pointerdown',function(e){
  e.preventDefault();
  var p=cellAt(pc,e);if(!p)return;
  if(!S.place.selKey){
    var pu=placedUnitAt(p[0],p[1]);
    if(pu)toast('已放置 '+BG.UNITS[pu.key].name+'；电脑右键可取消，手机点「选择单位」→「取消放置」');
    else toast(isMobile()?'请先点「选择单位」选择要放置的单位':'请先在右侧列表选择单位');
    return;
  }
  var tutP=(S.mode==='tutorial'&&Tut.phase==='place');
  if(isMobile()){
    var ap=p;
    if(tutP){var sn=tutSnap(S.place.selKey,p);if(!sn){if(S.placePreview&&previewOk()&&S.placePreview[0]===p[0]&&S.placePreview[1]===p[1]){placeAt(p[0],p[1]);return}toast(tutTr('toast.placeClickHighlighted','请点击高亮位置'));return}ap=sn}
    if(S.placePreview&&S.placePreview[0]===ap[0]&&S.placePreview[1]===ap[1]){
      if(previewOk())placeAt(ap[0],ap[1]);else toast('这里放不下');
    }else{S.placePreview=ap;renderPlace()}
  }else placeAt(p[0],p[1]);
});
pc.addEventListener('pointermove',function(e){if(isMobile())return;S.hover=cellAt(pc,e);drawPlace()});
pc.addEventListener('pointerleave',function(){S.hover=null;drawPlace()});
pc.addEventListener('contextmenu',function(e){
  e.preventDefault();
  if($('place').classList.contains('hidden'))return;
  var p=cellAt(pc,e);if(!p)return;
  var u=placedUnitAt(p[0],p[1]);
  if(u){cancelPlaced(u.id);return}
  S.placePreview=null;renderPlace();
});
function bind(cv,fn){cv.addEventListener('pointerdown',function(e){e.preventDefault();var p=cellAt(cv,e);if(p){S.hover=p;S.hoverSide=cv.id==='ec'?'enemy':'own';fn(p)}});cv.addEventListener('pointermove',function(e){if(isMobile())return;S.hover=cellAt(cv,e);S.hoverSide=S.hover?(cv.id==='ec'?'enemy':'own'):null;if(S.view)renderGame()});cv.addEventListener('pointerleave',function(){S.hover=null;S.hoverSide=null;if(S.view)renderGame()})}
bind($('oc'),function(p){
  var v=S.view;if(!v)return;
  if(S.tp){
    var tu=BG.makeUnit('tp','transport',S.tp.rot,p[0],p[1]),tok=tpOk(tu,v);
    if(isMobile()){
      if(S.tp.preview&&S.tp.preview[0]===p[0]&&S.tp.preview[1]===p[1]){if(tok)sendTransport(p);else toast('这里放不下')}
      else{S.tp.preview=p;renderGame()}
    }else{if(tok)sendTransport(p);else toast('这里放不下')}
    return;
  }
  if(S.repair){
    var ru=v.units.filter(function(z){return z.cells.some(function(c){return c.x===p[0]&&c.y===p[1]&&c.hit})})[0];
    if(!ru){toast('这里没有可修理的受损格');return}
    if(repairBlockedUi(v,p[0],p[1])){toast('被战略轰炸的区域本回合无法修理，其他区域可正常修理');return}
    humanAct({type:'repair',unitId:ru.id,x:p[0],y:p[1]});S.repair=false;renderGame();return
  }
  if(S.jam){
    var jsel=v.units.filter(function(z){return z.id===S.sel})[0];
    if(!jsel||jsel.key!=='awacs'){S.jam=false;renderGame();return}
    if(humanAct({type:'jam',unitId:jsel.id,x:p[0],y:p[1]})){S.jam=false;S.sel=null;S.awacsMode=null;S.preview=null;renderGame()}
    return;
  }
  var sel=v.units.filter(function(z){return z.id===S.sel})[0];
  if(S.move&&sel&&(sel.key==='decoy'||sel.key==='repairtruck')){
    var occ=v.units.filter(function(z){return z.cells.some(function(c){return c.x===p[0]&&c.y===p[1]})})[0];
    if(occ&&occ.id!==sel.id){pick(occ,v);return}
    if(humanAct({type:'move',unitId:sel.id,x:p[0],y:p[1]})){S.move=false;S.sel=null;renderGame()}
    return;
  }
  var u=v.units.filter(function(z){return z.cells.some(function(c){return c.x===p[0]&&c.y===p[1]})})[0];
  if(u)pick(u,v);
});
bind($('ec'),function(p){
  var v=S.view;if(!v)return;
  if(S.awacsTarget){
    var okA=humanAct({type:'awacs',counter:true,fighterId:S.awacsTarget.fighterId,x:p[0],y:p[1]});
    if(okA){var gst=(S.role==='guest');S.awacsTarget=null;S.awacsModal=gst;renderGame()}
    return;
  }
  if(S.counterNeed){var k=p[0]+','+p[1];if(S.counterPick.indexOf(k)<0)S.counterPick.push(k);if(S.counterPick.length>=S.counterNeed)finishCounter(S.counterPick.map(function(s){var a=s.split(',');return [+a[0],+a[1]]}));else renderGame();return}
  if(S.jam){toast('干扰请点击我方棋盘选择 3×3 中心');return}
  if(!v.canAct){toast(v.turn!==v.you?'还没轮到你':'现在不能操作');return}
  var u=v.units.filter(function(z){return z.id===S.sel})[0];if(!u){toast('先选单位');return}
  if(!unitReady(u,v)){toast(terrainUiUnitIn(v,u,'wind')?'强风带内的飞机不可行动':terrainUiColdwaveFrozen(v,u)?'寒潮内的一格单位无法行动':'该单位不能行动');return}
  if(isMobile()){S.preview=(S.preview&&S.preview[0]===p[0]&&S.preview[1]===p[1])?null:p;renderGame();if(S.preview===null)doTarget(p[0],p[1])}
  else doTarget(p[0],p[1]);
});
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){S.tab=b.dataset.tab;document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x===b)});renderGame()}});
window.addEventListener('keydown',function(e){
  var tag=(e.target&&e.target.tagName)||'';
  if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
  var k=e.key;
  if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='Z')){
    if(!$('place').classList.contains('hidden')){e.preventDefault();undoPlace();return}
  }
  if((k==='r'||k==='R')){
    if(S.tp){if(S.mode==='tutorial'){toast(tutTr('toast.transportKeepRotation','教学关卡请保持默认方向'));return}S.tp.rot=(S.tp.rot+90)%360;renderGame();return}
    if(!$('place').classList.contains('hidden')){
      if(S.mode==='tutorial'&&Tut.phase==='place'){toast(tutTr('toast.placeKeepRotation','教学布阵请保持默认方向'));return}
      if(S.place.selKey){S.place.rot=(S.place.rot+90)%360;renderPlace()}
      return;
    }
    if(!$('game').classList.contains('hidden')){S.dir=S.dir==='H'?'V':'H';S.preview=null;renderGame();return}
  }
  if(k==='Escape'&&!$('place').classList.contains('hidden')){if(S.place.panel){closePlacePanel();return}if(S.placePreview){S.placePreview=null;renderPlace();return}}
  if(k==='Escape'&&$('gUnitPanel')&&$('gUnitPanel').classList.contains('open')){closeUnitPanel();return}
  if(k==='Escape'&&S.counterNeed)finishCounter([]);
  if(k==='Escape'&&S.awacsTarget)awacsSkip();
  if(k==='Escape'&&S.suicide){S.suicide=false;S.preview=null;renderGame()}
  if(k==='Escape'&&!$('roster').classList.contains('hidden')&&S.mode==='ai')exitAiRoster();
});
window.addEventListener('beforeunload',function(){if(typeof Net!=='undefined'&&Net.forfeitOnLeave)Net.forfeitOnLeave((window.BattleDesktop&&BattleDesktop.platform==='android')?'app_closed':undefined);if(window.BattleDesktop)Store.logout(true);else Store.logout()});
window.addEventListener('pagehide',function(){if(typeof Net!=='undefined'&&Net.forfeitOnLeave)Net.forfeitOnLeave((window.BattleDesktop&&BattleDesktop.platform==='android')?'app_closed':undefined)});
// 注意：手机切到后台（visibilitychange hidden）不算关闭软件，不能在这里触发投降。
// 关闭软件仍由 pagehide / beforeunload 以及 Android 原生活动销毁等真正离开事件处理。
window.addEventListener('resize',function(){if(!$('place').classList.contains('hidden'))renderPlace();if(!$('game').classList.contains('hidden'))renderGame()});
