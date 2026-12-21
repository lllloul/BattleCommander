'use strict';
/* ===== src/app/13-overlays.js · 弹窗/提示/结算/完整战报/回放等覆盖层 ===== */
/* boxes */
function waitBox(t,s){$('obox').innerHTML='<h2>'+t+'</h2><p>'+s+'</p>';$('overlay').classList.remove('hidden')}
function hideOverlay(){$('overlay').classList.add('hidden');var tb=$('overlay').querySelector('.box');if(tb)tb.classList.remove('terrain-box')}
function banner(text){var b=$('banner');b.innerHTML='<span>'+text+'</span>';b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(function(){b.classList.remove('on')},1000)}
function winReasonText(w,reason){
  if(reason==='app_closed')return w==='you'?'对手关闭软件，视为投降':'你关闭软件，视为投降';
  if(reason==='page_closed')return w==='you'?'对手关闭页面，视为投降':'你关闭页面，视为投降';
  if(reason==='inactive')return w==='you'?'对手连续 5 回合未行动，自动投降':'你连续 5 回合未行动，自动投降';
  if(reason==='surrender')return w==='you'?'对手已投降':'你已投降';
  return w==='you'?'对方攻击机全灭':'你的攻击机全灭';
}
function gameOver(w){
  var reason=S.view&&S.view.winReason;
  Sfx.play(w==='you'?'win':'lose');
  var isAI=S.mode==='ai',ptsLine='';
  if(isAI){
    var lv=AI_POINTS[S.aiLevel||S.level]||AI_POINTS.normal;
    if(S.custom)ptsLine='<p class="ptline">自定义 PvE：不计积分、不计 AI 场数、不上榜</p>';
    else if(S.aiScored){var dd=aiDelta(S.aiLevel||S.level,w==='you');ptsLine='<p class="ptline">AI 积分 '+(dd>0?'+':'')+dd+'（'+lv.name+'难度）</p>'}
    else ptsLine='<p class="ptline">练习模式：不计积分、不计 AI 场数</p>';
  }else if(Net.lan)ptsLine='<p class="ptline">局域网对战 · 不计入账号积分与战绩</p>';
  else ptsLine='<p class="ptline">PvP 战绩已记录</p>';
  if(isAI&&window.BattleDesktop&&!S.user)ptsLine='<p class="ptline">'+escS(TT('游客模式：本局不计入账号积分与战绩'))+'</p>';
  if(!S.reported&&S.user&&!Net.lan){
    S.reported=true;
    if(!(isAI&&(!S.aiScored||S.custom))){
      var extra=isAI?{difficulty:S.aiLevel||S.level,scored:true}:{
        rounds:Math.max(1,Number((S.view&&S.view.round)||(S.game&&S.game.round))||1),
        opponent:S.oppName||'',
        map:(typeof socialMapLabel==='function'?socialMapLabel(S.size.c,S.size.r):(S.size.c+'×'+S.size.r)),
        matchId:Net.matchId||'', room:Net.room||''
      };
      Store.report(S.user.name,S.userPw,isAI?'ai':'pvp',w==='you',extra).then(function(u){if(u){S.user=u;renderUserBar()}}).catch(function(){});
    }
  }
  $('obox').innerHTML='<div class="big">'+(w==='you'?'胜':'负')+'</div><p>'+winReasonText(w,reason)+'</p>'+ptsLine+
    '<div class="row"><button id="obExit">退出</button><button id="obBoard">布阵</button><button id="obLog">战报</button><button id="obCopy">复制战报</button></div>';
  $('overlay').classList.remove('hidden');
  $('obExit').onclick=function(){
    hideOverlay();
    if(Net.room){try{fetch(Net.endpoint('/api/leave'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:Net.room,peer:Net.id}),keepalive:true})}catch(e){}}
    Net.endLan(160);
  S.view=null;S.game=null;S.over=false;S.reported=false;S.move=false;S.suicide=false;S.oppName='';S.mode=null;S.custom=false;
    clearGamePrompts();
    show('home');renderUserBar();
  };
  $('obBoard').onclick=function(){openReview('board')};
  $('obLog').onclick=function(){openReview('log')};
  $('obCopy').onclick=copyReport;
}
function askConfirm(text,onYes,onNo){
  $('obox').innerHTML='<p>'+text+'</p><div class="row"><button id="cNo">取消</button><button id="cYes" class="primary">确认</button></div>';
  $('overlay').classList.remove('hidden');
  $('cNo').onclick=function(){hideOverlay();if(onNo)onNo()};
  $('cYes').onclick=function(){hideOverlay();onYes()};
}
function setReviewCanvas(cv,cs){
  var d=window.devicePixelRatio||1;cv.width=COLS*cs*d;cv.height=ROWS*cs*d;
  cv.style.width=(COLS*cs)+'px';cv.style.height=(ROWS*cs)+'px';
  var c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return c;
}
function drawSnap(cv,units,cs){
  var c=setReviewCanvas(cv,cs);grid(c,cs);
  units.forEach(function(u){u.cells.forEach(function(cl){
    fill(c,cl.x,cl.y,cs,color(u.key),.92);
    if(cl.hit)fill(c,cl.x,cl.y,cs,'#6e1616',.75);
    if(cl.core){c.fillStyle='#ffd24a';c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(1,cs*.1),0,7);c.fill()}
  })});
}
function fullLogEntries(){
  var v=S.view||{};
  var entries=v.fullLog&&v.fullLog.length?v.fullLog:null;
  if(!entries&&S.game&&(S.mode==='ai'||S.mode==='host')){
    try{var fv=S.game.viewFor('A');entries=fv.fullLog||fv.log}catch(e){}
  }
  if(!entries)entries=v.log||[];
  return entries;
}
function lineupSummary(arr){
  var c={};(arr||[]).forEach(function(u){c[u.key]=(c[u.key]||0)+1});
  return Object.keys(c).map(function(k){return (BG.UNITS[k]?BG.UNITS[k].name:k)+' ×'+c[k]}).join('、')||'（无）';
}
function reportText(){
  var v=S.view||{};
  var entries=fullLogEntries();
  if(!entries.length)return '';
  var lines=[],isAI=S.mode==='ai',isTut=S.mode==='tutorial';
  var lv=AI_POINTS[S.aiLevel||S.level]||AI_POINTS.normal;
  lines.push('空战指挥官 · 完整战报');
  try{lines.push('时间：'+new Date().toLocaleString('zh-CN',{hour12:false}))}catch(e){}
  lines.push('模式：'+(isTut?'教学关卡（固定对局）':(isAI&&S.custom)?('自定义 PvE · '+lv.name+'（不计分、不计场）'):isAI?('人机 · '+lv.name+(S.aiScored?' · 积分':' · 练习')):'PvP 联机'));
  var res=v.winner?(v.winner==='you'?'胜':'负'):'—';
  lines.push('结果：'+res+(v.winner?('（'+winReasonText(v.winner,v.winReason)+'）'):''));
  lines.push('地图：'+(v.cols||COLS)+' × '+(v.rows||ROWS));
  var myName=(S.user&&S.user.name)||'我';
  if(isTut)lines.push('玩家：'+myName+'  vs  教学对手');
  else if(isAI)lines.push('玩家：'+myName+'  vs  AI（'+lv.name+'）');
  else lines.push('玩家：'+myName+(S.oppName?('  vs  '+S.oppName):''));
  if(v.reveal&&!v.revealPartial){
    var la=isTut?'A 方（玩家）':(isAI?'A 方（玩家）':'A 方（房主）');
    var lb=isTut?'B 方（教学对手）':(isAI?'B 方（AI）':'B 方（房客）');
    lines.push(la+'：'+v.reveal.A.length+' 架 —— '+lineupSummary(v.reveal.A));
    lines.push(lb+'：'+v.reveal.B.length+' 架 —— '+lineupSummary(v.reveal.B));
  }
  lines.push('');
  lines.push('—— 完整战报（共 '+entries.length+' 条）——');
  entries.forEach(function(e){lines.push(e.text)});
  return lines.join('\n');
}
function legacyCopy(text){
  try{
    var ta=document.createElement('textarea');
    ta.value=text;ta.setAttribute('readonly','');
    ta.style.position='fixed';ta.style.left='-9999px';ta.style.top='0';ta.style.opacity='0';
    document.body.appendChild(ta);
    ta.focus();ta.select();ta.setSelectionRange(0,text.length);
    var ok=document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }catch(e){return false}
}
function showCopyFallback(text){
  $('obox').innerHTML='<h2>请手动复制战报</h2><p>浏览器限制了自动复制，已为你全选下面的战报，按 Ctrl+C 或长按复制。</p><textarea id="cpText" readonly></textarea><div class="row"><button id="cpClose" class="primary">关闭</button></div>';
  $('overlay').classList.remove('hidden');
  var ta=$('cpText');ta.value=text;
  setTimeout(function(){try{ta.focus();ta.select();ta.setSelectionRange(0,text.length)}catch(e){}},30);
  $('cpClose').onclick=function(){
    hideOverlay();
    if(!$('review').classList.contains('hidden'))return;
    if(!$('game').classList.contains('hidden')&&S.view&&S.view.winner)gameOver(S.view.winner);
  };
}
function copyReport(){
  var text=reportText();
  if(!text){toast('暂无战报');return}
  window.__lastReportText=text;
  var lines=text.split('\n').length;
  function done(ok){
    window.__lastCopyOk=!!ok;
    if(ok)toast('战报已复制（共 '+lines+' 行）');
    else showCopyFallback(text);
  }
  function fallback(){done(legacyCopy(text))}
  try{
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(function(){done(true)},fallback);
    else fallback();
  }catch(e){fallback()}
}
function openReview(tab){
  var v=S.view;if(!v)return;
  dims(v.cols||26,v.rows||36);
  S.reviewTab=tab;
  $('overlay').classList.add('hidden');
  show('review');
  $('rvBoard').classList.toggle('on',tab==='board');
  $('rvLog').classList.toggle('on',tab==='log');
  $('rvBoards').style.display=tab==='board'?'flex':'none';
  $('rvLogBox').classList.toggle('hidden',tab!=='log');
  if(tab==='board'){
    var rv=v.reveal||{A:[],B:[]};
    $('rvTitle').textContent=v.revealPartial?'对手已离开，仅显示你的布阵（对手布阵不可用）':'A 方 '+rv.A.length+' 架 · B 方 '+rv.B.length+' 架';
    var cs=isMobile()?Math.max(5,Math.min(11,Math.floor((innerWidth-30)/COLS),Math.floor((innerHeight-260)/(ROWS*2))))
                     :Math.max(6,Math.min(14,Math.floor((innerWidth-90)/(COLS*2)),Math.floor((innerHeight-170)/ROWS)));
    drawSnap($('rvA'),rv.A,cs);drawSnap($('rvB'),rv.B,cs);
  }else{
    var entries=fullLogEntries();
    $('rvTitle').textContent='完整战报 · 共 '+entries.length+' 条';
    var box=$('rvLogBox');box.innerHTML='';
    var bar=document.createElement('div');bar.className='rvlogbar';
    bar.innerHTML='<span>完整战报 · 共 '+entries.length+' 条（已全部显示）</span><button id="rvCopy2">一键复制</button>';
    box.appendChild(bar);
    entries.forEach(function(e){var d=document.createElement('div');d.className=e.kind;d.textContent=e.text;box.appendChild(d)});
    box.scrollTop=0;
    $('rvCopy2').onclick=copyReport;
  }
}
$('rvClose').onclick=function(){show('game');if(S.mode==='tutorial'){if(Tut.done)tutShowComplete();return}if(S.view&&S.view.winner)gameOver(S.view.winner)};
$('rvBoard').onclick=function(){openReview('board')};
$('rvLog').onclick=function(){openReview('log')};
$('rvCopy').onclick=copyReport;
$('rvBoard').classList.remove('on');
