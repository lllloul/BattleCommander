'use strict';
/* ===== src/app/04-roster.js · 编队界面、预算统计、一键重置/合法校验 ===== */
/* roster */
var MAP_LINEUP_KEY_RE=/^(?:[0-9]{1,2}x[0-9]{1,3}|c[0-9]{1,2}x[0-9]{1,3}b[0-9]{1,4})$/;
var MAP_AI_LINEUP_KEY='mapAiLineups';
var _mapLineupSaveTimer=null;
function sanitizeLineupCounts(raw){
  var out={};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  Object.keys(BG.PRICES).forEach(function(k){
    var n=raw[k];
    if(typeof n==='number'&&isFinite(n)&&Math.floor(n)===n&&n>0&&n<1000)out[k]=n;
  });
  return Object.keys(out).length?out:null;
}
function sanitizeMapLineups(raw){
  var out={};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
  Object.keys(raw).slice(0,32).forEach(function(k){
    if(!mapLineupKeyValid(k))return;
    var c=sanitizeLineupCounts(raw[k]);if(c)out[k]=c;
  });
  return out;
}
function mapLineupKeyValid(k){
  if(!MAP_LINEUP_KEY_RE.test(k))return false;
  if(k==='26x36'||k==='39x54'||k==='52x72')return true;
  var m=/^c([0-9]+)x([0-9]+)b([0-9]+)$/.exec(k);if(!m)return false;
  var w=+m[1],h=+m[2],b=+m[3];
  return w>=12&&w<=80&&h>=16&&h<=120&&b>=70&&b<=3000;
}
function mapLineupKeyForCurrentMap(){
  return S.custom?('c'+S.size.c+'x'+S.size.r+'b'+S.customBudget):(S.size.c+'x'+S.size.r);
}
function lineupCapForCurrentMap(){return S.custom?S.customBudget:null}
function mapDefaultCountsForCurrentMap(){return S.custom?customDefaultCounts(S.customBudget,S.size.c,S.size.r):BG.defaultRosterCounts(S.size.c,S.size.r)}
function loadSavedMapLineupForCurrentMap(mode){
  var key=mapLineupKeyForCurrentMap(),capO=lineupCapForCurrentMap();
  var maps=sanitizeMapLineups(S.prefs&&S.prefs.mapLineups),saved=maps[key];
  if(saved&&BG.rosterLegal(saved,S.size.c,S.size.r,capO).ok)S.counts=saved;
  else S.counts=mapDefaultCountsForCurrentMap();
  if(mode==='ai'){
    var aiMaps=sanitizeMapLineups(S.prefs&&S.prefs.mapAiLineups),aiSaved=aiMaps[key];
    if(aiSaved&&BG.rosterLegal(aiSaved,S.size.c,S.size.r,capO).ok)S.aiCounts=aiSaved;
    else S.aiCounts=mapDefaultCountsForCurrentMap();
  }
}
function scheduleMapLineupSave(){
  if(_mapLineupSaveTimer)clearTimeout(_mapLineupSaveTimer);
  _mapLineupSaveTimer=setTimeout(function(){
    _mapLineupSaveTimer=null;
    if(typeof Store!=='undefined'&&Store.setPrefs&&S.prefs)Store.setPrefs({mapLineups:S.prefs.mapLineups||{},mapAiLineups:S.prefs.mapAiLineups||{}}).catch(function(){});
  },300);
}
function flushMapLineupSave(){
  if(!_mapLineupSaveTimer)return;
  clearTimeout(_mapLineupSaveTimer);_mapLineupSaveTimer=null;
  if(typeof Store!=='undefined'&&Store.setPrefs&&S.prefs)Store.setPrefs({mapLineups:S.prefs.mapLineups||{},mapAiLineups:S.prefs.mapAiLineups||{}}).catch(function(){});
}
function saveCurrentMapLineup(target){
  if(S.mode==='tutorial'||!S.prefs)return false;
  target=target||'player';
  var counts=target==='ai'?S.aiCounts:S.counts;
  if(!counts||!BG.rosterLegal(counts,S.size.c,S.size.r,lineupCapForCurrentMap()).ok)return false;
  var field=target==='ai'?MAP_AI_LINEUP_KEY:'mapLineups';
  var bucket=sanitizeMapLineups(S.prefs[field]);
  bucket[mapLineupKeyForCurrentMap()]=sanitizeLineupCounts(counts);
  S.prefs[field]=bucket;
  scheduleMapLineupSave();
  return true;
}
function renderRoster(){
  var isAI=S.mode==='ai';
  var isTut=(S.mode==='tutorial'&&Tut.active&&Tut.phase==='roster');
  var target=(isAI&&S.rTarget==='ai')?'ai':'player';
  var counts=target==='ai'?S.aiCounts:S.counts;
  var capO=S.custom?S.customBudget:null;
  var cap=(capO!=null)?capO:BG.budgetCap(S.size.c,S.size.r);
  function legal(c){return BG.rosterLegal(c,S.size.c,S.size.r,capO)}
  var CAPLIMITS=BG.ROSTER_LIMITS||{};
  var list=$('rList');list.innerHTML='';
  Object.keys(BG.PRICES).forEach(function(k){
    var u=BG.UNITS[k],c=counts[k]||0;
    var lim=(!S.custom&&CAPLIMITS[k])?CAPLIMITS[k]:0;
    var row=document.createElement('div');row.className='rrow';
    row.innerHTML='<div class="nm"><i class="dot" style="background:'+u.color+'"></i>'+u.name+'<span class="wt">$'+u.price+(lim?' · 上限 '+lim:'')+'</span></div><button data-k="'+k+'" data-d="-1">−</button><div class="cnt">'+c+'</div><button data-k="'+k+'" data-d="1"'+(lim&&c>=lim?' disabled':'')+'>+</button>';
    list.appendChild(row);
  });
  list.querySelectorAll('button').forEach(function(b){b.onclick=function(){
    var k=b.dataset.k,d=+b.dataset.d,c=counts[k]||0,nc=c+d;
    if(nc<0)return;
    if(d>0&&!S.custom&&CAPLIMITS[k]&&nc>CAPLIMITS[k]){toast(BG.UNITS[k].name+'每场最多带 '+CAPLIMITS[k]+' 个（自定义 PvE 不限制）');return}
    if(isTut){
      var okMove=(k==='strat'&&d===-1)||(k==='recon'&&d===1);
      if(!okMove){toast(tutTr('toast.rosterReduce','教学编队：请减少战略轰炸机、增加侦察机'));return}
      if(k==='strat'&&nc<1){toast(tutTr('toast.rosterKeepStrat','教学编队至少保留 1 架战略轰炸机'));return}
      if(k==='recon'&&nc>2){toast(tutTr('toast.rosterOnlyTwoRecon','教学编队只需 2 架侦察机'));return}
    }
    counts[k]=nc;saveCurrentMapLineup(target);renderRoster();
  }});
  var st=BG.rosterStats(S.counts),lg=legal(S.counts);
  var statHtml;
  if(isMobile()){
    var shortErr=lg.ok?'':(st.total>cap?'超预算':lg.errors[0]);
    statHtml=(isTut?'编队教学 · ':(S.custom?'自定义 PvE · ':''))+(target==='player'?'▸ ':'')+sizeText()+' · 我方 <b>'+st.n+'</b> 架 · 总价 <b>$'+st.total+'/$'+cap+'</b>'+(lg.ok?' · <span style="color:#6fd67f">合法</span>':' · <span class="bad">'+shortErr+'</span>');
  }else{
    statHtml=(isTut?'编队教学 · ':(S.custom?'自定义 PvE · ':''))+(target==='player'?'▸ ':'')+sizeText()+' · 我方 <b>'+st.n+'</b> 架 · 总价 <b>$'+st.total+'</b> / 预算 <b>$'+cap+'</b>'+(lg.ok?' · <span style="color:#6fd67f">合法</span>':' · <span class="bad">'+lg.errors[0]+'</span>');
  }
  if(isTut&&tutPackActive())statHtml=tutTrf('roster.stat.desktop','编队教学 · {size} · 我方 {n} 架 · 总价 ${total} / 预算 ${cap} · {status}',{size:sizeText(),n:st.n,total:st.total,cap:cap,status:lg.ok?'<span style="color:#6fd67f">'+tutTr('ui.legal','合法')+'</span>':'<span class="bad">'+TT(lg.errors[0]||'')+'</span>'});
  $('rStat').innerHTML=statHtml;
  var okAI=true;
  if(isAI){
    var ast=BG.rosterStats(S.aiCounts),alg=legal(S.aiCounts);
    var diff=Math.abs(ast.total-st.total),diffOk=S.custom||diff<=BG.ROSTER.aiGap+1e-9;
    okAI=alg.ok&&diffOk;
    var aerr=!alg.ok?alg.errors[0]:(!diffOk?'总价差 $'+diff+'（需 ≤ $'+BG.ROSTER.aiGap+'）':'');
    $('rStatAI').innerHTML=(target==='ai'?'▸ ':'')+'AI <b>'+ast.n+'</b> 架 · 总价 <b>$'+ast.total+'</b> / 预算 <b>$'+cap+'</b>'+(S.custom?' · 差值无限制':' · 差值 <b>$'+diff+'</b>')+(aerr?' · <span class="bad">'+aerr+'</span>':' · <span style="color:#6fd67f">合法</span>');
    $('rStatAI').classList.remove('hidden');
    var lv=AI_POINTS[S.level]||AI_POINTS.normal;
    if(S.custom){
      $('rOpts').innerHTML='自定义 PvE：难度 <b style="color:var(--gold)">'+lv.name+'</b> · 地图 <b>'+sizeText()+'</b> · 总价上限 <b>$'+S.customBudget+'</b><br>双方编队合法即可，无 AI 总价差限制；<b>维修车/防空气球数量上限不适用</b>；AI 等待沿用账户设置；<b>不计 AI 积分、不计 AI 场数、不上榜</b>。';
    }else if(isMobile()){
      $('rOpts').innerHTML='当前 AI 难度：<b style="color:var(--gold)">'+lv.name+'</b> · 胜 <b style="color:#6fd67f">+'+lv.win+'</b> / 负 <b style="color:#ff8a8a">-'+lv.lose+'</b><br><label><input type="checkbox" id="aiScored"'+(S.aiScored?' checked':'')+'> 计入积分与 AI 场数（取消 = 练习模式）</label><br>维修车≤2、防空气球≤4（自定义 PvE 不限），其余数量不限；总价不超预算，AI 总价差 ≤ $30；地狱 AI 透视。';
    }else{
      $('rOpts').innerHTML='当前 AI 难度：<b style="color:var(--gold)">'+lv.name+'</b> · 胜利 <b style="color:#6fd67f">+'+lv.win+'</b> 积分 / 失败 <b style="color:#ff8a8a">-'+lv.lose+'</b> 积分<br><label><input type="checkbox" id="aiScored"'+(S.aiScored?' checked':'')+'> 计入积分与 AI 场数（取消 = 练习模式：不计积分、不计 AI 场数）</label><br>维修车最多 2 辆、防空气球最多 4 个（自定义 PvE 不限制），其余数量不限；总价不得超预算；AI 总价需与玩家相差 ≤ $30；地狱 AI 不需要侦察就能看到你的位置。';
    }
    $('rOpts').classList.remove('hidden');
    $('rTabs').classList.remove('hidden');
    $('rTabP').classList.toggle('on',target==='player');$('rTabA').classList.toggle('on',target==='ai');
    if($('aiScored'))$('aiScored').onchange=function(){S.aiScored=this.checked;renderRoster()};
  }else{
    $('rStatAI').classList.add('hidden');$('rOpts').classList.add('hidden');$('rTabs').classList.add('hidden');
  }
  if(isTut){
    var targetOk=Object.keys(TUT_ROSTER_TARGET).every(function(k){return (S.counts[k]||0)===TUT_ROSTER_TARGET[k]});
    $('rGo').disabled=!(targetOk&&lg.ok);
    $('rGo').textContent=TT('布阵');
    $('rFix').classList.add('hidden');
    var tip=$('tutRosterTip');if(tip){
      tip.classList.remove('hidden');
      $('tutRStep').textContent=tutTr('ui.rosterTitle','编队教学');
      var tt='';
      if(targetOk&&lg.ok)tt=tutTrf('roster.tip.ok','编队合法！总价 ${total} / 预算 ${cap}。点「布阵」进入放置单位环节。',{total:st.total,cap:cap});
      else if(st.total>cap)tt=tutTrf('roster.tip.over','当前总价 ${total} 超过 26×36 预算 ${cap}。点战略轰炸机的「−」减到 1 架（每减 1 架 −$60），再把侦察机加到 2 架（+$20），最终 8 架总价 ${targetTotal} 即可合法，然后点「布阵」。',{total:st.total,cap:cap,targetTotal:BG.rosterStats(TUT_ROSTER_TARGET).total});
      else if((S.counts.strat||0)>1)tt=tutTr('roster.tip.reduceStrat','总价已低于预算，但教学阵容只需 1 架战略轰炸机；继续点战略轰炸机的「−」减到 1 架。');
      else tt=tutTrf('roster.tip.addRecon','再把侦察机加到 2 架（+$20），总价 ${targetTotal} 合法后点「布阵」。',{targetTotal:BG.rosterStats(TUT_ROSTER_TARGET).total});
      $('tutRText').textContent=tt;
    }
    document.querySelectorAll('#rList .tut-hl').forEach(function(e){e.classList.remove('tut-hl')});
    var hlb=null;
    if((S.counts.strat||0)>1)hlb=list.querySelector('button[data-k="strat"][data-d="-1"]');
    else if((S.counts.recon||0)<2)hlb=list.querySelector('button[data-k="recon"][data-d="1"]');
    if(hlb&&!targetOk)hlb.classList.add('tut-hl');
    if(targetOk)$('rGo').classList.add('tut-hl');else $('rGo').classList.remove('tut-hl');
  }else{
    if($('tutRosterTip'))$('tutRosterTip').classList.add('hidden');
    if($('rFix'))$('rFix').classList.remove('hidden');
    $('rGo').disabled=!(lg.ok&&(!isAI||okAI));
    $('rGo').textContent=isAI?(S.custom?TT('布阵（自定义 PvE）'):(S.aiScored?TT('布阵（积分对局）'):TT('布阵（练习模式）'))):TT('布阵');
    $('rGo').classList.remove('tut-hl');
    document.querySelectorAll('#rList .tut-hl').forEach(function(e){e.classList.remove('tut-hl')});
  }
}
function startRoster(mode){
  S.hostTerrainOptions=null;
  S.mode=mode;S.rTarget='player';
  loadSavedMapLineupForCurrentMap(mode);
  if(mode==='ai'){
    if(S.custom){S.aiScored=false;S.aiLevel=S.customLevel||S.level;}
    else {S.aiScored=true;S.aiLevel=S.level;}
  }
  show('roster');renderRoster();startRosterTimer();
}
