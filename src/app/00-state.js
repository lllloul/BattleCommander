/* ===== src/app/00-state.js · 状态 S、主题表、设备识别、DOM 与通用小工具 ===== */
(function(){
'use strict';
// 桌面版的网页资源从本地 app.asar 加载；/api 请求转发到网页版同一个服务器。
// 只有 preload 暴露了合法 apiBase 时才启用，网页版和普通 standalone 不受影响。
(function(){
  var d=window.BattleDesktop;
  if(!d||!d.apiBase)return;
  var base=String(d.apiBase).replace(/\/+$/,'');
  if(!/^https?:\/\//.test(base))return;
  var nativeFetch=window.fetch.bind(window);
  window.fetch=function(input,init){
    if(typeof input==='string'&&input.charAt(0)==='/'&&input.charAt(1)!=='/')input=base+input;
    return nativeFetch(input,init);
  };
  try{
    if(navigator.sendBeacon){
      var nativeBeacon=navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon=function(url,data){
        if(typeof url==='string'&&url.charAt(0)==='/'&&url.charAt(1)!=='/')url=base+url;
        return nativeBeacon(url,data);
      };
    }
  }catch(e){}
})();
var BG=window.BG;
var COLS=26,ROWS=36;
var $=function(id){return document.getElementById(id)};
var DEFAULT_PREFS={aiWait:false,lang:'zh-Hans',theme:'default',volume:70,allowInvite:true,mapLineups:{},mapAiLineups:{}};
var THEMES=[
  {id:'default',name:'经典军绿（默认）',bg:'#0a0f0a',gold:'#e0a83c',panel:'#101710'},
  {id:'ocean',name:'深海蓝',bg:'#06101c',gold:'#5bc9ee',panel:'#0c1a2b'},
  {id:'violet',name:'暗夜紫',bg:'#100a1c',gold:'#d9a3ff',panel:'#1a112c'},
  {id:'ember',name:'熔岩橙',bg:'#140c08',gold:'#ff9f4a',panel:'#1f130d'},
  {id:'crimson',name:'赤焰红',bg:'#160a0c',gold:'#ff8a7a',panel:'#241013'}
];
var S={mode:null,role:null,game:null,view:null,level:'normal',size:{c:26,r:36},counts:Object.assign({},BG.CLASSIC),aiCounts:Object.assign({},BG.CLASSIC),rTarget:'player',aiScored:true,aiLevel:'normal',custom:false,customBudget:450,customLevel:'normal',setup:null,turnKey:'',turnDeadline:0,prefs:Object.assign({},DEFAULT_PREFS),aiDelayOverride:null,presence:{state:'idle',room:''},
  sel:null,dir:'H',scout:'basic',repair:false,suicide:false,counterNeed:0,counterPick:[],hover:null,preview:null,jam:false,awacsMode:null,awacsTarget:null,awacsModal:false,
  place:{queue:[],idx:0,rot:0},placePreview:null,tab:'own',over:false,guestLayout:null,hostPlaced:false,zoom:1,guestHere:false,counterWait:false,cancelMatch:false,turnSeen:'',reviewTab:'board',move:false,user:null,userPw:'',oppName:'',reported:false,lobbyBase:'',tp:null,tpPrompted:false,hostTerrainOptions:null,randomMatchActive:false,randomMatchMyOptions:null,randomMatchFinalOptions:null,guestRandomMatchOptions:null,randomMatchOptionsSent:false};
var Net={id:'p'+Math.random().toString(36).slice(2,9),room:null,role:null,since:0,started:false,matchId:'',lan:false,base:'',lanInfo:null,lanHosting:false,lanFailures:0,loopGen:0};
var IS_PHONE=(function(){try{
  var ua=navigator.userAgent||'';
  if(/Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony|Windows Phone|MicroMessenger/i.test(ua))return true;
  var coarse=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;
  return !!(coarse&&(navigator.maxTouchPoints||0)>0&&Math.min(screen.width||9999,screen.height||9999)<=820);
}catch(e){return false}})();

function toast(t){var e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove('on')},2200);try{if(typeof Sfx!=='undefined'&&Sfx.play&&/(不可|不能|不足|超过|至少|请先|请按|错误|失败|正在|没有|无法|未|需|休整|无效|请选择|请放)/.test(String(t)))Sfx.play('error')}catch(e2){}}
var prevScreen=null;
function hideGameBars(){['bar2','bar3','pbar','tpTip'].forEach(function(k){var e=$(k);if(e){e.classList.add('hidden');e.innerHTML=''}})}
function clearGamePrompts(){
  // 清掉对局中的临时选择/弹窗状态：反击选格、预警机反击、运输机放置、手机预览等。
  // 用于投降、结算、退出对局、离开画面，防止全局底部条（反击/预览）残留到结算/主页。
  S.counterNeed=0;S.counterPick=[];S.counterWait=false;
  S.awacsTarget=null;S.awacsModal=false;
  S.tp=null;S.tpPrompted=false;
  if(typeof closeUnitPanel==='function')closeUnitPanel();
  S.preview=null;S.sel=null;S.hover=null;S.repair=false;S.suicide=false;S.move=false;S.jam=false;S.awacsMode=null;
  hideGameBars();
}
function show(id){var prev=prevScreen;prevScreen=id;['login','home','setup','guide','settings','lobby','roster','place','game','review','admin'].forEach(function(k){$(k).classList.toggle('hidden',k!==id)});
  if(id!=='game'){['bar2','bar3'].forEach(function(k){var e=$(k);if(e){e.classList.add('hidden');e.innerHTML=''}})}
  if(id!=='place'){var pb0=$('pbar');if(pb0){pb0.classList.add('hidden');pb0.innerHTML=''}}
  if(id!=='game'&&(prev==='game'||prev==='review'))clearGamePrompts();
  if(id!=='roster'&&typeof stopRosterTimer==='function')stopRosterTimer();
  if(id!=='place'&&typeof stopPlaceTimer==='function')stopPlaceTimer();
  if(id!=='game'&&typeof stopTurnTimer==='function')stopTurnTimer();
  if(typeof renderUserBar==='function')renderUserBar();
  if(typeof updateAdminEntry==='function')updateAdminEntry();
  if(typeof syncPresence==='function')syncPresence();
  if(id==='home'&&typeof startOnlineLoop==='function')startOnlineLoop();
  if(id==='settings'&&typeof renderSettings==='function')renderSettings();
  if(typeof Bgm!=='undefined'&&Bgm.onScreen){try{Bgm.onScreen(id)}catch(e){}}
  if(prev&&prev!==id){try{if(id==='login')Sfx.play('logout');else if(id==='game')Sfx.play('start');else if(id==='home')Sfx.play('close');else Sfx.play('open')}catch(e){}}
}
function isMobile(){return window.innerWidth<=900}
function fmt(n){return Math.round(n*1000)/1000}
function dims(c,r){COLS=c||26;ROWS=r||36}
// 3.24：BG.inB 用的是引擎闭包里的 26×36 基准尺寸，大图（39×54 / 52×72 / 自定义）之外会被误判为越界。
// 界面层一律用当前地图的 COLS/ROWS（startPlacement / renderGame 的 dims() 已同步）。
function inBoard(x,y){return x>=0&&x<COLS&&y>=0&&y<ROWS}
function sizeText(){return S.size.c+' × '+S.size.r}
