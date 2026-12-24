'use strict';
/* ===== src/app/06-placement.js · 布阵：选机、放置/撤销/旋转、手机选机面板 ===== */
/* placement：任选单位、撤销、右键取消、手机选机面板 */
function placeTotal(){var n=0;Object.keys(S.place.remaining).forEach(function(k){n+=S.place.remaining[k]||0});return n}
function placeCount(){return S.place.order.length}
function placeUnitAt(id){var us=S.game.players.A.board.units;for(var i=0;i<us.length;i++)if(us[i].id===id)return us[i];return null}
function placedUnitAt(x,y){var us=S.game.players.A.board.units;for(var i=0;i<us.length;i++){var u=us[i];if(u.cells.some(function(c){return c.x===x&&c.y===y}))return u}return null}
var TERRAIN_STATIC_KEYS=['city','mountain','ocean','forest'];
var WEATHER_OPTION_KEYS=['thunder','wind','coldwave'];
var TERRAIN_OPTION_KEYS=TERRAIN_STATIC_KEYS.concat(WEATHER_OPTION_KEYS);
var TERRAIN_OPTION_LABELS={city:'城市',mountain:'山地',ocean:'海洋',forest:'森林',thunder:'雷暴区',wind:'强风带',coldwave:'寒潮'};
function terrainRandomSeedString(){return String(Math.floor(100000000+Math.random()*900000000));}
function terrainRandomDistinctPair(){var a=terrainRandomSeedString(),b=terrainRandomSeedString();while(b===a)b=terrainRandomSeedString();return [a,b];}
function terrainOptionBoxes(prefix,checked,opts,disabled){
  var h='';
  function head(title,note){return '<div class="terrain-opt-head" style="grid-column:1/-1;font-size:11px;font-weight:700;letter-spacing:1px;color:var(--gold);margin-top:2px">'+title+' <span style="font-weight:400;color:var(--muted);letter-spacing:0">'+note+'</span></div>'}
  function boxes(keys,group){
    var s='';
    keys.forEach(function(k){
      var on=opts?!!opts[k]:!!checked;
      s+='<label style="display:flex;align-items:center;gap:5px;font-size:13px"><input type="checkbox" id="'+prefix+k+'" data-option-group="'+group+'"'+(on?' checked':'')+(disabled?' disabled':'')+'>'+TERRAIN_OPTION_LABELS[k]+'</label>';
    });
    return s;
  }
  h+=head('地形','城市 / 山地 / 海洋 / 森林 · 按种子整局生成');
  h+=boxes(TERRAIN_STATIC_KEYS,'terrain');
  h+=head('天气','雷暴区 / 强风带 / 寒潮 · 每方每回合最多出现两种');
  h+=boxes(WEATHER_OPTION_KEYS,'weather');
  return h;
}
function terrainOptionsSummary(o){
  function names(keys){var a=[];keys.forEach(function(k){if(o&&o[k])a.push(TERRAIN_OPTION_LABELS[k])});return a.join('、');}
  var t=names(TERRAIN_STATIC_KEYS),w=names(WEATHER_OPTION_KEYS),out=[];
  if(t)out.push('地形：'+t);if(w)out.push('天气：'+w);
  return out.length?out.join('；'):'无（全部关闭）';
}
function terrainSyncHostOptionsUI(){
  var note=$('tsHostOptNote');if(!note||!S.hostTerrainOptions)return;
  TERRAIN_OPTION_KEYS.forEach(function(k){var e=$('tsMyOpt'+k);if(e)e.checked=!!S.hostTerrainOptions[k]});
  note.textContent='已同步房主的地形与天气选项（只读）：'+terrainOptionsSummary(S.hostTerrainOptions);
}
function terrainSeedField(prefix,title,val,note){
  return '<div style="flex:1;min-width:205px;border:1px solid #2c3548;border-radius:8px;padding:10px;text-align:left">'+
    '<div style="color:var(--gold);font-weight:700;margin-bottom:5px">'+title+'</div>'+
    '<input id="'+prefix+'Seed" type="text" maxlength="96" autocomplete="off" value="'+escS(val)+'" style="width:100%;box-sizing:border-box">'+
    '<div style="font-size:11px;color:var(--muted);margin-top:3px">'+note+'</div></div>';
}
function openTerrainSetup(){
  if(S.mode==='tutorial'){startPlacement();return;}
  stopRosterTimer();hideOverlay();
  var isHost=S.mode==='host',isGuest=S.mode==='guest',isAI=S.mode==='ai',isCustomAI=isAI&&!!S.custom,pvp=isHost||isGuest;
  var pair=terrainRandomDistinctPair(),aiSeed=terrainRandomSeedString(),html='<h2>地图种子、地形与天气</h2>';
  if(isHost){
    html+='<p style="text-align:left;line-height:1.6">房间对战：每位玩家只输入自己的地图种子；<b>地形与天气选项跟随房主</b>。你的种子和这里选择的地形与天气开关会同步给客机。输入 <b>none</b> = 你的地图不生成任何地形与天气。</p>';
    html+='<div style="display:flex;flex-wrap:wrap;gap:10px">'+terrainSeedField('tsMy','你的地图种子',pair[0],'默认随机；也可以输入任意文字；输入 none 关闭本地图全部地形与天气')+'</div>';
    html+='<div style="border:1px solid #2c3548;border-radius:8px;padding:10px;margin-top:10px;text-align:left"><div style="color:var(--gold);font-weight:700;margin-bottom:5px">本局地形与天气选项（跟随房主，双方生效）</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsMyOpt',true)+'</div></div>';
  }else if(isGuest){
    html+='<p style="text-align:left;line-height:1.6">房间对战：你只输入自己的地图种子；<b>地形与天气选项跟随房主</b>，下方开关会从房主同步且只读，双方地图使用同一组开关。输入 <b>none</b> = 你的地图不生成任何地形与天气。</p>';
    html+='<div style="display:flex;flex-wrap:wrap;gap:10px">'+terrainSeedField('tsMy','你的地图种子',pair[0],'默认随机；也可以输入任意文字；输入 none 关闭本地图全部地形与天气')+'</div>';
    html+='<div style="border:1px solid #2c3548;border-radius:8px;padding:10px;margin-top:10px;text-align:left"><div style="color:var(--gold);font-weight:700;margin-bottom:5px">地形与天气选项（跟随房主 · 只读）</div><div id="tsHostOptNote" style="font-size:11px;color:var(--muted);margin-bottom:5px">'+(S.hostTerrainOptions?('已同步房主的地形与天气选项（只读）：'+terrainOptionsSummary(S.hostTerrainOptions)):'等待房主选择地形与天气选项…（暂时显示默认全开）')+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsMyOpt',true,S.hostTerrainOptions||BG.terrainDefaultOptions(),true)+'</div></div>';
  }else if(isCustomAI){
    html+='<p style="text-align:left;line-height:1.6"><b>自定义 PvE</b>：你可以分别设置我方与对手（AI）的种子和地形与天气选项；两方地图各按自己的种子和开关生成地形。输入 <b>none</b> = 该方不生成任何地形与天气。</p>';
    html+='<div style="display:flex;flex-wrap:wrap;gap:10px">'+terrainSeedField('tsA','我方地图种子',pair[0],'默认随机；也可以输入任意文字；none = 无地形与天气')+terrainSeedField('tsB','对手（AI）地图种子',pair[1],'默认随机；也可以输入任意文字；none = 无地形与天气')+'</div>';
    html+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;text-align:left">';
    html+='<div style="border:1px solid #2c3548;border-radius:8px;padding:10px"><div style="color:var(--gold);font-weight:700;margin-bottom:5px">我方地图地形与天气选项</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsOpt',true)+'</div></div>';
    html+='<div style="border:1px solid #2c3548;border-radius:8px;padding:10px"><div style="color:var(--gold);font-weight:700;margin-bottom:5px">对手（AI）地图地形与天气选项</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsAIOpt',true)+'</div></div>';
    html+='</div>';
  }else if(isAI){
    html+='<p style="text-align:left;line-height:1.6">人机对战：只输入你的种子；<b>敌方 AI 的种子由系统随机生成，无法设置</b>。地形与天气选项跟随你，双方地图使用同一组开关。输入 <b>none</b> = 你的地图不生成任何地形与天气。</p>';
    html+='<div style="display:flex;flex-wrap:wrap;gap:10px">'+terrainSeedField('tsA','我方地图种子',pair[0],'默认随机；也可以输入任意文字；none = 无地形与天气')+'</div>';
    html+='<div id="tsAISeedNote" style="font-size:12px;color:var(--muted);margin-top:6px">敌方（AI）种子：系统随机 '+aiSeed+'（不可设置）</div>';
    html+='<div style="border:1px solid #2c3548;border-radius:8px;padding:10px;margin-top:10px;text-align:left"><div style="color:var(--gold);font-weight:700;margin-bottom:5px">地形与天气生成选项（跟随你，双方生效）</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsOpt',true)+'</div></div>';
  }else{return;}
  html+='<div class="row" style="justify-content:center;gap:8px"><button id="tsCancel">返回</button><button id="tsRandom">随机种子</button><button id="tsConfirm" class="primary">生成地图</button></div>';
  $('obox').innerHTML=html;
  var box=$('overlay').querySelector('.box');if(box)box.classList.add('terrain-box');
  $('overlay').classList.remove('hidden');
  $('tsCancel').onclick=function(){hideOverlay();if(pvp)startRosterTimer();};
  $('tsRandom').onclick=function(){
    if(isGuest){$('tsMySeed').value=terrainRandomSeedString();return;}
    if(isHost){var hp=terrainRandomDistinctPair();$('tsMySeed').value=hp[0];return;}
    if(isCustomAI){var cp2=terrainRandomDistinctPair();$('tsASeed').value=cp2[0];$('tsBSeed').value=cp2[1];return;}
    if(isAI){aiSeed=terrainRandomSeedString();$('tsASeed').value=terrainRandomSeedString();var n=$('tsAISeedNote');if(n)n.textContent='敌方（AI）种子：系统随机 '+aiSeed+'（不可设置）';}
  };
  $('tsConfirm').onclick=function(){
    var a=pvp?$('tsMySeed').value.trim():$('tsASeed').value.trim();
    if(!a){toast('请输入种子；不生成地形与天气请输入 none');return;}
    if(isGuest){
      if(!S.hostTerrainOptions){toast('等待房主选择地形与天气选项…');return;}
      var hostOpts=BG.terrainNormalizeOptions(S.hostTerrainOptions);
      S.terrainSetup={A:null,B:{seed:a,options:hostOpts}};
    }else if(isHost){
      var oa={};TERRAIN_OPTION_KEYS.forEach(function(k){oa[k]=$('tsMyOpt'+k).checked});
      S.hostTerrainOptions=oa;S.terrainSetup={A:{seed:a,options:oa},B:null};
      try{Net.send({type:'terrainOptions',options:oa})}catch(e){}
    }else if(isCustomAI){
      var b=$('tsBSeed').value.trim();if(!b){toast('请输入种子；不生成地形与天气请输入 none');return;}
      var oa={},ob={};TERRAIN_OPTION_KEYS.forEach(function(k){oa[k]=$('tsOpt'+k).checked;ob[k]=$('tsAIOpt'+k).checked});
      S.terrainSetup={A:{seed:a,options:oa},B:{seed:b,options:ob}};
    }else if(isAI){
      var oi={};TERRAIN_OPTION_KEYS.forEach(function(k){oi[k]=$('tsOpt'+k).checked});
      S.terrainSetup={A:{seed:a,options:oi},B:{seed:aiSeed,options:oi}};
    }else return;
    hideOverlay();startPlacement();
  };
}
function terrainOptionsIntersect(a,b){
  var out={};TERRAIN_OPTION_KEYS.forEach(function(k){out[k]=!!(a&&a[k]&&b&&b[k])});return out;
}
function openRandomMatchOptions(){
  hideOverlay();
  var cur=BG.terrainNormalizeOptions(S.randomMatchMyOptions||null);
  var html='<h2>随机匹配 · 地形与天气选项</h2><p style="text-align:left;line-height:1.6">请选择你希望出现的地形与天气。匹配成功后，<b>只生效双方都勾选的共同选项（交集）</b>；双方种子由系统随机生成，不能手动设置。地图仍由匹配系统匹配同一张地图。</p>'+
    '<div style="border:1px solid #2c3548;border-radius:8px;padding:10px;text-align:left"><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">'+terrainOptionBoxes('tsRM',true,cur)+'</div></div>'+
    '<div class="row" style="justify-content:center;gap:8px"><button id="tsRMBack">返回</button><button id="tsRMGo" class="primary">进入匹配</button></div>';
  $('obox').innerHTML=html;
  var box=$('overlay').querySelector('.box');if(box)box.classList.add('terrain-box');
  $('overlay').classList.remove('hidden');
  $('tsRMBack').onclick=function(){hideOverlay();renderSetup('randomMap');};
  $('tsRMGo').onclick=function(){
    var o={};TERRAIN_OPTION_KEYS.forEach(function(k){o[k]=$('tsRM'+k).checked});
    S.randomMatchMyOptions=o;hideOverlay();beginMatch();
  };
}
function beginRandomMatchPlacement(){
  if(!S.randomMatchFinalOptions){toast('正在等待双方地形与天气选项…');return;}
  var opts=BG.terrainNormalizeOptions(S.randomMatchFinalOptions),ss=terrainRandomDistinctPair();
  S.terrainSetup={A:{seed:ss[0],options:opts},B:{seed:ss[1],options:opts}};
  S.randomMatchActive=false;
  toast('随机匹配：种子已随机生成；生效地形与天气：'+terrainOptionsSummary(opts));
  startPlacement();
}
function newPlacementGame(){
  var st=S.terrainSetup||null,off=BG.terrainDefaultOptions();
  if(S.mode==='tutorial'||!st)return new BG.Game(COLS,ROWS,'none','none',off,off);
  if(S.mode==='ai')return new BG.Game(COLS,ROWS,st.A.seed,st.B.seed,st.A.options,st.B.options);
  var local=(S.mode==='guest')?st.B:st.A;
  if(!local)return new BG.Game(COLS,ROWS,'none','none',off,off);
  return new BG.Game(COLS,ROWS,local.seed,local.seed,local.options,local.options);
}
function startPlacement(){
  dims(S.size.c,S.size.r);
  if(S.mode==='ai')S.aiLevel=S.custom?(S.customLevel||S.level):S.level;
  S.game=newPlacementGame();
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
  var cs=boardCS(false),cv=$('pc'),c=setCanvas(cv,cs);grid(c,cs);if(S.game)drawTerrain(c,cs,BG.terrainView(S.game,'A'));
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
    if(gp){var u=BG.makeUnit('g',S.place.selKey,S.place.rot,gp[0],gp[1]),ok=S.game.players.A.board.canPlace(u.cells,u.key);u.cells.forEach(function(cl){if(!inBoard(cl.x,cl.y))return;fill(c,cl.x,cl.y,cs,ok?color(u.key):'#c05050',.4);stroke(c,cl.x,cl.y,cs,ok?'#9fe0a0':'#ff8080',1)})}
  }
}
function previewOk(){
  if(!S.placePreview||!S.place.selKey)return false;
  var p=S.placePreview;
  if(S.mode==='tutorial'&&Tut.phase==='place'){var sn=tutSnap(S.place.selKey,p);if(!sn)return false;p=sn}
  var u=BG.makeUnit('g',S.place.selKey,S.place.rot,p[0],p[1]);
  return S.game.players.A.board.canPlace(u.cells,u.key);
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
  if(tutP&&tutPackActive()){
    var psel=tutTr('place.choose','请选择单位');
    if(S.place.selKey)psel=tutTrf('place.pickSelected','已选：{unit}',{unit:TT(BG.UNITS[S.place.selKey].name)});
    $('pLeft').textContent=tutTrf('place.progress','布阵教学 · 已放 {placed} / {total}（剩余 {left}） · {selection}',{placed:placeCount(),total:total,left:left,selection:psel});
  }else{
    $('pLeft').textContent=(tutP?'布阵教学 · ':'')+'已放 '+placeCount()+' / '+total+'（剩余 '+left+'）'+(S.place.selKey?' · 已选 '+BG.UNITS[S.place.selKey].name+' '+S.place.rot+'°':' · 请选择单位');
  }
  if(!tutP&&S.game&&BG.terrainView){var ptv=BG.terrainView(S.game,'A');if(ptv){$('pLeft').textContent+=' · 我方种子 '+(ptv.seedText||'none');if(!ptv.empty){var hints=[];if(ptv.cities.length)hints.push('城市不可部署');if(ptv.mountains.length)hints.push('山地仅部署一格单位');if(ptv.ocean.length)hints.push('海洋不可部署维修车/诱饵');if(hints.length)$('pLeft').textContent+=' · '+hints.join('；');}}}
  $('pPick').textContent=S.place.selKey?(tutPackActive()?tutTrf('place.pickSelected','已选：{unit}',{unit:TT(BG.UNITS[S.place.selKey].name)}):('已选：'+BG.UNITS[S.place.selKey].name)):tutTr('place.choose','选择单位');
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
    if(!sn){toast(tutTr('toast.placeTargetHighlighted','请放在高亮的目标位置'));return false}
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
  if(S.mode==='tutorial'&&Tut.phase==='place'){toast(tutTr('toast.placeOnlyHighlighted','教学布阵请按高亮位置放置'));return}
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
  if(S.mode==='guest'){var gst=S.terrainSetup&&S.terrainSetup.B;Net.send({type:'layout',units:S.game.players.A.board.layout(),terrainSeed:gst?gst.seed:'none',terrainOptions:gst?gst.options:null});waitBox('已发送','等待开始…')}
}
function startHostGame(){
  if(!S.hostPlaced||!S.guestLayout)return;
  var g=S.game;
  if(!S.guestTerrain){toast('对手没有发送地形种子，无法开始');return}
  var hostOpts=(S.terrainSetup&&S.terrainSetup.A&&S.terrainSetup.A.options)||S.guestTerrain.options;
  g.setTerrainSide('B',S.guestTerrain.seed,hostOpts);
  var b=new BG.Board(g.cols,g.rows,g.terrainSides.B);
  for(var i=0;i<S.guestLayout.length;i++){var u=S.guestLayout[i],unit=BG.makeUnit('B-'+(++g.uid),u.key,u.rot,u.ax,u.ay);if(!b.canPlace(unit.cells,unit.key)){toast('阵型非法');return}b.add(unit)}
  g.players.B.board=b;g.start();g.idleLimit=5;hideOverlay();S.view=g.viewFor('A');show('game');sync();
}
