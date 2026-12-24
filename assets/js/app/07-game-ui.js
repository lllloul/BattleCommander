'use strict';
/* ===== src/app/07-game-ui.js · 对局 HUD、回合/单位列表、结算、复盘入口 ===== */
/* game */
function awacsViewRadius(u){return u.cells.some(function(c){return c.hit&&Math.abs(c.x-u.ax)<=1&&Math.abs(c.y-u.ay)<=1})?2:3}
function zoneRect(c,cs,ax,ay,r,col){var x0=Math.max(0,ax-r),y0=Math.max(0,ay-r),x1=Math.min(COLS-1,ax+r),y1=Math.min(ROWS-1,ay+r);c.save();c.strokeStyle=col;c.lineWidth=Math.max(1.4,cs*.12);c.setLineDash([cs*.45,cs*.3]);c.strokeRect(x0*cs+1.5,y0*cs+1.5,(x1-x0+1)*cs-3,(y1-y0+1)*cs-3);c.restore()}
function terrainUiSide(v,side){return v&&v.terrain&&v.terrain[side]?v.terrain[side]:null}
function terrainUiOther(side){return side==='A'?'B':'A'}
function terrainUiWeather(v,side){var t=terrainUiSide(v,side);return t?(t.weather||{thunder:t.thunder||[],wind:t.wind||[],coldwave:t.coldwave||[]}):{thunder:[],wind:[],coldwave:[]}}
function terrainIsWeatherUiKind(kind){return ['thunder','wind','coldwave'].indexOf(kind)>=0}
function terrainUiUnitIn(v,u,kind){
  if(!v||!u||!u.cells)return false;
  var t=terrainUiSide(v,v.you)||{},arr=t[kind]||[],i,j;
  for(i=0;i<u.cells.length;i++)for(j=0;j<arr.length;j++)if(u.cells[i].x===arr[j][0]&&u.cells[i].y===arr[j][1])return true;
  return false;
}
function terrainUiColdwaveFrozen(v,u){
  if(!u||!u.cells||u.cells.length!==1)return false;
  if(typeof u.coldDisabled==='boolean')return u.coldDisabled;
  return terrainUiUnitIn(v,u,'coldwave');
}
function terrainUiKindAt(v,x,y,side){
  var t=terrainUiSide(v,side||v.you);if(!t)return '';
  var kinds=['wind','thunder','coldwave','ocean','mountain','forest','city'];
  for(var a=0;a<kinds.length;a++){var arr=t[kinds[a]]||[];for(var i=0;i<arr.length;i++)if(arr[i][0]===x&&arr[i][1]===y)return kinds[a];}
  return '';
}
function repairBlockedUi(v,x,y){
  if(!v||!v.repairBlocked)return false;
  for(var i=0;i<v.repairBlocked.length;i++)if(v.repairBlocked[i][0]===x&&v.repairBlocked[i][1]===y)return true;
  return false;
}
function terrainUiRuleText(kind){
  if(kind==='city')return '地形·城市：不可部署；误炸城市 → 下回合 K−1';
  if(kind==='mountain')return '地形·山地：只能部署一格单位；只能由战斗机攻击（其他飞机无效）';
  if(kind==='ocean')return '地形·海洋：维修车/诱饵不可部署；攻击海洋有小概率失败；机体大部分在海上的单位可能无法行动';
  if(kind==='forest')return '地形·森林：总格上限随地图面积等比（26×36=64 / 39×54=144 / 52×72=256）；内部单位受损后一整轮无法被侦察确认；在森林的攻击有1/3概率向四向相邻格扩散；受击森林下回合开始消失';
  if(kind==='thunder')return '天气·雷暴区：攻击落入该区 +1K；区内飞机行动 +1K';
  if(kind==='wind')return '天气·强风带：不可攻击、侦察该区；区内飞机不可行动、不可被修理';
  if(kind==='coldwave')return '天气·寒潮：面积小于49格的矩形；区内一格大小的单位（维修车、防空导弹、防空气球、诱饵）无法行动，且无法发挥作用';
  return '';
}
// 静态地形：按种子整局存在，画实线彩边。
function drawTerrain(c,cs,t){
  if(!t)return;
  function border(cells,color,width){
    if(!cells||!cells.length)return;
    for(var i=0;i<cells.length;i++)stroke(c,cells[i][0],cells[i][1],cs,color,width);
  }
  border(t.ocean,'rgba(111,190,218,.9)',Math.max(1,cs*.07));
  border(t.cities,'#aab3c3',Math.max(1,cs*.07));
  border(t.mountains,'#d8b986',Math.max(1,cs*.075));
  border(t.forest,'#7fbf75',Math.max(1,cs*.075));
}
// 动态天气：每回合重新生成，另用虚线彩边叠加在棋盘最上层，避免与静态地形混淆。
function drawWeather(c,cs,t){
  if(!t)return;
  function border(cells,color,width){
    if(!cells||!cells.length)return;
    c.save();c.strokeStyle=color;c.lineWidth=width;c.setLineDash([Math.max(2,cs*.30),Math.max(1.2,cs*.18)]);
    for(var i=0;i<cells.length;i++){var x=cells[i][0],y=cells[i][1];c.strokeRect(x*cs+1.5,y*cs+1.5,cs-3,cs-3)}
    c.restore();
  }
  border(t.thunder,'#c4a8ff',Math.max(1.3,cs*.10));
  border(t.wind,'#7fcee2',Math.max(1.3,cs*.10));
  border(t.coldwave,'#e6f7ff',Math.max(1.5,cs*.12));
}
function renderTerrainHud(v){
  var tip=$('terrainTip');if(!tip)return;
  var own=v&&terrainUiSide(v,v.you),foe=v&&terrainUiSide(v,terrainUiOther(v.you));
  if(!own||!foe){tip.classList.add('hidden');return}
  function num(n){return isFinite(n)?n:0}
  function summary(t,label){
    if(!t)return label+'：未设置';
    if(t.empty)return label+'：种子 none（无地形与天气）';
    return label+'：种子 '+escS(String(t.seedText==null?'':t.seedText))+'（城'+num((t.cities||[]).length)+' 山'+num((t.mountains||[]).length)+' 海'+num((t.ocean||[]).length)+' 林'+num((t.forest||[]).length)+'）';
  }
  var parts=['<span class="tt-side">'+summary(own,'我方地形')+'</span>','<span class="tt-side">'+summary(foe,'敌方地形')+'</span>'];
  var tf={city:false,mountain:false,ocean:false,forest:false};
  var wf={thunder:false,wind:false,coldwave:false};
  [own,foe].forEach(function(t){
    if(!t)return;
    if((t.cities||[]).length)tf.city=true;if((t.mountains||[]).length)tf.mountain=true;if((t.ocean||[]).length)tf.ocean=true;if((t.forest||[]).length)tf.forest=true;
    var w=t.weather||t;if((w.thunder||[]).length)wf.thunder=true;if((w.wind||[]).length)wf.wind=true;if((w.coldwave||[]).length)wf.coldwave=true;
  });
  var terrainAny=tf.city||tf.mountain||tf.ocean||tf.forest,weatherAny=wf.thunder||wf.wind||wf.coldwave;
  if(!terrainAny&&!weatherAny)parts.push('<span class="tt-none">双方本局均未生成地形，本回合双方均无天气</span>');
  else{
    if(terrainAny){
      parts.push('<span class="tt-group tt-group-terrain">地形</span>');
      if(tf.city)parts.push('<b class="tt-city">城市：不可部署 · 误炸→下回合 K−1</b>');
      if(tf.mountain)parts.push('<b class="tt-mountain">山地：仅单格单位可部署 · 仅战斗机可攻击</b>');
      if(tf.ocean)parts.push('<b class="tt-ocean">海洋（0~2/3）：维修车/诱饵不可部署 · 攻击可能失败 · 机体大部分在海上的单位可能无法行动</b>');
      if(tf.forest)parts.push('<b class="tt-forest">森林：受损后一整轮不可被侦察确认 · 森林攻击可能向四向蔓延 · 受击林格下回合消失</b>');
    }
    parts.push('<span class="tt-group tt-group-weather">天气 <small>每回合每方最多2种</small></span>');
    if(weatherAny){
      if(wf.thunder)parts.push('<b class="tt-thunder">雷暴区（3×3）：攻入 +1K · 区内飞机行动 +1K</b>');
      if(wf.wind)parts.push('<b class="tt-wind">强风带（6格）：不可攻击/侦察 · 区内飞机不可行动</b>');
      if(wf.coldwave)parts.push('<b class="tt-coldwave">寒潮（&lt;49格矩形）：区内单格单位无法行动、能力失效</b>');
    }else parts.push('<span class="tt-none">本回合无</span>');
  }
  var u=v.units.filter(function(z){return z.id===S.sel})[0];
  if(u&&terrainUiUnitIn(v,u,'wind'))parts.push('<span class="tt-extra">所选单位在强风带内：不可行动</span>');
  else if(terrainUiColdwaveFrozen(v,u))parts.push('<span class="tt-extra">所选单格单位在寒潮内：无法行动、能力失效</span>');
  else if(u&&terrainUiUnitIn(v,u,'thunder'))parts.push('<span class="tt-extra">所选单位在雷暴区：行动 +1K</span>');
  tip.innerHTML=parts.join('');tip.classList.toggle('hidden',!parts.length);
  tip.title='地形（实线彩边，按种子整局生成）：城市、山地、海洋、森林。天气（虚线彩边，每回合按种子和回合序号重新判定，回合结束消失）：雷暴区、强风带、寒潮；每方每个回合最多出现两种天气，天气避开全部地形及同回合已生成的其他天气。寒潮每方每回合有12%概率出现，是面积小于49格的矩形（宽高为正整数、面积≤48格）；寒潮内的单格单位（维修车、防空导弹、防空气球、诱饵）本回合无法行动，且无法发挥作用：维修车不提供1K维修支援，防空导弹不拦截也不反击，防空气球不触发反击也不再受保护，诱饵无法移动；多格单位不受影响。雷暴区35%概率生成3×3，攻击范围覆盖它则本次攻击+1K，飞机任意一格在内则主动行动+1K，可叠加。强风带15%概率生成1条1×6横带或竖带，攻击/侦察范围含风带格整次拒绝，区内飞机不可行动、不可被修理、不能进入反击候选。城市按种子分散成2×2块、不可部署，误炸城市使下回合K−1。山地按种子生成，小/中图最多1处、大图最多2处，每处≤6×6且四向连通，只能部署单格单位、只能由战斗机攻击。海洋按种子在0到2/3面积间随机一块四向连通水域；维修车/诱饵不可部署；攻击到海洋有3%概率整次失败（每回合最多1次，不提示原因）；机体大部分在海上的单位每回合有3%概率整回合无法行动（最多1个）。森林按种子生成1–3块，格数上限小图64/中图144/大图256；内部单位受损后本轮和下一整轮不可被侦察确认；在森林的攻击有1/3概率向四向相邻格扩散，每格独立1/3受普通命中；被攻击和扩散命中的森林下回合开始消失。';
  function titleFor(side){
    if(!S.hover)return '';
    var kind=terrainUiKindAt(v,S.hover[0],S.hover[1],side);if(!kind)return '';
    return (side===v.you?'我方':'敌方')+(terrainIsWeatherUiKind(kind)?'天气 · ':'地形 · ')+terrainUiRuleText(kind);
  }
  var hs=S.hoverSide==='enemy'?terrainUiOther(v.you):v.you;
  $('oc').title=S.hover?titleFor(v.you):'';$('ec').title=S.hover?titleFor(terrainUiOther(v.you)):'';tip.dataset.hoverSide=hs||'';
}
function drawOwn(c,cs,v){
  grid(c,cs);
  drawTerrain(c,cs,terrainUiSide(v,v.you));
  (v.myAttacked||[]).forEach(function(a){var x=a[0],y=a[1];c.strokeStyle='rgba(255,120,120,.85)';c.lineWidth=Math.max(1,cs*.07);c.strokeRect(x*cs+cs*.2,y*cs+cs*.2,cs*.6,cs*.6)});
  (v.wrecks||[]).forEach(function(w){w.forEach(function(cl){fill(c,cl.x,cl.y,cs,'#565b63',.9);stroke(c,cl.x,cl.y,cs,'#7c838d',1)})});
v.units.forEach(function(u){u.cells.forEach(function(cl){fill(c,cl.x,cl.y,cs,color(u.key),u.acted?.42:.92);if(cl.hit){fill(c,cl.x,cl.y,cs,'#c21f1f',.55);c.fillStyle='#ff7070';c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(1.1,cs*.16),0,7);c.fill()}if(cl.core){c.fillStyle='#ffd24a';c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(1.1,cs*.1),0,7);c.fill()}if(cl.center){c.strokeStyle='#eef6ff';c.lineWidth=Math.max(1,cs*.1);c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(1.5,cs*.22),0,7);c.stroke();c.fillStyle='#eef6ff';c.beginPath();c.arc(cl.x*cs+cs/2,cl.y*cs+cs/2,Math.max(.7,cs*.08),0,7);c.fill()}});if(S.sel===u.id)u.cells.forEach(function(cl){stroke(c,cl.x,cl.y,cs,'#ffd24a',2)})});if(S.move){var du=v.units.filter(function(z){return z.id===S.sel})[0];
  if(du&&du.key==='decoy'){var occ={};v.units.forEach(function(z){z.cells.forEach(function(cl){occ[cl.x+','+cl.y]=1})});
    var mk=function(x,y){if(occ[x+','+y])return;c.fillStyle='rgba(110,220,140,.85)';c.beginPath();c.arc(x*cs+cs/2,y*cs+cs/2,Math.max(1.2,cs*.12),0,7);c.fill()};
    for(var mx=du.ax+1;mx<COLS;mx++){if(occ[mx+','+du.ay])break;mk(mx,du.ay)}
    for(var mx2=du.ax-1;mx2>=0;mx2--){if(occ[mx2+','+du.ay])break;mk(mx2,du.ay)}
    for(var my=du.ay+1;my<ROWS;my++){if(occ[du.ax+','+my])break;mk(du.ax,my)}
    for(var my2=du.ay-1;my2>=0;my2--){if(occ[du.ax+','+my2])break;mk(du.ax,my2)}}}
  if(du&&du.key==='repairtruck'){zoneRect(c,cs,du.ax,du.ay,3,'#c9a45c');
    if(S.hover){var hov=null;v.units.forEach(function(z){z.cells.forEach(function(cl){if(cl.x===S.hover[0]&&cl.y===S.hover[1])hov=1})});if(!hov){fill(c,S.hover[0],S.hover[1],cs,'rgba(110,220,140,.30)',1);stroke(c,S.hover[0],S.hover[1],cs,'#7fdc9a',2)}}}
  (v.jamZones||[]).forEach(function(z){z.cells.forEach(function(cl){fill(c,cl[0],cl[1],cs,'rgba(90,155,216,.26)',1);stroke(c,cl[0],cl[1],cs,'#5a9bd8',2)})});
  var suA=v.units.filter(function(z){return z.id===S.sel})[0];
  if(suA&&suA.key==='awacs')zoneRect(c,cs,suA.ax,suA.ay,awacsViewRadius(suA),'#e0a83c');
  if(S.repair){v.units.forEach(function(x){if(x.key==='repairtruck')zoneRect(c,cs,x.ax,x.ay,3,'#c9a45c');x.cells.forEach(function(cl){if(cl.hit)stroke(c,cl.x,cl.y,cs,repairBlockedUi(v,cl.x,cl.y)?'#8a4a45':(x.repairK===1?'#7fd6c2':'#ffd24a'),2)})})}
  if(S.jam&&suA&&suA.key==='awacs'&&!isMobile()&&S.hover){for(var jdx=-1;jdx<=1;jdx++)for(var jdy=-1;jdy<=1;jdy++){var jxx=S.hover[0]+jdx,jyy=S.hover[1]+jdy;if(!inBoard(jxx,jyy))continue;fill(c,jxx,jyy,cs,'rgba(90,155,216,.4)',1);stroke(c,jxx,jyy,cs,'#5a9bd8',2)}}
  if(S.tp){var pv=S.tp.preview||(!isMobile()?S.hover:null);if(pv){var tu=BG.makeUnit('tp','transport',S.tp.rot,pv[0],pv[1]);var tok=tpOk(tu,v);
    tu.cells.forEach(function(cl){fill(c,cl.x,cl.y,cs,tok?'rgba(127,214,194,.5)':'rgba(255,90,90,.42)',1);stroke(c,cl.x,cl.y,cs,tok?'#7fd6c2':'#ff5a5a',2)})}}
  if(S.mode==='tutorial'&&S.tutHL&&S.tutHL.own)S.tutHL.own.forEach(function(cl){fill(c,cl[0],cl[1],cs,'rgba(127,214,194,.22)',1);stroke(c,cl[0],cl[1],cs,'#7fd6c2',3)});
  drawWeather(c,cs,terrainUiSide(v,v.you));
}
function drawEnemy(c,cs,v){
  grid(c,cs);
  drawTerrain(c,cs,terrainUiSide(v,terrainUiOther(v.you)));
  var hit={},miss={},dmg={},att={};
  v.know.hit.forEach(function(a){hit[a[0]+','+a[1]]=1});v.know.miss.forEach(function(a){miss[a[0]+','+a[1]]=1});v.know.dmg.forEach(function(a){dmg[a[0]+','+a[1]]=1});v.know.attacked.forEach(function(a){att[a[0]+','+a[1]]=1});
v.know.wrecks=v.know.wrecks||[];var wr={};v.know.wrecks.forEach(function(a){wr[a[0]+','+a[1]]=1});
  for(var x=0;x<COLS;x++)for(var y=0;y<ROWS;y++){var k=x+','+y;
    if(wr[k]){fill(c,x,y,cs,'#3f444b',.95);stroke(c,x,y,cs,'#767d87',1);
      c.strokeStyle='#9aa2ad';c.lineWidth=Math.max(1,cs*.06);c.beginPath();c.moveTo(x*cs+cs*.28,y*cs+cs*.28);c.lineTo(x*cs+cs*.72,y*cs+cs*.72);c.moveTo(x*cs+cs*.72,y*cs+cs*.28);c.lineTo(x*cs+cs*.28,y*cs+cs*.72);c.stroke()}
    else if(hit[k]){
      fill(c,x,y,cs,'#b01818',.55);
      c.strokeStyle=dmg[k]?'#22e0ff':'#ff4d4d';c.lineWidth=Math.max(1,cs*.08);
      c.strokeRect(x*cs+2,y*cs+2,cs-4,cs-4);
      c.fillStyle=dmg[k]?'#ff6b6b':'#ff3b3b';c.beginPath();c.arc(x*cs+cs/2,y*cs+cs/2,Math.max(1.7,cs*.27),0,7);c.fill();
      if(dmg[k]){c.strokeStyle='#22e0ff';c.lineWidth=Math.max(1,cs*.07);c.beginPath();c.arc(x*cs+cs/2,y*cs+cs/2,Math.max(2.4,cs*.38),0,7);c.stroke()}
    }
    else if(miss[k]){c.fillStyle='#7fc3e6';c.beginPath();c.arc(x*cs+cs/2,y*cs+cs/2,Math.max(1,cs*.09),0,7);c.fill()}
    else if(att[k]){c.fillStyle='#ffb347';c.font='bold '+Math.max(8,cs*.62)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',x*cs+cs/2,y*cs+cs/2+1)}
  }
  var h=S.preview||S.hover,u=v.units.filter(function(z){return z.id===S.sel})[0];
  if(S.counterNeed&&S.hover)stroke(c,S.hover[0],S.hover[1],cs,'#ff9a9a',2);
  else if(S.awacsTarget&&S.hover)stroke(c,S.hover[0],S.hover[1],cs,'#ff9a9a',2);
  else if(h&&u&&v.canAct&&!S.repair&&((S.suicide&&(u.key==='strat'||u.key==='transport'))||['bomber','fighter','strat','recon','awacs'].indexOf(u.key)>=0)){
    var cells=preview(v,u,h);
    cells.forEach(function(cl){if(!inBoard(cl[0],cl[1]))return;
      if(u.key==='recon'||u.key==='awacs'){fill(c,cl[0],cl[1],cs,'rgba(34,224,255,.14)',1);stroke(c,cl[0],cl[1],cs,'#22e0ff',2)}
      else{fill(c,cl[0],cl[1],cs,'rgba(255,90,90,.18)',1);stroke(c,cl[0],cl[1],cs,'#ff5a5a',S.preview?2:1)}})}
  S.counterPick.forEach(function(s){var a=s.split(',');stroke(c,+a[0],+a[1],cs,'#ffd24a',2)});
  if(S.mode==='tutorial'&&S.tutHL&&S.tutHL.enemy)S.tutHL.enemy.forEach(function(cl){fill(c,cl[0],cl[1],cs,'rgba(255,210,74,.20)',1);stroke(c,cl[0],cl[1],cs,'#ffd24a',3)});
  drawWeather(c,cs,terrainUiSide(v,terrainUiOther(v.you)));
}
function preview(v,u,h){
  if(S.suicide&&(u.key==='strat'||u.key==='transport')){var so=[];for(var sdx=-3;sdx<=3;sdx++)for(var sdy=-3;sdy<=3;sdy++)if(inBoard(h[0]+sdx,h[1]+sdy))so.push([h[0]+sdx,h[1]+sdy]);return so}
  if(u.key==='missile'||u.key==='decoy')return [];
  var x=h[0],y=h[1],out=[],i,d;
  if(u.key==='recon'||u.key==='awacs'){if(u.key==='awacs'||S.scout==='basic'){var hh=BG.reconBasicSpan(v.cols||COLS,v.rows||ROWS,'H',!!u.coreDamaged),vv=BG.reconBasicSpan(v.cols||COLS,v.rows||ROWS,'V',!!u.coreDamaged);
      if(S.dir==='H'){var a=(hh-1)/2;for(d=-a;d<=a;d++){if(!inBoard(0,y+d))continue;for(i=0;i<COLS;i++)out.push([i,y+d])}}
      else{var b=(vv-1)/2;for(d=-b;d<=b;d++){if(!inBoard(x+d,0))continue;for(i=0;i<ROWS;i++)out.push([x+d,i])}}
    }else{for(var dx=-3;dx<=3;dx++)for(var dy=-3;dy<=3;dy++)if(inBoard(x+dx,y+dy))out.push([x+dx,y+dy])}return out}
  if(u.key==='fighter')return [[x,y]];
  if(u.key==='strat'){for(var ax=-2;ax<=2;ax++)for(var ay=-2;ay<=2;ay++){if(Math.abs(ax)===2&&Math.abs(ay)===2)continue;if(inBoard(x+ax,y+ay))out.push([x+ax,y+ay])}return out}
  var n=u.coreDamaged?2:3;
  if(n===3){for(i=-1;i<=1;i++){var nx=S.dir==='H'?x+i:x,ny=S.dir==='H'?y:y+i;if(inBoard(nx,ny))out.push([nx,ny])}}
  else{out.push([x,y]);var qx=S.dir==='H'?x+1:x,qy=S.dir==='H'?y:y+1;if(inBoard(qx,qy))out.push([qx,qy])}
  return out;
}
function renderGame(){
  var v=S.view;if(!v)return;
  if(typeof sfxFromViewLog==='function')sfxFromViewLog(v);
  // 对局结束（含反击中选择投降）：先清掉反击/预警/运输机/预览等临时选择，避免全局底部条残留
  if(v.winner)clearGamePrompts();
  // 联机房客：高级侦察结果由房主回传视图；发现未受损目标（reconwarn）时补红框颤抖 + 警报音
  if(S._pendingReconAlert){
    var pp=S._pendingReconAlert,vsig=reconWarnSig(v);
    var vchanged=(v.k!==pp.before.k||v.turn!==pp.before.turn||v.round!==pp.before.round||((v.log?v.log.length:0)!==pp.before.logLen));
    if(vsig&&vsig!==pp.prevSig){
      S._pendingReconAlert=null;
      FX.add('reconAlert',pp.cells,'enemy',1600);Sfx.play(pp.advanced?'reconHit':'alert');
    }else if(vchanged&&((v.log?v.log.length:0)!==pp.before.logLen)){
      S._pendingReconAlert=null;
      if(pp.advanced)Sfx.play('reconAdv');
    }
  }
  if(!v.canAct&&S.jam){S.jam=false;S.awacsMode=null}
  if(v.transportPending&&!S.tp&&!S.tpPrompted&&!v.reaction){S.tpPrompted=true;showTransportPrompt()}
  if(!v.transportPending&&!S.tp)S.tpPrompted=false;
  dims(v.cols||26,v.rows||36);
  var t=$('gTurn');
  if(v.winner){t.textContent=TT('结束');t.className=''}
  else if(v.reaction){t.textContent=TT('预警机反击');t.className='you'}
  else if(v.pending&&v.pending.owner==='enemy'){t.textContent=TT('等待反击');t.className=''}
  else if(v.pending&&v.pending.owner==='you'){t.textContent=TT('选择反击目标');t.className='you'}
  else if(v.turn===v.you){t.textContent=TT('你的回合');t.className='you'}
  else{t.textContent=TT('对方回合');t.className=''}
  $('gK').innerHTML=(v.k>=1?'<b>●</b>':'○')+(v.k>=2?'<b>●</b>':'○')+(v.k>=3?'<b>●</b>':'○')+'  '+v.k+'K'+(v.kPenaltyNext?' · 下回合 K−'+v.kPenaltyNext:'');
  $('gEnemy').textContent=isMobile()?(TT('敌')+(v.enemyCount!=null?v.enemyCount:'?')+'/'+TT('攻')+(v.enemyAttack!=null?v.enemyAttack:'?')):(TT('敌机')+' '+(v.enemyCount!=null?v.enemyCount:'?')+' / '+TT('攻击机')+' '+(v.enemyAttack!=null?v.enemyAttack:'?'));
  $('gOpp').textContent=S.mode==='ai'?((S.custom?TT('自定义 PvE')+' · ':'AI ')+TT((AI_POINTS[S.aiLevel||S.level]||AI_POINTS.normal).name)+(S.custom?' · '+TT('不计分'):(S.aiScored?' · '+TT('积分'):' · '+TT('练习')))):(S.oppName?(TT('对手')+' '+S.oppName):'');
  $('gRoom').textContent=Net.room?('房间 '+Net.room):'';
  updateTurnTimer(v);
  // 先更新顶部栏（含运输机提示/其他提示条）再按可用高度计算棋盘尺寸，避免提示出现后第一帧压住棋盘。
  renderUnits(v);renderLog(v);renderActs(v);renderTerrainHud(v);
  var cs=boardCS(!isMobile());
  var co=setCanvas($('oc'),cs), ce=setCanvas($('ec'),cs);
  drawOwn(co,cs,v);FX.draw(co,cs,'own',performance.now());
  drawEnemy(ce,cs,v);FX.draw(ce,cs,'enemy',performance.now());
  $('oc').classList.toggle('on',S.tab==='own');$('ec').classList.toggle('on',S.tab==='enemy');
  document.querySelectorAll('.tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===S.tab)});
  $('game').classList.toggle('zoomed',(S.zoom||1)>1);
  var tid=v.round+':'+v.turn;
  if(!v.winner&&v.turn===v.you&&S.turnSeen!==tid){S.turnSeen=tid;if(S.mode!=='tutorial')banner('你的回合');Sfx.play('turn')}
  else if(v.winner||v.turn!==v.you)S.turnSeen=tid;
  if(v.started&&!S.over){
    var seen=S._attSeen||(S._attSeen={}),fresh=[];
    (v.myAttacked||[]).forEach(function(a){var kk=a[0]+','+a[1];if(!seen[kk]){seen[kk]=1;fresh.push(a)}});
    if(S._attInit&&fresh.length){FX.add('incoming',fresh,'own');Sfx.play('incoming');screenFlash()}
    S._attInit=true;
    var hitCells=[];v.units.forEach(function(u){u.cells.forEach(function(cl){if(cl.hit)hitCells.push([cl.x,cl.y])})});
    if(S._hitN==null)S._hitN=0;
    if(S._hitN&&hitCells.length>S._hitN)FX.add('hit',hitCells,'own');
    S._hitN=hitCells.length;
  }
  $('zv').textContent=(S.zoom||1)+'×';
  if(!v.reaction){S.awacsModal=false;S.awacsTarget=null}
  if(v.reaction&&!v.winner&&!S.awacsModal&&!S.awacsTarget){S.awacsModal=true;showAwacsPrompt(v);return}
  if(v.pending&&v.pending.owner==='you'&&!v.winner&&!S.counterNeed&&!S.counterWait){S.counterWait=true;startCounter(v.pending.remaining);return}
  if(v.winner&&!S.over){S.over=true;if(S.mode==='tutorial')tutorialComplete();else gameOver(v.winner)}
}
function unitReady(u,v){return v.canAct&&!u.acted&&!u.noAct&&!terrainUiUnitIn(v,u,'wind')&&!terrainUiColdwaveFrozen(v,u)&&!(u.key==='bomber'&&u.cooldown>0)&&!(u.key==='strat'&&u.prep>0)}
function renderUnits(v){
  var sel=$('gUnits');sel.innerHTML='<option value="">'+escS(TT('选择单位'))+'</option>';
  ['bomber','fighter','recon','awacs','strat','missile','decoy'].forEach(function(k){v.units.filter(function(u){return u.key===k}).forEach(function(u,i){
var st=(u.noAct?TT('本回合不可行动'):u.acted?TT('已行动'):u.key==='bomber'&&u.cooldown>0?TT('休整 1 回合'):u.key==='strat'&&u.prep>0?TT('准备')+' '+u.prep:terrainUiUnitIn(v,u,'wind')?TT('强风带内不可行动'):terrainUiColdwaveFrozen(v,u)?TT('寒潮内无法行动'):TT('可用'))+(u.key==='awacs'&&u.awacsCd>0?' · '+TT('预警冷却'):'')+(!u.acted&&!u.noAct&&terrainUiUnitIn(v,u,'thunder')?' · '+TT('雷暴区行动 +1K'):'');
    var o=document.createElement('option');o.value=u.id;o.textContent=TT(u.name)+(i?' '+(i+1):'')+' · '+st;if(S.sel===u.id)o.selected=true;sel.appendChild(o);
  })});
  if(S.sel)sel.value=S.sel;else sel.value='';
  sel.onchange=function(){closeUnitPanel();var u=v.units.filter(function(z){return z.id===sel.value})[0];if(u)pick(u,v)};
  var gp=$('gPick');if(gp){var chosen=sel.options[sel.selectedIndex];gp.textContent=(sel.value&&chosen)?chosen.textContent:TT('选择单位');gp.classList.toggle('on',!!sel.value)}
}
function closeUnitPanel(){
  var p=$('gUnitPanel');if(p){p.classList.remove('open');p.setAttribute('aria-hidden','true')}
}
function openUnitPanel(){
  if(!isMobile())return;
  var s=$('gUnits'),p=$('gUnitPanel'),body=$('gupBody');if(!s||!p||!body)return;
  var h='';
  for(var i=0;i<s.options.length;i++){var o=s.options[i];if(!o.value)continue;h+='<button type="button" class="gup-item'+(o.selected?' on':'')+'" data-guid="'+escS(o.value)+'">'+escS(o.textContent)+'</button>'}
  body.innerHTML=h;body.scrollTop=0;
  Array.prototype.forEach.call(body.querySelectorAll('.gup-item'),function(b){
    b.onclick=function(){var uid=b.getAttribute('data-guid');closeUnitPanel();s.value=uid;s.dispatchEvent(new Event('change',{bubbles:true}))};
  });
  p.classList.add('open');p.setAttribute('aria-hidden','false');
}
function renderLog(v){var box=$('gLog');box.innerHTML='';v.log.slice(-12).forEach(function(e){var d=document.createElement('div');d.className=e.kind;d.textContent=e.text;box.appendChild(d)});box.scrollTop=box.scrollHeight}
function renderActs(v){
  var u=v.units.filter(function(z){return z.id===S.sel})[0];
  var stormTax=(u&&terrainUiUnitIn(v,u,'thunder'))?1:0;
  var showDir=!!u&&(u.key==='bomber'||u.key==='recon'||u.key==='awacs');
  var showScout=!!u&&(u.key==='recon'||u.key==='awacs');
  var showSpeed=!!u&&u.key==='strat';
  var showJam=!!u&&u.key==='awacs';
  var showSuicide=!!u&&(u.key==='strat'||u.key==='transport')&&S.mode!=='tutorial';
  $('aDir').classList.toggle('hidden',!showDir);$('aScout').classList.toggle('hidden',!showScout);$('aSpeed').classList.toggle('hidden',!showSpeed);$('aJam').classList.toggle('hidden',!showJam);$('aSuicide').classList.toggle('hidden',!showSuicide);
  $('aDir').disabled=!showDir||!v.canAct;$('aDir').textContent=TT('方向:'+(S.dir==='H'?'横':'纵')+(isMobile()?'':' (R)'));$('aDir').classList.toggle('on',S.dir==='V');
  if(u&&u.key==='awacs'){
    $('aScout').disabled=!v.canAct||v.k<(2+stormTax);$('aScout').textContent=TT('侦察 '+(2+stormTax)+'K'+(stormTax?'（雷暴）':''));$('aScout').classList.toggle('on',!S.jam);
    $('aJam').disabled=!v.canAct||u.acted||v.k<(1+stormTax);$('aJam').textContent=TT('干扰 '+(1+stormTax)+'K');$('aJam').classList.toggle('on',!!S.jam);
  }else{
    $('aScout').disabled=!u||u.key!=='recon';$('aScout').textContent=TT('侦察:'+(S.scout==='basic'?'基础':'高级'));$('aScout').classList.toggle('on',S.scout==='advanced');
    $('aJam').disabled=true;$('aJam').classList.remove('on');
  }
  var repairMin=2,repairAny=false;v.units.forEach(function(x){x.cells.forEach(function(c){if(c.hit&&!repairBlockedUi(v,c.x,c.y)){repairAny=true;if(x.repairK===1)repairMin=1}})});
  $('aRepair').disabled=!v.canAct||!repairAny||v.k<repairMin;$('aRepair').textContent=TT(repairMin===1?'修理 1K':'修理');$('aRepair').classList.toggle('on',S.repair);
  $('aSpeed').disabled=!showSpeed||u.prep<=0||!v.canAct||u.acted||u.noAct||terrainUiColdwaveFrozen(v,u)||v.k<(1+stormTax);
  $('aSuicide').disabled=!showSuicide||!v.canAct||u.acted||u.noAct||terrainUiColdwaveFrozen(v,u)||v.k<(2+stormTax);$('aSuicide').textContent=TT('自杀攻击 '+(2+stormTax)+'K');$('aSuicide').classList.toggle('on',!!S.suicide);
  $('gEnd').disabled=!v.canAct;
  var tip=$('tpTip');
  if(tip){
    if(S.tp&&S.mode!=='tutorial'){
      tip.classList.remove('hidden');
      tip.innerHTML='<span>放置运输机：点自己棋盘选择位置（可覆盖残骸）</span><button id="tpRot">旋转</button><button id="tpSkip2">跳过</button>';
      $('tpRot').onclick=function(){S.tp.rot=(S.tp.rot+90)%360;renderGame()};
      $('tpSkip2').onclick=function(){sendTransport(null)};
    }else{tip.classList.add('hidden');tip.innerHTML=''}
  }
  if(S.counterNeed){$('bar2').classList.remove('hidden');$('bar2').innerHTML='<span>反击 <b>'+S.counterNeed+'</b> 格（已选 '+S.counterPick.length+'）</span><button id="bSkip">放弃</button>';$('bSkip').onclick=function(){finishCounter([])}}
  else if(S.tp){$('bar2').classList.add('hidden');$('bar2').innerHTML=''}
  else if(S.awacsTarget){var tutR=(S.mode==='tutorial'&&Tut.active&&tutCurrent()&&tutCurrent().kind==='awacsReact');$('bar2').classList.remove('hidden');$('bar2').innerHTML='<span>'+tutTr('awacs.bar','预警机反击：点击敌方棋盘选择 1 格目标')+'</span>'+(tutR?'':'<button id="bAwSkip">放弃</button>');if(!tutR)$('bAwSkip').onclick=function(){awacsSkip()}}
  else if(S.suicide&&u&&(u.key==='strat'||u.key==='transport')){$('bar2').classList.remove('hidden');$('bar2').innerHTML='<span>自杀式攻击：点敌方棋盘选择 7×7 中心（消耗 2K，该单位攻击后消失）</span><button id="bSuicideOff">取消</button>';$('bSuicideOff').onclick=function(){S.suicide=false;S.preview=null;renderGame()}}
  else if(S.repair){$('bar2').classList.remove('hidden');$('bar2').innerHTML='<span>修理：点击受损格'+(repairMin===1?'（维修车 7×7 范围内 1K，其余 2K）':'（2K）')+(v.repairBlocked&&v.repairBlocked.length?' · 被炸格本回合禁修':'')+'</span>'}
  else if(u&&u.key==='fighter'&&v.fighterIntel){$('bar2').classList.remove('hidden');$('bar2').innerHTML='<span>战斗机攻击 '+v.fighterAttackCost+'K · 攻击后立即确认命中 / 未命中'+(v.fighterAttackCost===1?'（轰炸机、侦察机全灭，−1K）':'（轰炸机或侦察机已全灭）')+'</span>'}
  else $('bar2').classList.add('hidden');
  if(S.preview){$('bar3').classList.remove('hidden');$('bar3').innerHTML='<span>预览 ('+S.preview[0]+','+S.preview[1]+')</span><button id="bCancel">取消</button><button id="bDo" class="primary">确认</button>';$('bCancel').onclick=function(){S.preview=null;renderGame()};$('bDo').onclick=function(){doTarget(S.preview[0],S.preview[1])}}
  else $('bar3').classList.add('hidden');
}
function pick(u,v){
  if(S.mode==='tutorial'&&Tut.active){
    var tst=tutCurrent();
    if(!tst||tst.kind!=='act'||!tst.unitKey){toast(tutTr('toast.followPrompt','请按教学提示操作'));return}
    if(u.key!==tst.unitKey){toast(tutTrf('toast.pickUnit','本步请选择「{unit}」',{unit:TT(BG.UNITS[tst.unitKey].name)}));return}
  }
  if(!v.canAct){toast(v.turn!==v.you?'还没轮到你':'现在不能操作');return}
  if(u.noAct){toast('该战斗机本回合不可行动（预警反击后休整）');return}
  if(u.acted){toast('该单位已行动');return}
  if(terrainUiUnitIn(v,u,'wind')){toast('强风带内的飞机不可行动');return}
  if(terrainUiColdwaveFrozen(v,u)){toast('寒潮内的一格单位无法行动，且无法发挥作用');return}
if(u.key==='bomber'&&u.cooldown>0){toast('轰炸机休整中：本回合不可行动，下回合恢复');return}
  S.sel=u.id;S.repair=false;S.suicide=false;S.preview=null;S.move=(u.key==='decoy'||u.key==='repairtruck');S.jam=false;S.awacsTarget=null;S.awacsModal=false;
  if(u.key==='awacs'){S.awacsMode='recon';S.scout='basic'}else S.awacsMode=null;
  if(isMobile())S.tab=(u.key==='decoy'||u.key==='missile'||u.key==='repairtruck'||u.key==='balloon'||u.key==='transport')?'own':'enemy';
  if(isMobile()&&S.tab==='enemy')toast('已切到敌方棋盘，点击目标');
  if(u.key==='decoy')toast('点同行或同列的空格移动（0K；每个诱饵一回合只能移动一次）');
  else if(u.key==='repairtruck')toast('点任意空格移动（2K）；存活时周围 7×7 内修理仅 1K');
  else if(u.key==='balloon')toast('防空气球不能主动行动；只有被选为攻击中心时才会被击破并反击');
  else if(u.key==='transport')toast('运输机可点「自杀攻击 2K」选择 7×7 中心');
  else if(u.key==='missile')toast('防空导弹不能主动行动');
  else if(u.key==='fighter'&&v.fighterIntel)toast('战斗机攻击 '+v.fighterAttackCost+'K；攻击后立即确认是否命中');
  else if(u.key==='awacs')toast('点敌方棋盘做基础侦察（2K），或点「干扰」选我方 3×3');
  renderGame();
  try{Sfx.play('select')}catch(e){}
}
