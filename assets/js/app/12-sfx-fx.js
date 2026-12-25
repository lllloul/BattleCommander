'use strict';
/* ===== src/app/12-sfx-fx.js · Sfx 音效、FX 扫描/命中/反击动画、屏幕震动/闪光 ===== */
/* ---------- 音效与动画 ---------- */
(function(){var el=document.createElement('div');el.id='flash';document.body.appendChild(el)})();
var Sfx={
  ctx:null,master:null,volume:70,lastVol:70,muted:false,
  init:function(){
    try{
      if(!this.ctx){var AC=window.AudioContext||window.webkitAudioContext;if(AC)this.ctx=new AC()}
      if(this.ctx&&!this.master){this.master=this.ctx.createGain();this.master.gain.value=Math.max(0,Math.min(1,this.volume/100));this.master.connect(this.ctx.destination)}
      if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()
    }catch(e){}
  },
  setVolume:function(v){
    v=Math.max(0,Math.min(100,Math.round(Number(v)||0)));this.volume=v;this.muted=(v<=0);
    if(v>0)this.lastVol=v;
    try{if(this.master)this.master.gain.value=v/100}catch(e){}
    this.updateBtn();
  },
  beep:function(freq,dur,type,vol,slideTo,delay,opts){
    if(!this.ctx||this.volume<=0)return;var ctx=this.ctx,t0=ctx.currentTime+(delay||0);opts=opts||{};
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(Math.max(20,freq),t0);
    if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t0+dur);
    if(opts.detune)o.detune.setValueAtTime(opts.detune,t0);
    var a=Math.min(dur*.4,opts.attack==null?.006:opts.attack),v=Math.max(.0001,vol||.05);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v,t0+Math.max(.002,a));
    g.gain.exponentialRampToValueAtTime(.0001,t0+Math.max(dur,.03));
    var node=o;
    if(opts.lowpass){var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=opts.lowpass;o.connect(f);node=f}
    node.connect(g);g.connect(this.master||ctx.destination);o.start(t0);o.stop(t0+dur+.04);
  },
  noise:function(dur,vol,cut,delay,ftype,q){
    if(!this.ctx||this.volume<=0)return;var ctx=this.ctx,t0=ctx.currentTime+(delay||0);
    var n=Math.max(1,Math.floor(ctx.sampleRate*dur)),buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);
    for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.6);
    var src=ctx.createBufferSource();src.buffer=buf;
    var f=ctx.createBiquadFilter();f.type=ftype||'lowpass';f.frequency.value=cut||1000;if(q)f.Q.value=q;
    var g=ctx.createGain();g.gain.setValueAtTime(Math.max(.0001,vol||.1),t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    src.connect(f);f.connect(g);g.connect(this.master||ctx.destination);src.start(t0);
  },
  chord:function(freqs,dur,type,vol,delay){var self=this;(freqs||[]).forEach(function(f,i){self.beep(f,dur,type||'sine',(vol||.05)*(i===0?1:.72),null,(delay||0)+i*.006)})},
  seq:function(notes,step,type,vol,delay){var self=this;(notes||[]).forEach(function(f,i){if(f)self.beep(f,step*.86,type||'sine',vol||.055,null,(delay||0)+i*step)})},
  reconTelegraph:function(){
    // v3.22：Morse R（· – ·）720 Hz 电报键控音；采样加载失败时也保持电报声。
    this.beep(720,.055,'sine',.055,null,0,{lowpass:2600,attack:.003});
    this.beep(720,.165,'sine',.055,null,.12,{lowpass:2600,attack:.003});
    this.beep(720,.055,'sine',.055,null,.36,{lowpass:2600,attack:.003});
    this.noise(.035,.024,3200,0,'bandpass',1.5);
  },
  play:function(name){
    if(this.volume<=0)return;
    // v3.16：真实采样音效优先（爆炸/扫描/按钮点击）；加载失败再退回原合成音
    if(this.trySample(name))return;
    this.init();if(!this.ctx)return;
    var s=this;
    switch(name){
      case 'click':s.beep(1250,.018,'triangle',.022);s.beep(420,.026,'square',.011,null,.005);break;
      case 'tick':s.beep(900,.025,'square',.02);break;
      case 'select':s.beep(740,.055,'sine',.04);s.beep(980,.06,'sine',.035,null,.055);break;
      case 'preview':s.beep(560,.035,'triangle',.03);break;
      case 'place':s.beep(150,.09,'sine',.075,90);s.noise(.06,.035,900);s.beep(780,.035,'square',.028,null,.01);break;
      case 'undo':s.beep(520,.09,'sine',.04,300);break;
      case 'rotate':s.beep(600,.06,'square',.03,940);s.beep(880,.04,'triangle',.025,null,.055);break;
      case 'shuffle':s.seq([520,700,620,860],.055,'triangle',.032);s.noise(.12,.025,2400,0,'highpass');break;
      case 'reset':s.beep(700,.12,'sine',.045,360);s.beep(340,.14,'sine',.04,220,null,.1);break;
      case 'confirm':s.beep(560,.07,'sine',.045);s.beep(840,.09,'sine',.045,null,.07);s.beep(1120,.1,'sine',.035,null,.14);break;
      case 'open':s.beep(480,.06,'triangle',.032);s.beep(760,.08,'triangle',.032,null,.055);break;
      case 'close':s.beep(760,.055,'triangle',.03);s.beep(480,.075,'triangle',.03,null,.05);break;
      case 'save':s.beep(880,.07,'sine',.04);s.beep(1175,.09,'sine',.035,null,.075);break;
      case 'toggle':s.beep(820,.04,'triangle',.035);s.beep(1040,.05,'triangle',.03,null,.045);break;
      case 'error':s.beep(185,.085,'square',.045,160,0,{lowpass:900});s.beep(150,.11,'square',.04,130,.11,{lowpass:800});break;
      case 'turn':s.beep(880,.12,'sine',.055);s.beep(1320,.1,'sine',.022,null,.005);s.beep(660,.14,'triangle',.045,null,.13);s.beep(990,.15,'sine',.028,null,.14);break;
      case 'turnEnd':s.beep(420,.07,'triangle',.035,300);break;
      case 'attack':s.noise(.42,.12,520,0,'lowpass');s.beep(115,.36,'sawtooth',.105,36,0,{lowpass:850});s.noise(.11,.055,2200,0,'highpass');s.beep(58,.25,'sine',.10,32,.03);break;
      case 'incoming':s.beep(520,.13,'square',.045);s.beep(660,.13,'square',.045,null,.14);s.noise(.26,.065,650,.02);s.beep(70,.3,'sawtooth',.085,35,.02,{lowpass:500});break;
      case 'recon':s.reconTelegraph();break;
      case 'counter':s.beep(260,.22,'square',.06,620);s.noise(.13,.05,1500);s.beep(900,.08,'sawtooth',.028,1400,.08,{lowpass:2200});break;
      case 'transport':s.beep(82,.42,'sawtooth',.05,126,0,{lowpass:420});s.beep(660,.12,'sine',.05);s.beep(990,.14,'sine',.05,null,.13);s.noise(.2,.02,500);break;
      case 'win':[523,659,784,1047,1319].forEach(function(f,i){s.beep(f,.22,i===4?'sine':'triangle',.058,null,i*.12);s.beep(f*2,.14,'sine',.018,null,i*.12)});s.noise(.45,.022,5000,0,'highpass');break;
      case 'lose':[392,311,262,196].forEach(function(f,i){s.beep(f,.25,'triangle',.058,null,i*.16);s.beep(f/2,.3,'sine',.035,null,i*.16)});s.noise(.3,.025,500,0);break;
      case 'missile':s.beep(1700,.28,'sawtooth',.04,260,0,{lowpass:3000});s.noise(.38,.11,700,.26);s.beep(80,.34,'sawtooth',.10,34,.27,{lowpass:600});break;
      case 'repair':s.beep(480,.075,'triangle',.04);s.beep(720,.08,'triangle',.04,null,.085);s.beep(960,.12,'sine',.035,null,.17);s.noise(.09,.022,1800,.05,'bandpass',2);break;
      case 'move':s.noise(.19,.045,900,0,'bandpass',1.5);s.beep(310,.17,'sine',.035,430);break;
      case 'speedup':s.beep(150,.32,'sawtooth',.055,560,0,{lowpass:1300});s.noise(.26,.035,1200,.02,'bandpass',1.2);break;
      case 'jam':for(var j=0;j<4;j++)s.beep(92+j*6,.055,'square',.05,70,.02+j*.09,{lowpass:800});s.noise(.34,.04,1200,0,'bandpass',3);break;
      case 'awacs':s.beep(1180,.12,'sine',.05);s.beep(1180,.12,'sine',.025,null,.2);s.noise(.08,.015,3000,0,'highpass');break;
      case 'react':s.beep(980,.08,'square',.045);s.beep(1180,.09,'square',.045,null,.1);s.beep(980,.09,'square',.04,null,.2);break;
      case 'alert':s.beep(920,.1,'square',.055);s.beep(640,.1,'square',.055,null,.13);s.beep(920,.11,'square',.06,null,.27);s.beep(640,.13,'square',.055,null,.4);s.noise(.22,.05,650,.02);break;
      case 'message':s.beep(660,.08,'sine',.04);s.beep(880,.1,'sine',.035,null,.08);break;
      case 'test':s.beep(523,.16,'triangle',.055);s.beep(659,.16,'triangle',.055,null,.11);s.beep(784,.18,'triangle',.055,null,.22);s.beep(1047,.3,'sine',.045,null,.33);s.noise(.3,.022,4200,0,'highpass');break;
      case 'logout':s.beep(720,.12,'triangle',.04,480);s.beep(360,.18,'sine',.04,null,.12);break;
      case 'start':s.seq([440,554,659,880],.1,'triangle',.045);s.noise(.22,.025,1800,0,'highpass');break;
      default:s.beep(600,.04,'square',.03);
    }
  },
  samples:{
    attack:['assets/audio/explosion-1.ogg?v=323','assets/audio/explosion-2.ogg?v=323','assets/audio/explosion-3.ogg?v=323'],
    recon:['assets/audio/recon-telegraph.ogg?v=323'],
    reconAdv:['assets/audio/recon-adv.ogg?v=323'],
    reconHit:['assets/audio/recon-hit.ogg?v=323'],
    click:['assets/audio/click-1.ogg?v=323','assets/audio/click-2.ogg?v=323'],
    airRaid:['assets/audio/air-raid.ogg?v=3345'],
    repair:['assets/audio/gear-clank.ogg?v=323'],
    speedup:['assets/audio/windup.ogg?v=323'],
    move:['assets/audio/tractor.ogg?v=323'],
    balloon:['assets/audio/balloon-explosion.ogg?v=323'],
    jam:['assets/audio/current-jam.ogg?v=323'],
    awacsCounter:['assets/audio/awacs-counter.ogg?v=323'],
    stratAttack:['assets/audio/strat-attack.ogg?v=323']
  },
  // v3.23：所有采样音效统一使用同一峰值（-1.5 dBFS）与同一采样增益；
  // 音量只由设置里的「音效音量」滑块（this.volume）统一控制。
  sampleGain:0.80,
  trySample:function(name){
    var list=this.samples&&this.samples[name];
    if(!list||!list.length||(this._noSample&&this._noSample[name]))return false;
    var src=list[Math.floor(Math.random()*list.length)];
    var self=this;
    try{
      var a=new Audio(window.bcAudioSource(src));a.preload='auto';
      a.addEventListener('error',function(){
        try{self._playing=(self._playing||[]).filter(function(x){return x!==a})}catch(e){}
        self._noSample=self._noSample||{};self._noSample[name]=true;
        self._fallback(name);
      },{once:true});
      a.volume=Math.max(0,Math.min(1,(this.volume/100)*this.sampleGain));
      var p=a.play();if(p&&p.catch)p.catch(function(){});
      this._playing=this._playing||[];this._playing.push(a);
      if(this._playing.length>12)this._playing.shift();
      return true;
    }catch(e){return false}
  },
  _fallback:function(name){
    // 采样不可用时退回原合成音（如离线 standalone 未带 assets/audio）
    try{
      this.init();if(!this.ctx||this.volume<=0)return;
      if(name==='click'){this.beep(1250,.018,'triangle',.022);this.beep(420,.026,'square',.011,null,.005)}
      else if(name==='attack'){this.noise(.42,.12,520,0,'lowpass');this.beep(115,.36,'sawtooth',.105,36,0,{lowpass:850});this.noise(.11,.055,2200,0,'highpass');this.beep(58,.25,'sine',.10,32,.03)}
      else if(name==='recon'){this.reconTelegraph()}
      else if(name==='reconAdv'){this.reconTelegraph()}
      else if(name==='reconHit'){this.reconTelegraph();this.noise(.45,.04,1800,0,'bandpass',2)}
      else if(name==='airRaid'){this.beep(440,.7,'triangle',.05,730,0,{lowpass:2200});this.beep(730,.7,'triangle',.05,440,.75,{lowpass:2200});this.beep(440,.5,'triangle',.05,700,1.5,{lowpass:2200})}
      else if(name==='balloon'||name==='stratAttack'||name==='awacsCounter'){this.noise(.42,.12,520,0,'lowpass');this.beep(115,.36,'sawtooth',.105,36,0,{lowpass:850});this.noise(.11,.055,2200,0,'highpass');this.beep(58,.25,'sine',.10,32,.03)}
      else if(name==='repair'||name==='speedup'||name==='move'||name==='jam'){this.play(name)}
    }catch(e){}
  },
  warmSamples:function(){
    if(this._warm)return;this._warm=true;
    try{
      var list=[];for(var k in this.samples){list=list.concat(this.samples[k])}
      for(var i=0;i<list.length;i++){try{var a=new Audio(window.bcAudioSource(list[i]));a.preload='auto';if(a.load)a.load()}catch(e){}}
    }catch(e){}
  },
  toggle:function(){
    var v=this.volume>0?0:(this.lastVol||70);
    this.setVolume(v);try{localStorage.setItem('bp_snd',v>0?'1':'0')}catch(e){}
    if(S.prefs){S.prefs.volume=v;if(S.user&&S.user.prefs)S.user.prefs.volume=v;try{Store.setPrefs({volume:v}).catch(function(){})}catch(e){}}
    this.updateBtn();if(v>0)this.play('toggle');
  },
  updateBtn:function(){var b=$('sndBtn');if(b)b.textContent='音效:'+(this.volume>0?'开':'关')}
};

/* v3.23：从新的对局日志里播放“结果型”音效（双方都能听见）。
   view.log 每人只拿到自己的最近 40 条；用前后日志的最大后缀/前缀重叠找新增项。
   只负责导弹警报、防空气球爆炸、预警机反击（其余音效由玩家的本地操作触发）。 */
var _sfxLogPrev=null;
function sfxFromViewLog(v){
  if(!v||!v.log)return;
  function sig(e){return (e&&e.kind||'')+'\u0001'+(e&&e.text||'')}
  var cur=v.log.map(sig);
  if(_sfxLogPrev===null){_sfxLogPrev=cur;return}
  var prev=_sfxLogPrev,max=Math.min(prev.length,cur.length),k=0;
  for(var n=max;n>=1;n--){
    var ok=true;
    for(var j=0;j<n;j++)if(prev[prev.length-n+j]!==cur[j]){ok=false;break}
    if(ok){k=n;break}
  }
  var fresh=k?cur.slice(k):[];
  _sfxLogPrev=cur;
  if(!fresh.length)return;
  var events={missile:false,balloon:false,awacs:false};
  for(var i=0;i<fresh.length;i++){
    var line=fresh[i],text=line.split('\u0001')[1]||'',kind=line.split('\u0001')[0]||'';
    if(kind==='missile'&&text.indexOf('防空导弹拦截')>=0)events.missile=true;
    if(text.indexOf('防空气球')>=0&&(text.indexOf('被击破')>=0||text.indexOf('反击')>=0))events.balloon=true;
    if(kind==='counter'&&(text.indexOf('预警机引导战斗机反击')>=0||text.indexOf('对方战斗机反击')>=0))events.awacs=true;
  }
  if(events.missile)Sfx.play('airRaid');
  if(events.balloon)Sfx.play('balloon');
  if(events.awacs)Sfx.play('awacsCounter');
}
var FX={
  list:[],raf:null,
  reduce:(function(){try{return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return false}})(),
  add:function(type,cells,board,dur){
  if(this.reduce||!cells||!cells.length)return;
  if(type==='reconAlert')this.lastAlertJitter=null;
  this.list.push({type:type,cells:cells.map(function(c){return [c[0],c[1]]}),board:board,start:performance.now(),dur:dur||700});
    if(!this.raf)this.raf=requestAnimationFrame(FX.tick);
  },
  tick:function(){
    var now=performance.now();
    FX.list=FX.list.filter(function(e){return now-e.start<e.dur});
    if(FX.list.length){renderGame();FX.raf=requestAnimationFrame(FX.tick)}
    else{FX.raf=null;renderGame()}
  },
  draw:function(c,cs,board,now){
    if(!this.list.length)return;
    for(var i=0;i<this.list.length;i++){
      var e=this.list[i];if(e.board!==board)continue;
      var p=(now-e.start)/e.dur;if(p<0||p>1)continue;
      var alpha=1-p;
  if(e.type==='recon'||e.type==='reconAlert'){
  var minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
  e.cells.forEach(function(cl){minx=Math.min(minx,cl[0]);maxx=Math.max(maxx,cl[0]);miny=Math.min(miny,cl[1]);maxy=Math.max(maxy,cl[1])});
  var alertRecon=(e.type==='reconAlert');
  if(alertRecon){
    // 高级侦察发现未受损目标：7×7 扫描框变红 + 抖动（随机/正弦抖动，随进度衰减）
    c.fillStyle='rgba(255,70,60,'+(0.10+0.24*Math.sin(p*Math.PI))+')';
    e.cells.forEach(function(cl){c.fillRect(cl[0]*cs,cl[1]*cs,cs,cs)});
    var amp=cs*0.24*(0.35+0.65*(1-p));
    var jx=Math.sin(now/21)*amp+Math.sin(now/7)*amp*.4;
    var jy=Math.cos(now/17)*amp+Math.cos(now/9)*amp*.4;
    FX.lastAlertJitter={x:Math.round(jx*100)/100,y:Math.round(jy*100)/100,at:now};
    c.save();c.translate(jx,jy);
    // 红色扫描线
    var sw2=minx*cs+(maxx-minx+1)*cs*Math.min(1,p*1.15);
    c.strokeStyle='rgba(255,100,80,'+(0.95*alpha)+')';c.lineWidth=Math.max(2,cs*.14);
    c.beginPath();c.moveTo(sw2,miny*cs);c.lineTo(sw2,(maxy+1)*cs);c.stroke();
    // 红色扫描框（7×7 边界）+ 内层高亮框
    c.strokeStyle='rgba(255,70,60,'+(0.96*alpha)+')';c.lineWidth=Math.max(2.5,cs*.2);
    c.strokeRect(minx*cs+2,miny*cs+2,(maxx-minx+1)*cs-4,(maxy-miny+1)*cs-4);
    c.strokeStyle='rgba(255,205,120,'+(0.62*alpha)+')';c.lineWidth=1;
    c.strokeRect(minx*cs+5,miny*cs+5,(maxx-minx+1)*cs-10,(maxy-miny+1)*cs-10);
    c.restore();
  }else{
    c.fillStyle='rgba(34,224,255,'+(0.08+0.16*Math.sin(p*Math.PI))+')';
    e.cells.forEach(function(cl){c.fillRect(cl[0]*cs,cl[1]*cs,cs,cs)});
    var sw=minx*cs+(maxx-minx+1)*cs*p;
    c.strokeStyle='rgba(34,224,255,'+(0.85*alpha)+')';c.lineWidth=2;
    c.beginPath();c.moveTo(sw,miny*cs);c.lineTo(sw,(maxy+1)*cs);c.stroke();
  }
  }else{
        var fill=(e.type==='hit')?'rgba(255,70,70,':'rgba(255,140,70,';
        var ring=(e.type==='counter')?'rgba(255,120,160,':'rgba(255,150,80,';
        e.cells.forEach(function(cl){
          var cx=cl[0]*cs+cs/2,cy=cl[1]*cs+cs/2;
          c.fillStyle=fill+(0.30*alpha)+')';c.fillRect(cl[0]*cs,cl[1]*cs,cs,cs);
          c.strokeStyle=ring+(0.9*alpha)+')';c.lineWidth=2;
          c.beginPath();c.arc(cx,cy,cs*(0.35+p*1.25),0,7);c.stroke();
        });
      }
    }
  }
};
function screenFlash(){if(FX.reduce)return;var el=$('flash');if(!el)return;el.style.animation='none';void el.offsetWidth;el.style.animation='fxflash .28s ease-out'}
function shakeScreen(){if(FX.reduce)return;var g=$('game');if(!g)return;g.classList.add('shake');setTimeout(function(){g.classList.remove('shake')},240)}
document.addEventListener('pointerdown',function(){Sfx.init();Sfx.warmSamples()},{once:true,capture:true});
document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('button'))Sfx.play('click')});
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest&&e.target.closest('.pw-eye');if(!b)return;
  var wrap=b.closest('.pw-wrap'),inp=wrap&&wrap.querySelector('input');if(!inp)return;
  var show=inp.type==='password';inp.type=show?'text':'password';
  b.textContent=show?TT('隐藏'):TT('显示');
  b.setAttribute('aria-pressed',show?'true':'false');
  b.setAttribute('aria-label',show?TT('隐藏密码'):TT('显示密码'));
  try{inp.focus()}catch(e2){}
});
$('sndBtn').onclick=function(e){e.stopPropagation();Sfx.init();Sfx.toggle()};
Sfx.updateBtn();

/* ===== v3.16 主页/对局背景音乐 Bgm（本机 localStorage 保存开关/音量）；v3.22 对战音乐可选 ===== */
var Bgm={
  audio:null,on:true,volume:55,lastVol:55,_armed:false,_want:false,screen:'login',
  DEFAULT_ON:true,DEFAULT_VOL:55,DEFAULT_BATTLE:'lowalt',battle:'lowalt',_track:null,
  tracks:{
    steel:{src:'assets/audio/bgm-v7.ogg',name:'钢铁苍穹'},
    lowalt:{src:'assets/audio/bgm-lowalt-v4.ogg',name:'低空余电'}
  },
  loadPrefs:function(){
    try{
      var o=localStorage.getItem('bp_bgm_on');this.on=(o===null?true:o==='1');
      var raw=localStorage.getItem('bp_bgm_vol');
      var v=(raw===null||raw==='')?this.DEFAULT_VOL:Number(raw);
      if(!isFinite(v))v=this.DEFAULT_VOL;
      this.volume=Math.max(0,Math.min(100,Math.round(v)));
      if(this.volume>0)this.lastVol=this.volume;
      var bt=localStorage.getItem('bp_bgm_battle');
      this.battle=(bt&&this.tracks[bt])?bt:this.DEFAULT_BATTLE;
    }catch(e){}
    return this;
  },
  savePrefs:function(){try{localStorage.setItem('bp_bgm_on',this.on?'1':'0');localStorage.setItem('bp_bgm_vol',String(this.volume));localStorage.setItem('bp_bgm_battle',this.battle)}catch(e){}},
  battleTrackKey:function(){return (this.screen==='place'||this.screen==='game'||this.screen==='review')?this.battle:'steel';},
  useScreenTrack:function(){
    var key=this.battleTrackKey();
    if(this._track===key)return;
    var t=this.tracks[key]||this.tracks.steel;
    this._track=key;
    if(this.audio){
      try{this.audio.pause();this.audio.currentTime=0;this.audio.src=window.bcAudioSource(t.src);this.audio.load();this.audio.volume=Math.max(0,Math.min(1,this.volume/100))}catch(e){}
    }
  },
  init:function(){
    if(this.audio)return this.audio;
    try{
      var key=this._track||this.battleTrackKey();
      var t=this.tracks[key]||this.tracks.steel;
      var a=new Audio(window.bcAudioSource(t.src));a.loop=true;a.preload='auto';
      a.volume=Math.max(0,Math.min(1,this.volume/100));
      a.addEventListener('error',function(){},false);
      this.audio=a;this._track=key;
    }catch(e){}
    return this.audio;
  },
  play:function(){
    if(!this.on||!this._want)return;
    this.useScreenTrack();
    var a=this.init();if(!a)return;
    try{a.volume=Math.max(0,Math.min(1,this.volume/100))}catch(e){}
    if(!a.paused)return;
    try{
      var p=a.play();
      if(p&&p.catch){var self=this;p.catch(function(){self.arm()})}
    }catch(e){this.arm()}
  },
  arm:function(){
    if(this._armed)return;this._armed=true;var self=this;
    var go=function(){
      self._armed=false;
      try{document.removeEventListener('pointerdown',go,true);document.removeEventListener('keydown',go,true)}catch(e){}
      if(self._want&&self.on)self.play();
    };
    try{document.addEventListener('pointerdown',go,true);document.addEventListener('keydown',go,true)}catch(e){}
  },
  pause:function(reset){
    if(this.audio){try{this.audio.pause();if(reset)this.audio.currentTime=0}catch(e){}}
  },
  onScreen:function(id){
    this.screen=id||'';
    if(id==='login'){this._want=false;this.pause(true);return}
    this._want=true;
    if(this.on)this.play();
  },
  setEnabled:function(v){
    this.on=!!v;this.savePrefs();
    if(this.on){if(typeof Sfx!=='undefined'&&Sfx.init)Sfx.init();this.play()}else this.pause(false);
  },
  setBattle:function(key){
    if(!this.tracks[key])key=this.DEFAULT_BATTLE;
    this.battle=key;this.savePrefs();this.useScreenTrack();
    if(this.on&&this._want)this.play();
  },
  setVolume:function(v){
    v=Math.max(0,Math.min(100,Math.round(Number(v)||0)));this.volume=v;if(v>0)this.lastVol=v;
    if(this.audio){try{this.audio.volume=Math.max(0,Math.min(1,v/100))}catch(e){}}
    this.savePrefs();
  },
  resetDefaults:function(){
    this.on=this.DEFAULT_ON;this.volume=this.DEFAULT_VOL;this.battle=this.DEFAULT_BATTLE;this.savePrefs();
    if(this.audio){try{this.audio.volume=this.volume/100}catch(e){}}
    if(this.on){this.useScreenTrack();if(this._want)this.play()}else if(!this.on)this.pause(false);
  }
};
try{Bgm.loadPrefs()}catch(e){}
