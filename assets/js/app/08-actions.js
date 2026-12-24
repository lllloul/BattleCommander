'use strict';
/* ===== src/app/08-actions.js · 行动执行、预警机反击 UI、doTarget（含高级侦察警报触发） ===== */
/* actions */
function refresh(){if(S.role==='guest'){renderGame();return}S.view=S.game.viewFor('A');renderGame();if(S.role==='host'&&S.game)Net.send({type:'view',view:S.game.viewFor('B')})}
function sync(){refresh()}
function playActSound(a){if(!a)return;try{var m={speedup:'speedup',repair:'repair',move:'move',jam:'jam',endTurn:'turnEnd',skipTransport:'close'};if(m[a.type])Sfx.play(m[a.type])}catch(e){}}
function humanAct(a){
  if(S.mode==='tutorial'){
    if(!tutCheckAct(a))return false;
    var r0=S.game.act('A',a);if(!r0.ok){toast(r0.error);return false}
    playActSound(a);sync();tutAfterAct(a);return true;
  }
  if(S.role==='guest'){Net.send({type:'action',action:a});playActSound(a);return true}
  var r=S.game.act('A',a);if(!r.ok){toast(r.error);return false}
  playActSound(a);autoAI();sync();maybeAI();return true;
}
function autoAI(){if(S.mode!=='ai'||!S.game)return;aiPlaceTransport();var n=0;while(S.game.pending.length&&S.game.pending[0].pid==='B'&&n++<4){var p=S.game.pending[0];S.game.act('B',{type:'counter',targets:BG.AI.counter(S.game,'B',p.remaining,S.aiLevel||S.level)})}}
var aiT=null;
function aiDelayMs(){
  if(S.aiDelayOverride!=null)return Math.max(0,Math.min(2000,Number(S.aiDelayOverride)||0));
  if(!(S.prefs&&S.prefs.aiWait))return 0;
  // 0–2 秒；0–1 秒概率更大（70%）
  return Math.random()<0.7 ? Math.random()*1000 : 1000+Math.random()*1000;
}
function aiPause(base){var on=!!(S.prefs&&S.prefs.aiWait);return Math.round(on?aiDelayMs():base)}
function terrainAIFallback(g){
  // 雷暴会让原定攻击超出 K；强风带会让目标或单位不可行动。这里给 AI 找一个合法行动，避免它直接空过回合。
  var P=g.players.B, k=P.k;
  var ready=P.board.units.filter(function(u){return u.alive&&u.noActRound!==g.round&&!P.acted.has(u.id)&&!BG.terrainUnitIn(g,'wind',u,'B')&&!BG.terrainColdwaveFrozen(g,u,'B');});
  for(var i=0;i<ready.length;i++){
    var u=ready[i];
    if(['fighter','bomber','strat'].indexOf(u.key)<0) continue;
    if(u.key==='bomber'&&u.cooldown>0) continue;
    if(u.key==='strat'&&u.prep>0) continue;
    var base=u.key==='fighter'?BG.fighterAttackCost(g,'B'):(u.key==='strat'?2:1);
    var unitK=base+BG.terrainActionCost(g,u,'B');
    if(unitK>k) continue;
    for(var t=0;t<120;t++){
      var x=Math.floor(Math.random()*g.cols),y=Math.floor(Math.random()*g.rows),dir=Math.random()<.5?'H':'V';
      var cells=g.attackCells(u,x,y,dir);
      if(!cells.length||BG.terrainTargetIn(g,'wind',cells,'A'))continue;
      if(u.key!=='fighter'&&BG.terrainMountainHit(g,cells,'A'))continue;
      if(unitK+(BG.terrainTargetIn(g,'thunder',cells,'A')?1:0)<=k)return {type:'attack',unitId:u.id,x:x,y:y,dir:dir};
    }
  }
  for(var j=0;j<ready.length;j++){
    var su=ready[j]; if(su.key!=='recon'&&su.key!=='awacs')continue;
    var scanK=(su.key==='awacs'?2:1)+BG.terrainActionCost(g,su,'B'); if(scanK>k)continue;
    for(var q=0;q<80;q++){
      var sx=Math.floor(Math.random()*g.cols),sy=Math.floor(Math.random()*g.rows),sd=Math.random()<.5?'H':'V';
      var sc=g.reconCells(su,sx,sy,sd,true);
      if(sc.length&&!BG.terrainTargetIn(g,'wind',sc,'A'))return {type:'recon',unitId:su.id,mode:'basic',x:sx,y:sy,dir:sd};
    }
  }
  return null;
}
function maybeAI(){
  if(S.mode!=='ai'||!S.game||S.game.winner)return;
  var g=S.game;
  if(g.pending.length){if(g.pending[0].pid==='A')startCounter(g.pending[0].remaining);return}
  if(g.reaction){
    if(g.reaction.pid==='A')return;
    clearTimeout(aiT);
    aiT=setTimeout(function(){
      if(!S.game||g.winner||!g.reaction||g.reaction.pid!=='B')return;
      var dec=BG.AI.awacsReaction(g,'B',S.aiLevel||S.level)||{counter:false};
      var act=dec.counter?{type:'awacs',counter:true,fighterId:dec.fighterId,x:dec.x,y:dec.y}:{type:'awacs',counter:false};
      var rr=g.act('B',act);
      if(!rr.ok)g.act('B',{type:'awacs',counter:false});
      sync();if(!g.winner)maybeAI();
    },aiPause(480));
    return;
  }
  if(g.turn!=='B')return;
  clearTimeout(aiT);
  aiT=setTimeout(function(){if(!S.game||g.winner)return;aiPlaceTransport();var a=BG.AI.action(g,'B',S.aiLevel||S.level),r=a?g.act('B',a):{ok:false};for(var at=0;!r.ok&&at<6;at++){a=BG.AI.action(g,'B',S.aiLevel||S.level);if(!a)break;r=g.act('B',a)}if(!r.ok){var fb=terrainAIFallback(g);if(fb)r=g.act('B',fb)}if(!r.ok)g.act('B',{type:'endTurn'});autoAI();sync();if(!g.winner)maybeAI()},aiPause(420));
}
function startCounter(n){S.counterNeed=n;S.counterPick=[];if(isMobile())S.tab='enemy';renderGame()}
function finishCounter(t){
  if(S.mode==='tutorial'){
    var st=tutCurrent();
    if(!st||st.kind!=='counter'||!st.counterOk||!st.counterOk(t)){toast((st&&st.why)||tutTr('toast.counterHighlighted','请点击高亮格选择反击目标'));S.counterPick=[];renderGame();return}
    S.counterNeed=0;S.counterPick=[];S.counterWait=true;
    if(t&&t.length){FX.add('counter',t,'enemy',650);Sfx.play('counter');screenFlash()}
    var rr=S.game.act('A',{type:'counter',targets:t});
    if(!rr.ok){toast(rr.error);S.counterWait=false;renderGame();return}
    sync();S.counterWait=false;renderGame();
    tutAfterCounter();
    return;
  }
  S.counterNeed=0;S.counterPick=[];S.counterWait=true;
  if(t&&t.length){FX.add('counter',t,'enemy',650);Sfx.play('counter');screenFlash()}
  if(S.role==='guest'){Net.send({type:'counter',targets:t});renderGame();return}
  var r=S.game.act('A',{type:'counter',targets:t});
  if(!r.ok)toast(r.error);
  sync();S.counterWait=false;renderGame();maybeAI();
}

/* ---------- 预警机反击 UI ---------- */
function awacsSkip(){
  if(!S.view||!S.view.reaction)return;
  var wasGuest=S.role==='guest';
  S.awacsTarget=null;S.awacsModal=true;
  humanAct({type:'awacs',counter:false});
  if(!wasGuest){S.awacsModal=false;renderGame()}
}
function showAwacsPrompt(v){
  var tutStep=(S.mode==='tutorial'&&Tut.active)?tutCurrent():null;
  var noSkip=!!(tutStep&&tutStep.kind==='awacsReact');
  var html='';
  if(noSkip&&tutPackActive()){
    var fbtns='';(v.reaction.fighters||[]).forEach(function(f,i){
      var lab=tutTrf('awacs.fighterBtn','用战斗机反击（HP {hp}{noAct}）',{hp:f.hp,noAct:f.noAct?tutTr('awacs.noAct',' · 本回合禁动'):''});
      fbtns+='<button class="awF'+(i===0?' primary':'')+'" data-fid="'+f.id+'">'+lab+'</button>';
    });
    html=tutTrf('awacs.tutorialHtml','',{fighters:fbtns});
  }else{
    html='<h2>预警机发现敌方侦察！</h2><p>敌方侦察进入了预警区。可在本回合开始前用 <b>1 架战斗机</b> 反击：<b>免费</b>攻击敌方任意 1 格；出击的战斗机<b>本回合不能行动</b>，我方预警反击随后<b>冷却 1 个敌方回合</b>（多架预警机共享）。若不反击，敌方不会发现触发了预警机。</p>';
    if(noSkip)html+='<p style="color:var(--gold)">教学关卡：请选择战斗机完成一次预警反击。</p>';
    html+='<div class="row">';
    if(!noSkip)html+='<button id="awSkip">放弃（敌方不会发现）</button>';
    (v.reaction.fighters||[]).forEach(function(f,i){html+='<button class="awF'+(i===0?' primary':'')+'" data-fid="'+f.id+'">用战斗机反击（HP '+f.hp+(f.noAct?' · 本回合禁动':'')+'）</button>'});
    html+='</div>';
  }
  $('obox').innerHTML=html;$('overlay').classList.remove('hidden');try{Sfx.play('react')}catch(e){}
  var sk=$('awSkip');if(sk)sk.onclick=function(){hideOverlay();S.awacsModal=true;awacsSkip()};
  $('obox').querySelectorAll('.awF').forEach(function(btn){btn.onclick=function(){hideOverlay();S.awacsModal=false;S.awacsTarget={fighterId:btn.dataset.fid};S.preview=null;if(isMobile())S.tab='enemy';toast(tutTr('awacs.toast.pickTarget','点击敌方棋盘选择 1 格反击目标'));renderGame()}});
}
/* target execute (desktop immediate / mobile preview) */
function reconWarnSig(v){
  if(!v||!v.log||!v.log.length)return '';
  var last=v.log[v.log.length-1];
  if(!last||last.kind!=='reconwarn')return '';
  return (v.turn||'')+'|'+(v.round||0)+'|'+(v.k||0)+'|'+v.log.length+'|'+last.text;
}
function doSuicideTarget(u,x,y){
  var v=S.view;
  var cells=preview(v,u,[x,y]);
  var suicideK=2+(terrainUiUnitIn(v,u,'thunder')?1:0)+(cells.some(function(c){return terrainUiKindAt(v,c[0],c[1],terrainUiOther(v.you))==='thunder'})?1:0);
  if(v.k<suicideK){toast('K 不足（本次自杀式攻击要 '+suicideK+'K）');return}
  var msg='确认发动<b>自杀式攻击</b>？<br>目标中心 ('+x+','+y+')，攻击范围 <b>7×7</b>（'+cells.length+' 格）；<br>消耗 <b>'+suicideK+'K</b>，<b>'+escS(u.name)+'</b> 攻击后消失（不留残骸），并令敌方下个回合 <b>K−1</b>。<br><span style="color:var(--muted);font-size:12px">确认后不可撤销；若中心是防空气球，将先触发气球反击。</span>';
  askConfirm(msg,function(){
    var ok=humanAct({type:'attack',unitId:u.id,mode:'suicide',x:x,y:y});
    if(ok){
      S.suicide=false;S.preview=null;S.sel=null;
      FX.add('attack',cells,'enemy',700);try{Sfx.play(u.key==='strat'?'stratAttack':'attack')}catch(e){}screenFlash();shakeScreen();renderGame();
    }
  },function(){S.preview=null;renderGame()});
}
function doTarget(x,y){
  var v=S.view,u=v.units.filter(function(z){return z.id===S.sel})[0];
  if(S.suicide&&u&&(u.key==='strat'||u.key==='transport')){
    if(!v.canAct||u.acted||u.noAct){toast('该单位现在不能行动');return}
    if(v.k<2){toast('K 不足（自杀式攻击要 2K）');return}
    doSuicideTarget(u,x,y);return;
  }
  if(!u||!unitReady(u,v)){toast(terrainUiUnitIn(v,u,'wind')?'强风带内的飞机不可行动':terrainUiColdwaveFrozen(v,u)?'寒潮内的一格单位无法行动':'该单位不能行动');return}
  if(u.key==='missile'||u.key==='decoy'||u.key==='transport'){toast('该单位不能攻击');return}
  S.preview=null;
  var cells=preview(v,u,[x,y]);
  var isRecon=(u.key==='recon'||u.key==='awacs');
  var isAdvancedRecon=(isRecon&&u.key==='recon'&&S.scout==='advanced');
  var isGuest=(S.role==='guest');
  var logBefore=(S.game&&S.game.log)?S.game.log.length:0;
  var preSig=(isGuest&&isRecon)?reconWarnSig(v):'';
  var ok=isRecon?humanAct({type:'recon',unitId:u.id,mode:(u.key==='awacs'?'basic':S.scout),x:x,y:y,dir:S.dir})
                :humanAct({type:'attack',unitId:u.id,x:x,y:y,dir:S.dir});
  if(ok){
    var alert=false;
    if(isRecon&&!isGuest&&S.game&&S.game.log){
      alert=S.game.log.slice(logBefore).some(function(e){return e.kind==='reconwarn'});
    }
    if(isGuest&&isRecon){
      var pnd={cells:cells.slice(),prevSig:preSig,advanced:isAdvancedRecon,before:{k:v.k,turn:v.turn,round:v.round,logLen:v.log?v.log.length:0}};
      S._pendingReconAlert=pnd;
      setTimeout(function(){if(S._pendingReconAlert===pnd)S._pendingReconAlert=null},3000);
    }
    FX.add(alert?'reconAlert':(isRecon?'recon':'attack'),cells,'enemy',alert?1600:(isRecon?1000:700));
    if(isRecon){
      if(isGuest&&isAdvancedRecon){/* guest waits for result: reconAdv or reconHit in renderGame */}
      else Sfx.play(alert?'reconHit':(isAdvancedRecon?'reconAdv':'recon'));
    }else{
      Sfx.play(u.key==='strat'?'stratAttack':'attack');
    }
    if(!isRecon){screenFlash();if(u.key!=='fighter')shakeScreen()}
  }
}
