'use strict';
/* ===== src/app/06-placement.js · 布阵：选机、放置/撤销/旋转、手机选机面板 ===== */
/* placement：任选单位、撤销、右键取消、手机选机面板 */
function placeTotal(){var n=0;Object.keys(S.place.remaining).forEach(function(k){n+=S.place.remaining[k]||0});return n}
function placeCount(){return S.place.order.length}
function placeUnitAt(id){var us=S.game.players.A.board.units;for(var i=0;i<us.length;i++)if(us[i].id===id)return us[i];return null}
function placedUnitAt(x,y){var us=S.game.players.A.board.units;for(var i=0;i<us.length;i++){var u=us[i];if(u.cells.some(function(c){return c.x===x&&c.y===y}))return u}return null}
function startPlacement(){
  dims(S.size.c,S.size.r);
  if(S.mode==='ai')S.aiLevel=S.custom?(S.customLevel||S.level):S.level;
  S.game=new BG.Game(COLS,ROWS);
  var rem={};Object.keys(S.counts).forEach(function(k){if(S.counts[k]>0)rem[k]=S.counts[k]});
  S.place={remaining:rem,order:[],selKey:null,rot:0,panel:false};
  S.placePreview=null;S.zoom=1;S.over=false;S.reported=false;S.tp=null;S.tpPrompted=false;S._attSeen=null;S._attInit=false;S._hitN=null;
  closePlacePanel();
  show('place');renderPlace();startPlaceTimer();
}
function curKey(){return S.place.selKey}
function tutUnfilledTargets(key){
  if(!(S.mode==='tutorial'&&Tut.phase==='place'&&Tut.targets))return [];
  var out=[];
  Tut.targets.forEach(function(t){
    if(t.key!==key)return;
    var filled=S.game.players.A.board.units.some(function(u){return u.key===t.key&&u.ax===t.ax&&u.ay===t.ay&&u.rot===t.rot});
    if(!filled)out.push(t);
  });
  return out;
}
function tutSnap(key,p){
  var ts=tutUnfilledTargets(key);
  for(var i=0;i<ts.length;i++){var cs=ts[i].cells;for(var j=0;j<cs.length;j++)if(cs[j].x===p[0]&&cs[j].y===p[1])return [ts[i].ax,ts[i].ay]}
  return null;
}
function drawPlace(){
  var cs=boardCS(false),cv=$('pc'),c=setCanvas(cv,cs);grid(c,cs);
  S.game.players.A.board.units.forEach(function(u){u.cells.forEach(function(cl){fill(c,cl.x,cl.y,cs,color(u.key),.9);if(cl.hit)fill(c,cl.x,cl.y,cs,'#6e1616',.7);if(cl.core){c.fillStyle='#ffd24a';c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(1.3,cs*.11),0,7);c.fill()}})});
  if(S.mode==='tutorial'&&Tut.phase==='place'&&Tut.targets){
    Tut.targets.forEach(function(t){
      var filled=S.game.players.A.board.units.some(function(u){return u.key===t.key&&u.ax===t.ax&&u.ay===t.ay&&u.rot===t.rot});
      if(filled)return;
      var sel=(S.place.selKey===t.key);
      var gu=BG.makeUnit('tt',t.key,t.rot,t.ax,t.ay);
      gu.cells.forEach(function(cl){if(!inBoard(cl.x,cl.y))return;fill(c,cl.x,cl.y,cs,color(t.key),sel?.34:.18);stroke(c,cl.x,cl.y,cs,sel?'#ffd24a':'#9fe0a0',sel?2:1)});
    });
  }
  var gp=S.placePreview||(!isMobile()?S.hover:null);
  if(gp&&S.place.selKey){
    if(S.mode==='tutorial'&&Tut.phase==='place'){gp=tutSnap(S.place.selKey,gp)}
    if(gp){var u=BG.makeUnit('g',S.place.selKey,S.place.rot,gp[0],gp[1]),ok=S.game.players.A.board.canPlace(u.cells);u.cells.forEach(function(cl){if(!inBoard(cl.x,cl.y))return;fill(c,cl.x,cl.y,cs,ok?color(u.key):'#c05050',.4);stroke(c,cl.x,cl.y,cs,ok?'#9fe0a0':'#ff8080',1)})}
  }
}
function previewOk(){
  if(!S.placePreview||!S.place.selKey)return false;
  var p=S.placePreview;
  if(S.mode==='tutorial'&&Tut.phase==='place'){var sn=tutSnap(S.place.selKey,p);if(!sn)return false;p=sn}
  var u=BG.makeUnit('g',S.place.selKey,S.place.rot,p[0],p[1]);
  return S.game.players.A.board.canPlace(u.cells);
}
function renderPlacePanel(){
  var p=$('placePanel');if(!p)return;
  var h='<div class="pp-h" style="display:flex;justify-content:space-between;align-items:center"><span>选择单位</span><button id="ppClose" class="pp-cancel pp-close">关闭</button></div>';
  var any=false;
  Object.keys(BG.PRICES).forEach(function(k){
    var n=S.place.remaining[k]||0;if(!n)return;any=true;
    var tgt='';
    if(S.mode==='tutorial'&&Tut.phase==='place'){var ts=tutUnfilledTargets(k);if(ts.length)tgt='<small>目标：'+ts.map(function(t){return '('+t.ax+','+t.ay+')'}).join(' / ')+'</small>'}
    h+='<button class="pp-item'+(S.place.selKey===k?' on':'')+'" data-pk="'+k+'"><span>'+BG.UNITS[k].name+' ×'+n+tgt+'</span><span>选择</span></button>';
  });
  if(!any)h+='<div class="pp-empty">全部单位已放置</div>';
  h+='<div class="pp-h">已放置（'+S.place.order.length+'）</div>';
  if(!S.place.order.length)h+='<div class="pp-empty">暂无；电脑可右键棋盘上的单位直接取消，手机用下方「取消放置」。</div>';
  S.place.order.forEach(function(id){
    var u=placeUnitAt(id);if(!u)return;
    h+='<div class="pp-item" style="cursor:default"><span>'+BG.UNITS[u.key].name+'<small>中心 ('+u.ax+','+u.ay+')</small></span><button class="pp-cancel" data-cancel="'+u.id+'">取消放置</button></div>';
  });
  p.innerHTML=h;
  p.querySelectorAll('[data-pk]').forEach(function(b){b.onclick=function(){selectPlane(b.dataset.pk)}});
  p.querySelectorAll('[data-cancel]').forEach(function(b){b.onclick=function(e){e.stopPropagation();cancelPlaced(b.dataset.cancel)}});
  if($('ppClose'))$('ppClose').onclick=function(){closePlacePanel()};
}
function openPlacePanel(){S.place.panel=true;$('placePanel').classList.add('open');renderPlacePanel()}
function closePlacePanel(){S.place.panel=false;var p=$('placePanel');if(p)p.classList.remove('open')}
function togglePlacePanel(){if(S.place.panel)closePlacePanel();else openPlacePanel()}
function selectPlane(k){
  if(!(S.place.remaining[k]>0)){toast('该单位已全部放置');return}
  S.place.selKey=k;S.place.rot=0;S.placePreview=null;
  closePlacePanel();renderPlace();
}
function cancelPlaced(id){
  var u=placeUnitAt(id);if(!u)return;
  S.game.players.A.board.remove(u);
  S.place.remaining[u.key]=(S.place.remaining[u.key]||0)+1;
  S.place.order=S.place.order.filter(function(x){return x!==id});
  S.placePreview=null;
  toast('已取消放置：'+BG.UNITS[u.key].name);
  renderPlace();
  try{Sfx.play('undo')}catch(e){}
}
function undoPlace(){
  if(!S.place.order.length){toast('没有可撤销的放置');return}
  cancelPlaced(S.place.order[S.place.order.length-1]);
}
function renderPlace(){
  var total=placeTotal()+placeCount(),left=placeTotal();
  var tutP=(S.mode==='tutorial'&&Tut.phase==='place');
  $('pLeft').textContent=(tutP?'布阵教学 · ':'')+'已放 '+placeCount()+' / '+total+'（剩余 '+left+'）'+(S.place.selKey?' · 已选 '+BG.UNITS[S.place.selKey].name+' '+S.place.rot+'°':' · 请选择单位');
  $('pPick').textContent=S.place.selKey?('已选：'+BG.UNITS[S.place.selKey].name):'选择单位';
  $('pUndo').disabled=!S.place.order.length;
  $('pRot').disabled=!S.place.selKey||tutP;
  $('pRand').disabled=left<=0||tutP;
  $('pOk').disabled=left>0;
  renderPlacePanel();
  if(typeof tutRenderPlaceTip==='function')tutRenderPlaceTip();
  // 提示条显示后会占用 .wrap 的高度；等布局更新完再画，避免按旧高度算出过大的棋盘。
  drawPlace();
  var pb=$('pbar');
  if(S.placePreview&&S.place.selKey){
    var ok=previewOk();
    var pp=S.placePreview;
    if(tutP){var sn=tutSnap(S.place.selKey,pp);if(sn)pp=sn}
    pb.classList.remove('hidden');
    pb.innerHTML='<span>('+pp[0]+','+pp[1]+') '+BG.UNITS[S.place.selKey].name+'</span>'+
      '<button id="pbRot">旋转</button><button id="pbCancel">取消</button><button id="pbOk" class="primary" '+(ok?'':'disabled')+'>确认放置</button>';
    $('pbRot').onclick=function(){S.place.rot=(S.place.rot+90)%360;renderPlace()};
    $('pbCancel').onclick=function(){S.placePreview=null;renderPlace()};
    $('pbOk').onclick=function(){if(previewOk())placeAt(pp[0],pp[1])};
  }else{pb.classList.add('hidden');pb.innerHTML=''}
}
function placeAt(x,y){
  var k=S.place.selKey;
  if(!k){toast('请先选择单位');return false}
  if(S.mode==='tutorial'&&Tut.phase==='place'){
    var sn=tutSnap(k,[x,y]);
    if(!sn){toast('请放在高亮的目标位置');return false}
    x=sn[0];y=sn[1];
  }
  var r=S.game.place('A',k,S.place.rot,x,y);
  if(!r.ok){toast(r.error);return false}
  S.place.remaining[k]=(S.place.remaining[k]||0)-1;
  if(S.place.remaining[k]<=0){delete S.place.remaining[k];S.place.selKey=null}
  S.place.order.push(r.unit.id);
  S.place.rot=0;S.placePreview=null;
  renderPlace();
  try{Sfx.play('place')}catch(e){}
  return true;
}
function randomPlace(){
  if(S.mode==='tutorial'&&Tut.phase==='place'){toast('教学布阵请按高亮位置放置');return}
  var g=S.game,fail=false;
  Object.keys(S.place.remaining).forEach(function(k){
    var n=S.place.remaining[k]||0;
    for(var i=0;i<n;i++){
      var ok=false;
      for(var t=0;t<800&&!ok;t++){
        var rot=[0,90,180,270][Math.floor(Math.random()*4)];
        var r=g.place('A',k,rot,Math.floor(Math.random()*COLS),Math.floor(Math.random()*ROWS));
        if(r.ok){ok=true;S.place.order.push(r.unit.id);S.place.remaining[k]--}
      }
      if(!ok){fail=true;break}
    }
    if(!S.place.remaining[k])delete S.place.remaining[k];
  });
  if(fail)toast('部分单位放不下，请手动放置或点「重来」');
  S.place.selKey=null;S.placePreview=null;closePlacePanel();renderPlace();
  try{Sfx.play('shuffle')}catch(e){}
}
function confirmPlace(){
  stopPlaceTimer();
  if(placeTotal()){toast('还有单位没放');return}
  if(S.mode==='tutorial'){if(typeof tutPlacementConfirm==='function')tutPlacementConfirm();return}
  if(S.mode==='ai'){S.game.autoPlace('B',S.aiCounts);S.game.start();S.view=S.game.viewFor('A');show('game');sync();maybeAI();return}
  if(S.mode==='host'){S.hostPlaced=true;if(S.guestLayout)startHostGame();else waitBox('房间 '+Net.room,'等待对手…');return}
  if(S.mode==='guest'){Net.send({type:'layout',units:S.game.players.A.board.layout()});waitBox('已发送','等待开始…')}
}
function startHostGame(){
  if(!S.hostPlaced||!S.guestLayout)return;
  var g=S.game,b=new BG.Board(g.cols,g.rows);
  for(var i=0;i<S.guestLayout.length;i++){var u=S.guestLayout[i],unit=BG.makeUnit('B-'+(++g.uid),u.key,u.rot,u.ax,u.ay);if(!b.canPlace(unit.cells)){toast('阵型非法');return}b.add(unit)}
  g.players.B.board=b;g.start();g.idleLimit=5;hideOverlay();S.view=g.viewFor('A');show('game');sync();
}
