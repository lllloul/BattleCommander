'use strict';
/* ===== src/app/15-tutorial.js · 教学关卡：编队/布阵/规则卡补全/30 步战斗流程与提示 ===== */
/* ================= 教学关卡 ================= */
var Tut={active:false,step:0,steps:[],idx:{},ids:{},bQueue:[],afterB:null,returnTo:'home',done:false,phase:null,targets:[],transportCells:[],aStratCells:[]};
var TUT_ROSTER_START={bomber:1,fighter:1,recon:1,awacs:1,strat:6,missile:1,decoy:1};
var TUT_ROSTER_TARGET={bomber:1,fighter:1,recon:2,awacs:1,strat:1,missile:1,decoy:1};
var TUT_PLACE_TARGETS=[
  {key:'bomber',ax:4,ay:28,rot:0},
  {key:'fighter',ax:9,ay:28,rot:0},
  {key:'recon',ax:17,ay:28,rot:0},
  {key:'recon',ax:10,ay:33,rot:0},
  {key:'awacs',ax:22,ay:10,rot:0},
  {key:'strat',ax:7,ay:19,rot:0},
  {key:'missile',ax:1,ay:24,rot:0},
  {key:'decoy',ax:22,ay:31,rot:0}
];
function tutCurrent(){return Tut.active?Tut.steps[Tut.step]:null}
function tutUnit(pid,id){try{return S.game.players[pid].board.byId(id)}catch(e){return null}}
function tutLine(x,y,dir){var out=[];for(var i=-1;i<=1;i++){var nx=dir==='H'?x+i:x,ny=dir==='H'?y:y+i;if(inBoard(nx,ny))out.push([nx,ny])}return out}
function tutStrat(x,y){var out=[];for(var dx=-2;dx<=2;dx++)for(var dy=-2;dy<=2;dy++){if(Math.abs(dx)===2&&Math.abs(dy)===2)continue;if(inBoard(x+dx,y+dy))out.push([x+dx,y+dy])}return out}
function tutClearHL(){S.tutHL=null;document.querySelectorAll('.tut-hl').forEach(function(e){e.classList.remove('tut-hl')})}
function tutSetHL(hl,ui){S.tutHL=hl||null;document.querySelectorAll('.tut-hl').forEach(function(e){e.classList.remove('tut-hl')});(ui||[]).forEach(function(id){var e=$(id);if(e)e.classList.add('tut-hl')})}
function tutUpdateTip(){
  var tip=$('tutTip');if(!tip)return;
  if(!Tut.active||Tut.done||!Tut.steps[Tut.step]){tip.classList.add('hidden');return}
  var st=Tut.steps[Tut.step];
  tip.classList.remove('hidden');
  $('tutStep').textContent=tutTrf('tip.header','教学 {n}/{total} · {title}',{n:Tut.step+1,total:Tut.steps.length,title:st.title});
  $('tutText').textContent=tutTr('step.'+st.key+'.text',st.text||'');
}
function tutTapHint(){return isMobile()?tutTr('hint.mobile','（手机：点目标格预览，再点一次或点「确认」）'):''}
function tutGoto(i){
  if(!Tut.active)return;
  var st=Tut.steps[i];if(!st)return;
  Tut.step=i;
  tutClearHL();
  S.preview=null;S.repair=false;S.move=false;
  S.sel=null;
  if(st.onEnter)st.onEnter();
  if(st.tab&&isMobile())S.tab=st.tab;
  tutSetHL(st.hl||null,st.ui||[]);
  tutUpdateTip();
  if(st.kind==='info'){
    $('obox').innerHTML='<h2>'+st.title+'</h2>'+st.html+'<div class="row"><button id="tutQuit2">'+tutTr('ui.exit','退出教学')+'</button><button id="tutNext" class="primary">'+(st.btn||tutTr('ui.continue','继续'))+'</button></div>';
    $('overlay').classList.remove('hidden');
    var tutBox=$('overlay').querySelector('.box');if(tutBox){tutBox.classList.toggle('terrain-box',!!(st.wide||st.kind==='info'));tutBox.scrollTop=0}
    $('tutQuit2').onclick=tutExit;
    $('tutNext').onclick=function(){hideOverlay();if(st.onNext)st.onNext();else tutGoto(i+1)};
    if(S.view)renderGame();
  }else{
    if(!st.keepOverlay)hideOverlay();
    if(S.view)renderGame();
  }
}
function tutCheckAct(a){
  var st=tutCurrent();
  if(st&&st.kind==='awacsReact'){
    if(a.type==='awacs'&&st.match&&st.match(a))return true;
    toast(st.why||tutTr('toast.followReaction','请按教学提示完成预警反击'));return false;
  }
  if(!st||st.kind!=='act'||!st.match){toast((st&&st.why)||tutTr('toast.followPrompt','请按教学提示操作'));return false}
  if(st.match(a))return true;
  toast(st.why||tutTr('toast.followPrompt','请按教学提示操作'));return false;
}
function tutAfterAct(a){
  if(!Tut.active||Tut.done)return;
  if(S.game&&S.game.winner)return;
  var st=tutCurrent();
  if(st&&st.onSuccess)st.onSuccess(a);
  setTimeout(function(){if(S.mode==='tutorial'&&Tut.active&&!Tut.done)tutRunB()},50);
}
function tutAfterCounter(){
  if(!Tut.active||Tut.done)return;
  var st=tutCurrent();
  if(st&&st.onCounterDone)st.onCounterDone();
  setTimeout(function(){if(S.mode==='tutorial'&&Tut.active&&!Tut.done)tutRunB()},70);
}
function tutAfterTransport(){
  if(!Tut.active||Tut.done)return;
  var st=tutCurrent();
  if(st&&st.onTransportDone)st.onTransportDone();
}
function tutAfterB(){
  if(!Tut.active||Tut.done)return;
  var fn=Tut.afterB;Tut.afterB=null;
  if(fn){fn();return}
  if(S.mode==='tutorial'&&S.view)renderGame();
}
function tutRunB(){
  if(!Tut.active||Tut.done)return;
  var g=S.game;if(!g)return;
  if(g.winner)return;
  if(g.pending.length)return;
  if(g.turn!=='B'){tutAfterB();return}
  var a=null;
  if(Tut.bQueue.length)a=Tut.bQueue.shift();
  else a={type:'endTurn'};
  var r=g.act('B',a);
  if(!r.ok)g.act('B',{type:'endTurn'});
  sync();
  if(g.winner||Tut.done)return;
  if(g.pending.length)return;
  if(g.turn==='B'){setTimeout(tutRunB,520)}
  else tutAfterB();
}
function tutShowComplete(){
  var backRaw=S.user?'返回主页':'返回登录';
  var back=tutTr(S.user?'ui.backHome':'ui.backLogin',backRaw);
  var zh='<h2>教学完成</h2>'+
    '<div class="tut-legend">你已走完这场固定对局：完成侦察确认、反击、导弹拦截、修理、诱饵机动、战略轰炸机准备与范围攻击、运输机经济、预警机干扰/静默侦察/预警反击，并击毁对手全部攻击机获胜。教学不记录积分与战绩。</div>'+
    '<ul class="tut-list">'+
    '<li><b>已补齐规则卡：</b>地图种子与各模式规则、四类地形与三类天气、森林、维修车、防空气球、自杀式攻击、战斗机立即确认。</li>'+
    '<li><b>已体验单位：</b>轰炸机（3 格直线）、战斗机（单格 + 7×7 反击）、侦察机（基础/高级侦察）、预警机（干扰 3×3、潜行基础侦察、7×7 预警反击）、战略轰炸机（加速 + 21 格范围）、防空导弹（9×9 拦截 + 1 格反击）、诱饵（移动 + 3 次命中）、运输机（K=3 / 被击毁恢复 2K）。</li>'+
    '<li><b>已体验操作：</b>编队调整（预算限制）、任选单位布阵、撤销/取消放置、选择单位、切换方向、攻击（无反馈、? 标记）、侦察确认、反击选目标、修理、诱饵移动、结束回合、运输机放置、预警机干扰与预警反击、查看完整战报。</li>'+
    '<li>想复习时随时可以再进教学；正常对局请从主页选择人机、自定义 PvE 或 PvP。</li>'+
    '</ul>'+
    '<div class="row"><button id="tutReport">查看完整战报</button><button id="tutAgain">再学一次</button><button id="tutHome" class="primary">{back}</button></div>';
  $('obox').innerHTML=tutTr('complete.html',zh).replace('{back}',back);
  $('overlay').classList.remove('hidden');
  var tutBox=$('overlay').querySelector('.box');if(tutBox){tutBox.classList.add('terrain-box');tutBox.scrollTop=0}
  $('tutReport').onclick=function(){hideOverlay();openReview('log')};
  $('tutAgain').onclick=function(){hideOverlay();tutStart()};
  $('tutHome').onclick=function(){hideOverlay();tutExit()};
}

function tutorialComplete(){
  if(Tut.done)return;
  Tut.done=true;Tut.active=false;
  tutClearHL();
  var tip=$('tutTip');if(tip)tip.classList.add('hidden');
  try{Sfx.play('win')}catch(e){}
  tutShowComplete();
}
function tutJump10(){
  var g=S.game,ids=Tut.ids;
  g.round=10;g.turn='A';
  g.players.A.k=2;g.players.B.k=2;
  g.players.A.acted=new Set();g.players.B.acted=new Set();
  g.players.A.transportPending=true;g.players.B.transportPending=true;
  g.players.A.transportDone=false;g.players.B.transportDone=false;
  var as=g.players.A.board.byId(ids.aStrat);if(as)as.prep=0;
  var bs=g.players.B.board.byId(ids.bStrat);if(bs)bs.prep=0;
  var ab=g.players.A.board.byId(ids.aBomber);if(ab)ab.cooldown=0;
  S.tp=null;S.tpPrompted=false;S.counterNeed=0;S.counterPick=[];S.counterWait=false;
  g.addLog(tutTr('log.round10','—— 第 10 回合 ——'),'round');
  g.addLog(tutTr('log.transportArrived','运输机抵达：可在自己棋盘手动放置（可覆盖残骸），在场时每回合 K=3'),'round');
  sync();
}
function tutBuildSteps(){
  var ids=Tut.ids,tap=tutTapHint();
  var arr=[
    {key:'intro',kind:'info',title:'教学关卡 · 进入战斗教学',btn:'开始战斗教学',
      html:'<p>欢迎来到《空战指挥官》的教学关卡。你刚刚亲手完成了<b>编队</b>与<b>布阵</b>：8 个单位已按固定位置摆好，对手为固定阵容；接下来进入<b>固定对局战斗教学</b>，你执 A 方，按屏幕上方提示逐步操作即可。</p>'+
        '<div class="tut-legend">正常对局流程：登录 → 人机 / 随机匹配 / 创建 / 加入房间 → 选地图（人机还要选难度）→ 编队（至少 4 架、必带 1 轰炸机 + 1 侦察机，总价不超过预算）→ 布阵（任选单位放置，可撤销、右键取消）→ 对战。</div>'+
        '<ul class="tut-list">'+
        '<li><b>先补全规则卡：</b>地图种子、地形与天气开关、四类地形与三类天气、维修车、防空气球、自杀式攻击、战斗机确认等本次新增规则。</li>'+
        '<li><b>实机演练 8 种单位：</b>轰炸机、战斗机、侦察机、预警机、战略轰炸机、防空导弹、诱饵、运输机。</li>'+
        '<li><b>你将学会以下对战步骤：</b>选择单位、切换方向、攻击（无反馈）、基础/高级侦察、战斗机反击、战斗机攻击、防空导弹拦截与反击、修理、诱饵移动、战略轰炸机加速与 21 格攻击、结束回合、运输机（K=3 / 被击毁恢复 2K）、预警机干扰/静默侦察/预警反击、获胜结算与完整战报。</li>'+
        '<li>高亮格就是本步要点击的位置；点提示条右侧的「退出教学」可随时离开，不影响积分和战绩。</li>'+
        '</ul>',
      onNext:function(){tutGoto(Tut.idx.seedTerrainInfo)}},
    {key:'seedTerrainInfo',kind:'info',wide:true,title:'补全规则① 地图种子、地形与天气开关',
      html:'<p>正式对局布阵前会先设置<b>地图种子</b>和<b>地形与天气选项</b>；教学固定棋盘不生成地形，以便安心练习操作。</p>'+
        '<ul class="tut-list">'+
        '<li><b>人机对战：</b>只输入我方种子；敌方 AI 种子由系统随机生成且不能设置；地形与天气选项跟随你，双方地图共用同一组开关。</li>'+
        '<li><b>房间 PvP：</b>每位玩家只输入自己的种子；地形与天气选项跟随房主，并同步给客机只读显示，双方地图使用房主的开关。</li>'+
        '<li><b>随机匹配：</b>双方种子由系统随机生成；匹配前各自选择地形与天气选项，匹配后只生效双方都勾选的重叠部分（交集）。</li>'+
        '<li><b>自定义 PvE：</b>可分别设置我方与对手（AI）的种子和各自的地形与天气选项。</li>'+
        '<li>种子可输入任意文字；输入 <b>none</b> = 该方不生成任何地形。七个选项默认全开：地形为城市、山地、海洋、森林（按种子整局确定性生成）；天气为雷暴区、强风带、寒潮（每回合按种子和回合序号重新判定）。同一种子、地图尺寸和开关得到同一初始布局，双方都能看到双方种子、地形与当回合天气。</li>'+
        '</ul><div class="tut-legend">棋盘用边框区分：地形为实线彩边——城市灰、山地赭、森林绿、海洋蓝；天气为虚线彩边并叠加在单位之上——雷暴紫、强风青、寒潮冰白（均不填色、不写字）。</div>'},
    {key:'weatherCityInfo',kind:'info',wide:true,title:'补全规则② 天气与城市',btn:'下一项：山地、海洋与森林',
      html:'<ul class="tut-list">'+
        '<li><b>地形与天气是两类规则：</b>城市、山地、海洋、森林是地形，按种子整局生成；雷暴区、强风带、寒潮是天气，每回合按种子重新判定、回合结束消失。每方每回合最多出现两种天气，天气会避开全部地形与同回合已生成的其他天气。</li>'+
        '<li><b>雷暴区：</b>每回合按种子判定，35% 概率生成一个 3×3 区域。攻击范围覆盖它则本次攻击 +1K；飞机任意一格在雷暴区内则主动行动 +1K，可叠加。免费反击/预警机反击不额外收费。</li>'+
        '<li><b>强风带：</b>每回合按种子判定，15% 概率生成一条 1×6 横带或竖带。攻击/侦察范围含风带格时整次拒绝；任意一格在风带内的飞机不可行动、不可被修理，也不进入反击候选。</li>'+
        '<li><b>寒潮：</b>每回合按种子判定，12% 概率生成一个面积小于 49 格的矩形（宽高均为正整数、面积 ≤48 格）。寒潮内的单格单位——维修车、防空导弹、防空气球、诱饵——本回合无法行动，也无法发挥作用：维修车不提供 1K 修理支援，防空导弹不拦截也不反击，防空气球不反击并失去非中心保护，诱饵不能移动。多格单位不受寒潮影响。</li>'+
        '<li><b>城市：</b>按种子分散生成 2×2 城块（小图2处、中图3处、大图5处），不可部署。攻击范围含城市格则误伤：攻击者下个自己的回合 K−1，同回合多次按次累计。</li></ul>'},
    {key:'landSeaForestInfo',kind:'info',wide:true,title:'补全规则③ 山地、海洋与森林',
      html:'<ul class="tut-list">'+
        '<li><b>山地：</b>按种子生成，小/中图最多1处、大图最多2处；每处所有格四向连通且不超过6×6。只能部署一格单位（维修车、防空导弹、防空气球、诱饵）；只有战斗机可以攻击山地格，轰炸机/战略轰炸机/运输机自杀攻击以及导弹反击的范围含山地时整次无效。</li>'+
        '<li><b>海洋：</b>按种子在 0 到全图 2/3 面积之间随机生成一块四向连通水域（可为0格），每方最多一块；除维修车、诱饵外都可部署。攻击范围含海洋格有3%概率整次攻击无效（每整轮最多1次，不提示原因）；机体大部分在海上的单位（所有格都在海面或最多2格不在海面），每整轮有3%概率随机1个单位本回合无法行动（每整轮最多1个）。</li>'+
        '<li><b>森林：</b>按种子生成1–3个四向连通的大块，总格数上限随地图面积等比变化（26×36为64格、39×54为144格、52×72为256格；标准图最少32格）。森林内的单位受损后，本轮和下一整轮不能靠侦察确认；对森林的攻击有1/3概率向四向相邻格扩散，每个相邻格独立1/3受到一次普通命中伤害；被攻击位置和扩散命中的森林在下一回合开始时消失。</li></ul>'},
    {key:'unitsExtrasInfo',kind:'info',wide:true,title:'补全规则④ 维修车、防空气球与自杀式攻击',
      html:'<ul class="tut-list">'+
        '<li><b>维修车：</b>单格1/1，不算攻击机；存活时若目标任意一格在以它为中心的7×7内，修理只需1K（范围外2K）；可花2K移动到任意空格，可覆盖残骸、无路径限制，移动算本回合行动。</li>'+
        '<li><b>防空气球：</b>单格1/1；只有被选为主动攻击的中心格时才会被击毁——范围溅射、反击和预警机反击不能击毁。被选为中心时立即消失，并随机伤攻击者一个未受损机翼格：轰炸机 −3、战斗机 −6、战略轰炸机 −2；触发先于防空导弹拦截。</li>'+
        '<li><b>自杀式攻击：</b>运输机或战略轰炸机花2K发动7×7全范围攻击；战略轰炸机无需准备完毕。攻击后本机消失且不留残骸，并使敌方下个自己的回合 K−1（可叠加）；若这是己方最后的攻击机，则判负。</li>'+
        '<li><b>战斗机确认：</b>当你的轰炸机或侦察机任一类全灭，战斗机攻击后会立即确认命中/未命中；两类都全灭时，战斗机攻击只花1K。</li></ul>'},
    {key:'bomber',kind:'act',title:'轰炸机攻击',unitKey:'bomber',tab:'enemy',ui:['gUnits','aDir'],
      hl:{enemy:tutLine(6,8,'H')},
      text:'① 在「选择单位」里选「轰炸机」；② 点「方向」把方向切到「横」；③ 点击敌方高亮三格的中心 (6,8) 攻击。消耗 1K；攻击不会告诉你是否命中，只会留下 ?。'+tutTapHint(),
      onEnter:function(){S.dir='V';S.scout='basic'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aBomber&&a.x===6&&a.y===8&&a.dir==='H'},
      why:'请先选「轰炸机」、点「方向」切到横向，再点击高亮格 (6,8)',
      onSuccess:function(){tutGoto(Tut.idx.basicRecon)}},
    {key:'basicRecon',kind:'act',title:'基础侦察',unitKey:'recon',tab:'enemy',ui:['gUnits'],
      hl:{enemy:[[6,8]]},
      text:'① 选择「侦察机」；② 保持「侦察:基础」「方向:横」；③ 点击高亮格 (6,8)。基础侦察会确认这一行被攻击过的格子是命中还是落空，消耗 1K。'+tutTapHint(),
      onEnter:function(){S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='recon'&&a.unitId===ids.aRecon&&a.mode==='basic'&&a.x===6&&a.y===8&&a.dir==='H'},
      why:'请选择「侦察机」，保持基础/横向，再点击高亮格 (6,8)',
      onSuccess:function(){Tut.bQueue=[{type:'attack',unitId:ids.bBomber,x:6,y:28,dir:'V'}];tutGoto(Tut.idx.fighterCounter)}},
    {key:'fighterCounter',kind:'counter',title:'战斗机反击',ui:['ec'],hl:{enemy:[[6,9]]},
      text:'对手的轰炸机攻击了你的轰炸机！7×7 内的战斗机可免费反击。请在敌方棋盘点击高亮格 (6,9)（也可点机头 (6,6) 或核心 (6,7)）；反击不消耗 K。',
      counterOk:function(t){return t&&t.length===1&&t[0][0]===6&&(t[0][1]===9||t[0][1]===7||t[0][1]===6)},
      why:'请在敌方棋盘点击高亮格 (6,9) 作为反击目标',
      onCounterDone:function(){tutGoto(Tut.idx.advRecon)}},
    {key:'advRecon',kind:'act',title:'高级侦察',unitKey:'recon',tab:'enemy',ui:['gUnits','aScout'],
      hl:{enemy:[[17,8]]},
      text:'① 选择「侦察机」；② 点「侦察:基础」切换到「高级」；③ 点击高亮格 (17,8)。高级侦察消耗 2K，覆盖 7×7，并提示范围内是否存在未受损目标。'+tutTapHint(),
      onEnter:function(){S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='recon'&&a.unitId===ids.aRecon&&a.mode==='advanced'&&a.x===17&&a.y===8},
      why:'请选择「侦察机」，点「侦察:基础」切到高级，再点击高亮格 (17,8)',
      onSuccess:function(){Tut.bQueue=[{type:'attack',unitId:ids.bFighter,x:8,y:28}];tutGoto(Tut.idx.fighterAttack)}},
    {key:'fighterAttack',kind:'act',title:'战斗机攻击',unitKey:'fighter',tab:'enemy',ui:['gUnits'],
      hl:{enemy:[[17,8]]},
      text:'① 选择「战斗机」；② 点击高亮格 (17,8)。战斗机只打 1 格、消耗 2K，且不会引发对方反击。'+tutTapHint(),
      onEnter:function(){S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aFighter&&a.x===17&&a.y===8},
      why:'请选择「战斗机」，再点击高亮格 (17,8)',
      onSuccess:function(){Tut.bQueue=[{type:'attack',unitId:ids.bStrat,x:2,y:28}];tutGoto(Tut.idx.missileCounter)}},
    {key:'missileCounter',kind:'counter',title:'防空导弹拦截与反击',ui:['ec'],hl:{enemy:[[12,14]]},
      text:'对手的战略轰炸机来袭，你的防空导弹在 9×9 内自动拦截了这次攻击，并给你 1 格免费反击。请在敌方棋盘点击高亮格 (12,14)。导弹是一次性的。',
      counterOk:function(t){return t&&t.length===1&&t[0][0]===12&&t[0][1]===14},
      why:'请在敌方棋盘点击高亮格 (12,14) 作为导弹反击目标',
      onCounterDone:function(){tutGoto(Tut.idx.repair)}},
    {key:'repair',kind:'act',title:'修理',tab:'own',ui:['aRepair','oc'],
      hl:{own:[[6,28]]},
      text:'你的轰炸机有一格受损（我方高亮格 (6,28)）。① 点「修理」；② 点击该高亮格。消耗 2K，修复这一格的耐久。',
      onEnter:function(){S.repair=false},
      match:function(a){return a.type==='repair'&&a.x===6&&a.y===28},
      why:'请先点「修理」，再点击我方高亮受损格 (6,28)',
      onSuccess:function(){tutGoto(Tut.idx.decoy)}},
    {key:'decoy',kind:'act',title:'诱饵移动',unitKey:'decoy',tab:'own',ui:['gUnits','oc'],
      hl:{own:[[22,30]]},
      text:'① 在「选择单位」里选「诱饵」；② 点击我方高亮空格 (22,30) 移动。消耗 0K（每个诱饵一回合只能移动一次）；诱饵走同行/同列、不能穿过单位，需要 3 次命中才会被击毁。',
      onEnter:function(){S.move=false},
      match:function(a){return a.type==='move'&&a.unitId===ids.aDecoy&&a.x===22&&a.y===30},
      why:'请选择「诱饵」，再点击我方高亮空格 (22,30)',
      onSuccess:function(){tutGoto(Tut.idx.endTurn1)}},
    {key:'endTurn1',kind:'act',title:'结束回合',ui:['gEnd'],
      text:'本回合还剩 2K。点击上方「结束回合」，把回合交给对手；对手行动后会回到你的回合。',
      match:function(a){return a.type==='endTurn'},
      why:'请点击上方「结束回合」',
      onSuccess:function(){tutGoto(Tut.idx.speedup)}},
    {key:'speedup',kind:'act',title:'战略轰炸机：加速',unitKey:'strat',tab:'own',ui:['gUnits','aSpeed'],
      hl:{own:Tut.aStratCells},
      text:'战略轰炸机需要 4 回合准备（本步假设还差 1 回合）。① 选择「战略轰炸机」；② 点「加速」花 1K 减少 1 回合准备；准备完成后下回合才能攻击。',
      onEnter:function(){var u=tutUnit('A',ids.aStrat);if(u)u.prep=1;S.dir='H'},
      match:function(a){return a.type==='speedup'&&a.unitId===ids.aStrat},
      why:'请选择「战略轰炸机」，再点「加速」',
      onSuccess:function(){tutGoto(Tut.idx.endTurn2)}},
    {key:'endTurn2',kind:'act',title:'结束回合',ui:['gEnd'],
      text:'还剩 1K，点上方「结束回合」把回合交给对手。',
      match:function(a){return a.type==='endTurn'},
      why:'请点击上方「结束回合」',
      onSuccess:function(){tutGoto(Tut.idx.stratAttack)}},
    {key:'stratAttack',kind:'act',title:'战略轰炸机攻击（21 格）',unitKey:'strat',tab:'enemy',ui:['gUnits'],
      hl:{enemy:tutStrat(22,13)},
      text:'① 选择「战略轰炸机」；② 点击敌方高亮区域中心 (22,13)。5×5 去角共 21 格范围攻击，消耗 2K；只确认命中/未命中；被攻击区域在敌方下一回合内不能修理，其他区域可正常修理。这次会命中一个诱饵 1 次（诱饵还不会死）。'+tutTapHint(),
      onEnter:function(){S.dir='H'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aStrat&&a.x===22&&a.y===13},
      why:'请选择「战略轰炸机」，再点击敌方高亮区域中心 (22,13)',
      onSuccess:function(){tutGoto(Tut.idx.jump10)}},
    {key:'jump10',kind:'info',title:'快进到第 10 回合',btn:'进入第 10 回合',
      html:'<p>你已经掌握了基本操作。现在时间快进到 <b>第 10 回合</b>：运输机抵达，双方可放置运输机。</p>'+
        '<ul class="tut-list"><li>运输机 28 格、不能攻击、可覆盖残骸；</li><li>在场时每回合 K 从 2 变成 3；</li><li>被击毁后恢复 2K；第 10 回合结束未放视为放弃。</li></ul>'+
        '<div class="tut-legend">接下来请把运输机放在我方高亮区域（中心 (18,18)，保持默认方向）。</div>',
      onNext:function(){tutJump10();tutGoto(Tut.idx.transport)}},
    {key:'transport',kind:'transport',title:'运输机',tab:'own',keepOverlay:true,ui:['oc'],
      hl:{own:Tut.transportCells},
      text:'第 10 回合：点击「放置运输机」，再点击我方高亮区域中心 (18,18)（手机端点两次同一格确认；保持默认方向）。放置后本回合 K 变为 3。',
      transportOk:function(p){return p&&p[0]===18&&p[1]===18&&(!S.tp||S.tp.rot===0)},
      why:'请把运输机放在高亮区域中心 (18,18)（默认方向）',
      onTransportDone:function(){tutGoto(Tut.idx.r10Bomber)}},
    {key:'r10Bomber',kind:'act',title:'运输机带来的 3K：轰炸机攻击诱饵',unitKey:'bomber',tab:'enemy',ui:['gUnits'],
      hl:{enemy:tutLine(22,11,'H')},
      text:'放置运输机后本回合有 3K。① 选择「轰炸机」；② 点击敌方高亮三格中心 (22,11)，再命中诱饵 1 次。消耗 1K；诱饵需 3 次命中才死，这次命中后它累计中 2 次（还差 1 次）。'+tutTapHint(),
      onEnter:function(){S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aBomber&&a.x===22&&a.y===11&&a.dir==='H'},
      why:'请选择「轰炸机」，再点击敌方高亮中心 (22,11)',
      onSuccess:function(){tutGoto(Tut.idx.r10Fighter)}},
    {key:'r10Fighter',kind:'act',title:'3K 的第二击：战斗机攻击',unitKey:'fighter',tab:'enemy',ui:['gUnits'],
      hl:{enemy:[[12,13]]},
      text:'① 选择「战斗机」；② 点击敌方高亮格 (12,13)，消耗 2K（1K + 2K = 3K 用完，回合自动结束）。随后对手会用战略轰炸机攻击你的运输机。'+tutTapHint(),
      onEnter:function(){S.dir='H'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aFighter&&a.x===12&&a.y===13},
      why:'请选择「战斗机」，再点击敌方高亮格 (12,13)',
      onSuccess:function(){Tut.afterB=function(){tutGoto(Tut.idx.transportDown)};Tut.bQueue=[{type:'attack',unitId:ids.bStrat,x:18,y:18}]}},
    {key:'transportDown',kind:'info',title:'运输机被击毁',btn:'继续',
      html:'<p>对手的战略轰炸机炸毁了你的运输机。<b>运输机不在场后，每回合 K 从 3 恢复为 2。</b></p>'+
        '<p>接下来学习第 8 种单位——<b>预警机</b>：干扰、静默侦察，以及发现敌方侦察后的预警反击。</p>',
      onNext:function(){tutGoto(Tut.idx.awacsJam)}},
    {key:'awacsJam',kind:'act',title:'预警机：干扰（1K）',unitKey:'awacs',tab:'own',ui:['gUnits','aJam'],
      hl:{own:Tut.jamCells},
      text:'① 在「选择单位」里选「预警机」；② 点「干扰 1K」；③ 点击我方高亮 3×3 区域中心 (8,28)。花 1K：紧接的敌方回合内，敌方普通侦察扫到该区域时，区域内已攻击过的格子会显示为未命中（蓝色圆点），不会提示受到干扰；区域外正常。',
      onEnter:function(){S.jam=false;S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='jam'&&a.unitId===ids.aAwacs&&a.x===8&&a.y===28},
      why:'请选择「预警机」→ 点「干扰 1K」→ 点击我方高亮区中心 (8,28)',
      onSuccess:function(){tutGoto(Tut.idx.endTurn3)}},
    {key:'endTurn3',kind:'act',title:'结束回合',ui:['gEnd'],
      text:'干扰已部署，还剩 1K。点上方「结束回合」；对手会用侦察机扫描我方这一带，看看干扰是否生效。',
      match:function(a){return a.type==='endTurn'},
      why:'请点击上方「结束回合」',
      onSuccess:function(){Tut.afterB=function(){tutGoto(Tut.idx.awacsJamDone)};Tut.bQueue=[{type:'recon',unitId:ids.bRecon,x:8,y:28,dir:'H'}]}},
    {key:'awacsJamDone',kind:'info',title:'干扰生效',btn:'继续',
      html:'<p>对手的普通侦察扫过了你布置干扰的 3×3 区域：区域内它攻击过的格子会显示为「未命中」<b>蓝色圆点</b>，<b>不会提示受到干扰</b>——对手无法得知你用了干扰。</p>'+
        '<ul class="tut-list"><li>干扰只持续到本次敌方回合结束；</li><li>区域外的侦察照常；干扰不会阻止敌方预警机触发；</li><li>若对手使用高级侦察，会提示「部分区域受干扰，结果不完整」。</li></ul>'+
        '<div class="tut-legend">接下来用预警机做一次「静默基础侦察」：它不会被敌方预警机发现。</div>',
      onNext:function(){tutGoto(Tut.idx.awacsRecon)}},
    {key:'awacsRecon',kind:'act',title:'预警机：静默基础侦察（2K）',unitKey:'awacs',tab:'enemy',ui:['gUnits','aScout','aDir'],
      hl:{enemy:[[22,30]]},
 text:'① 选择「预警机」；② 点「侦察 2K」（方向保持横）；③ 点击敌方高亮格 (22,30)——敌方预警区的中心。在这张 26×36 小图上，预警机做 7 整行 / 5 整列的基础侦察（基础侦察范围随地图大小缩放），花 2K，且不会被敌方预警机发现。'+tutTapHint(),
      onEnter:function(){S.jam=false;S.dir='H';S.scout='basic'},
      match:function(a){return a.type==='recon'&&a.unitId===ids.aAwacs&&a.mode==='basic'&&a.x===22&&a.y===30&&a.dir==='H'},
      why:'请选择「预警机」→ 点「侦察 2K」→ 点击敌方高亮格 (22,30)',
      onSuccess:function(){Tut.afterB=function(){tutGoto(Tut.idx.awacsReconDone)};Tut.bQueue=[]}},
    {key:'awacsReconDone',kind:'info',title:'静默侦察完成',btn:'继续',
      html:'<p>你的预警机完成了基础侦察；日志提示<b>敌方预警机不会察觉本次侦察</b>。</p>'+
        '<p>如果用普通侦察机扫进敌方预警区，对手就会获得预警反击机会——接下来就让你体验一次。</p>',
      onNext:function(){tutGoto(Tut.idx.awacsEndTurn)}},
    {key:'awacsEndTurn',kind:'act',title:'结束回合',ui:['gEnd'],
      text:'本回合 2K 已用完。点「结束回合」，让对手行动；对手这一回合会派侦察机来扫描我方预警机附近。',
      match:function(a){return a.type==='endTurn'},
      why:'请点击上方「结束回合」',
      onSuccess:function(){Tut.bQueue=[{type:'recon',unitId:ids.bRecon,x:22,y:10,dir:'H'}];tutGoto(Tut.idx.awacsReact)}},
    {key:'awacsReact',kind:'awacsReact',title:'预警反击',ui:[],hl:{enemy:[[10,31]]},
 text:'敌方侦察进入了预警区！对手回合结束后会弹出提示：选「用战斗机反击」→ 点击敌方高亮格 (10,31)（击毁对手侦察机）。反击免费；该战斗机本回合不能行动；我方预警反击随后冷却 1 个敌方回合（多架预警机共享）。',
      match:function(a){return a.type==='awacs'&&a.counter===true&&a.fighterId===ids.aFighter&&a.x===10&&a.y===31},
      why:'请用战斗机反击，并点击敌方高亮格 (10,31)',
      onSuccess:function(){tutGoto(Tut.idx.finalStrat)}},
    {key:'finalStrat',kind:'act',title:'击毁最后的攻击机，获胜！',unitKey:'strat',tab:'enemy',ui:['gUnits'],
      hl:{enemy:tutStrat(12,14)},
      text:'预警反击用掉的战斗机本回合不能行动；用战略轰炸机完成最后一击：① 选择「战略轰炸机」；② 点击敌方高亮区域中心 (12,14)。轰炸机、战斗机、战略轰炸机是对方的全部攻击机——把它们全部击毁，你就赢了！'+tutTapHint(),
      onEnter:function(){S.dir='H'},
      match:function(a){return a.type==='attack'&&a.unitId===ids.aStrat&&a.x===12&&a.y===14},
      why:'请选择「战略轰炸机」，再点击敌方高亮区域中心 (12,14)',
      onSuccess:function(){}}
  ];
  tutLocalizeSteps(arr);
  Tut.steps=arr;Tut.idx={};arr.forEach(function(s,i){Tut.idx[s.key]=i});
}
function tutRosterConfirm(){
  if(!(S.mode==='tutorial'&&Tut.active&&Tut.phase==='roster'))return;
  var want=TUT_ROSTER_TARGET,ok=true;
  Object.keys(want).forEach(function(k){if((S.counts[k]||0)!==want[k])ok=false});
  Object.keys(S.counts).forEach(function(k){if(S.counts[k]&&want[k]!==S.counts[k])ok=false});
  if(!ok){toast(tutTr('toast.rosterAddReconGoal','请按提示把侦察机加到 2 架'));return}
  var lg=BG.rosterLegal(S.counts,S.size.c,S.size.r);
  if(!lg.ok){toast(lg.errors[0]);return}
  tutStartPlacement();
}
function tutStartPlacement(){
  if(!(S.mode==='tutorial'&&Tut.active))return;
  Tut.phase='place';
  S.size={c:26,r:36};dims(26,36);
  Tut.targets=TUT_PLACE_TARGETS.map(function(t){
    var cells=BG.makeUnit('tt',t.key,t.rot,t.ax,t.ay).cells.map(function(c){return {x:c.x,y:c.y}});
    return {key:t.key,ax:t.ax,ay:t.ay,rot:t.rot,cells:cells};
  });
  startPlacement();
}
function tutRenderPlaceTip(){
  var el=$('tutPlaceTip');if(!el)return;
  if(!(S.mode==='tutorial'&&Tut.active&&Tut.phase==='place')){el.classList.add('hidden');return}
  el.classList.remove('hidden');
  $('tutPStep').textContent=tutTr('ui.placeTitle','布阵教学');
  var left=placeTotal();
  var txt=tutTr('place.tip.general','任选一个剩余单位，放到棋盘上对应的高亮位置（同色半透明形状）；可点右侧列表 / 「选择单位」换机，可「撤销」、右键已放置单位取消（手机：「选择单位」→「取消放置」）。全部放好后点「确认」。');
  if(S.place.selKey&&left)txt=tutTrf('place.tip.selected','已选「{unit}」：点棋盘上对应的高亮位置放置。',{unit:TT(BG.UNITS[S.place.selKey].name)})+txt;
  if(!left)txt=tutTr('place.tip.done','8 个单位已按目标位置放好！点「确认」进入固定对局战斗教学。');
  $('tutPText').textContent=txt;
}
function tutPlacementConfirm(){
  if(!(S.mode==='tutorial'&&Tut.active&&Tut.phase==='place'))return;
  if(placeTotal()){toast(tutTr('toast.placeSomeLeft','还有单位没放'));return}
  var ok=Tut.targets.every(function(t){return S.game.players.A.board.units.some(function(u){return u.key===t.key&&u.ax===t.ax&&u.ay===t.ay&&u.rot===t.rot})});
  if(!ok){toast(tutTr('toast.placeAll','请按高亮位置放置所有单位'));return}
  tutStartCombat();
}
function tutStartCombat(){
  if(!(S.mode==='tutorial'&&Tut.active))return;
  Tut.phase='combat';stopPlaceTimer();closePlacePanel();
  var pt=$('tutPlaceTip');if(pt)pt.classList.add('hidden');
  var g=S.game;
  function put(pid,key,rot,x,y){var r=g.place(pid,key,rot,x,y);if(!r.ok)throw new Error('tutorial place '+key);return r.unit}
  function aid(key,ax,ay){var u=g.players.A.board.units.filter(function(z){return z.key===key&&z.ax===ax&&z.ay===ay})[0];if(!u)throw new Error('missing tutorial unit '+key);return u.id}
  var ids={};
  ids.aBomber=aid('bomber',4,28);ids.aFighter=aid('fighter',9,28);ids.aRecon=aid('recon',17,28);ids.aStrat=aid('strat',7,19);ids.aMissile=aid('missile',1,24);ids.aDecoy=aid('decoy',22,31);ids.aAwacs=aid('awacs',22,10);
  ids.bBomber=put('B','bomber',0,6,7).id;ids.bFighter=put('B','fighter',0,17,8).id;ids.bStrat=put('B','strat',0,12,14).id;ids.bRecon=put('B','recon',0,10,32).id;ids.bDecoy=put('B','decoy',0,22,11).id;ids.bAwacs=put('B','awacs',0,22,30).id;
  g.start();
  g.players.A.k=2;g.players.B.k=2;
  g.players.A.board.byId(ids.aStrat).prep=0;
  g.players.B.board.byId(ids.bStrat).prep=0;
  g.addLog(tutTr('log.start','教学关卡开始：固定对局，请按屏幕上方提示操作'),'info');
  S.game=g;S.view=g.viewFor('A');Tut.ids=ids;Tut.active=true;Tut.done=false;Tut.bQueue=[];Tut.afterB=null;Tut.step=0;
  Tut.transportCells=BG.makeUnit('tp','transport',0,18,18).cells.map(function(c){return [c.x,c.y]});
  Tut.aStratCells=BG.makeUnit('g','strat',0,7,19).cells.map(function(c){return [c.x,c.y]});
  Tut.jamCells=[];for(var jy=27;jy<=29;jy++)for(var jx=7;jx<=9;jx++)Tut.jamCells.push([jx,jy]);
  tutBuildSteps();
  show('game');sync();tutGoto(0);
}
function tutStart(){
  if(S.mode==='tutorial'&&Tut.active&&!Tut.done)return;
  stopRosterTimer();stopPlaceTimer();stopTurnTimer();hideOverlay();
  S.mode='tutorial';S.role=null;S.custom=false;S.oppName='';S.over=false;S.reported=false;S.sel=null;S.preview=null;S.hover=null;S.repair=false;S.move=false;S.jam=false;S.awacsMode=null;S.awacsTarget=null;S.awacsModal=false;S.counterNeed=0;S.counterPick=[];S.counterWait=false;S.tp=null;S.tpPrompted=false;S.tab='own';S.dir='H';S.scout='basic';S.zoom=1;
  S.size={c:26,r:36};dims(26,36);
  S.rTarget='player';S.counts=Object.assign({},TUT_ROSTER_START);S.aiCounts=Object.assign({},BG.CLASSIC);
  Tut.active=true;Tut.done=false;Tut.phase='roster';Tut.targets=[];Tut.step=0;Tut.steps=[];Tut.ids={};Tut.bQueue=[];Tut.afterB=null;Tut.returnTo='home';
  show('roster');renderRoster();
}
function tutExit(){
  hideOverlay();
  tutClearHL();
  var tip=$('tutTip');if(tip)tip.classList.add('hidden');
  var rt=$('tutRosterTip');if(rt)rt.classList.add('hidden');
  var pt=$('tutPlaceTip');if(pt)pt.classList.add('hidden');
  closePlacePanel();
  S.mode=null;S.role=null;S.game=null;S.view=null;S.over=false;S.reported=false;S.sel=null;S.preview=null;S.hover=null;S.move=false;S.repair=false;S.jam=false;S.awacsMode=null;S.awacsTarget=null;S.awacsModal=false;S.counterNeed=0;S.counterPick=[];S.counterWait=false;S.tp=null;S.tpPrompted=false;S.oppName='';S.custom=false;
  Tut.active=false;Tut.done=false;Tut.phase=null;Tut.targets=[];Tut.bQueue=[];Tut.afterB=null;
  S.counts=Object.assign({},BG.CLASSIC);S.aiCounts=Object.assign({},BG.CLASSIC);S.aiScored=true;S.rTarget='player';
  show('home');
  renderUserBar();
}
$('bTutorial').onclick=tutStart;
$('tutExit').onclick=tutExit;
$('tutRExit').onclick=tutExit;
$('tutPExit').onclick=tutExit;
