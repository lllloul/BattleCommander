/* ===== src/app/16-bootstrap.js · 窗口 __DBG 调试接口、初始化、?demo=game 演示入口 ===== */
window.__DBG={S:S,Net:Net,sync:sync,show:show,renderRoster:renderRoster,renderSettings:renderSettings,applyTheme:applyTheme,THEMES:THEMES,DEFAULT_PREFS:DEFAULT_PREFS,I18N:window.I18N,gameOver:gameOver,sendTransport:sendTransport,FX:FX,Sfx:Sfx,Bgm:Bgm,doTarget:doTarget,preview:preview,renderGame:renderGame,AI_POINTS:AI_POINTS,Store:Store,startRoster:startRoster,startPlacement:startPlacement,resetLegalRoster:resetLegalRoster,autoFillRemaining:autoFillRemaining,reportText:reportText,copyReport:copyReport,fullLogEntries:fullLogEntries,humanAct:humanAct,finishCounter:finishCounter,pick:pick,placeAt:placeAt,selectPlane:selectPlane,cancelPlaced:cancelPlaced,placeInfo:function(){return {remaining:Object.assign({},S.place.remaining),order:S.place.order.slice(),placed:placeCount(),left:placeTotal(),board:S.game&&S.game.players&&S.game.players.A?S.game.players.A.board.units.length:0}},aiDelayMs:aiDelayMs,setAiDelay:function(ms){S.aiDelayOverride=(ms==null?null:ms)},tutStart:tutStart,tutExit:tutExit,tutGoto:tutGoto,tutStartPlacement:tutStartPlacement,tutStartCombat:tutStartCombat,Tut:Tut,tutState:function(){return {active:Tut.active,step:Tut.step,key:Tut.steps[Tut.step]&&Tut.steps[Tut.step].key,done:Tut.done,total:Tut.steps.length,phase:Tut.phase}},setTimers:function(r,p,t){ROSTER_MS=r;PLACE_MS=p;if(t)TURN_MS=t;timerOverride=true},device:function(){return {phone:IS_PHONE,mobile:isMobile(),roster:ROSTER_MS,place:PLACE_MS,turn:TURN_MS,aiWait:!!(S.prefs&&S.prefs.aiWait)}}};
window.__DBG.Social=window.BPSocial||null;
S.level=S.level||'normal';
applyDevice(IS_PHONE);
if(window.I18N&&I18N.init)I18N.init();
applyTheme('default');
try{Sfx.setVolume(DEFAULT_PREFS.volume)}catch(e){}
if(Store.online){fetch('/api/device').then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.mobile)applyDevice(true)}).catch(function(){})}
initLogin();
(function(){var q=new URLSearchParams(location.search),d=q.get('demo');if(!d)return;S.user={name:'测试',uid:0,aiPoints:0,ai:{games:0,wins:0},pvp:{games:0,wins:0},prefs:{aiWait:false}};applyUserPrefs(S.user);S.mode='ai';S.aiScored=true;S.aiLevel='normal';if(d==='game'){startPlacement();randomPlace();S.game.autoPlace('B');S.game.start();S.view=S.game.viewFor('A');show('game');sync();maybeAI()}else startRoster('ai')})();
})();
