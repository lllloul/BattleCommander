'use strict';
/* ===== src/app/11-settings.js · 设置：语言/主题/音量/AI 等待/重置/修改密码/注销（密码+两次确认） ===== */
/* ---------- 设置：语言 / 主题 / 音量 / AI 等待 / 重置 / 注销（密码 + 两次确认） ---------- */
function TT(s){return (window.I18N&&I18N.t)?I18N.t(s):s}
function escS(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function setPwMsg(msg,kind){
  S.pwMsg=msg||'';S.pwMsgKind=kind||'';
  var e=$('setPwMsg');if(e){e.textContent=msg?TT(msg):'';e.className='pw-msg'+(kind?' '+kind:'');}
}
function resetPwInput(id){
  var el=$(id);if(!el)return;
  el.value='';
  if(el.type==='text')el.type='password';
  var w=el.closest('.pw-wrap'),b=w&&w.querySelector('.pw-eye');
  if(b){b.textContent=TT('显示');b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',TT('显示密码'));}
}
function changePasswordFromSettings(){
  if(!S.user)return;
  var a=$('setNewPw'),b=$('setNewPw2');if(!a||!b)return;
  var p1=a.value||'',p2=b.value||'';
  if(!p1){setPwMsg('请输入新密码','err');try{a.focus()}catch(e){}return}
    if(p1.length>64){setPwMsg('新密码不能超过 64 个字符','err');try{a.focus()}catch(e){}return}
  if(!p2){setPwMsg('请再次输入新密码','err');try{b.focus()}catch(e){}return}
  if(p1!==p2){setPwMsg('两次输入的新密码不一致','err');try{b.focus()}catch(e){}return}
  var btn=$('setPwSave');if(btn){btn.disabled=true;btn.textContent=TT('修改中…');}
  S.pwMsg='';S.pwMsgKind='';
  Store.changePassword(S.user.name,p1).then(function(){
    S.userPw=p1;
    resetPwInput('setNewPw');resetPwInput('setNewPw2');
    var btn2=$('setPwSave');if(btn2){btn2.disabled=false;btn2.textContent=TT('确认修改密码');}
    setPwMsg('密码修改成功','ok');try{Sfx.play('save')}catch(e){}
  }).catch(function(e){
    var btn2=$('setPwSave');if(btn2){btn2.disabled=false;btn2.textContent=TT('确认修改密码');}
    var m=(e&&e.message==='not_logged_in')?'登录已失效，请重新登录后再修改密码':'修改失败，请稍后再试';
    setPwMsg(m,'err');try{Sfx.play('error')}catch(e2){}
  });
}
function renderSettings(){
  var body=$('setBody');if(!body)return;
  var p=S.prefs||DEFAULT_PREFS;
  if($('setTitle'))$('setTitle').textContent=TT('设置');
  if($('setBack'))$('setBack').textContent=TT('返回主页');
  var langs=(window.I18N?I18N.LANGS:[]).map(function(l){
    return '<button type="button" data-lang="'+l.code+'"'+(p.lang===l.code?' class="on"':'')+' aria-pressed="'+(p.lang===l.code)+'">'+escS(l.native)+'</button>';
  }).join('');
  var themes=THEMES.map(function(th){
    return '<button type="button" class="theme-card'+(p.theme===th.id?' on':'')+'" data-theme-id="'+th.id+'" aria-pressed="'+(p.theme===th.id)+'"><span class="swatch" style="background:linear-gradient(135deg,'+th.bg+' 45%,'+th.gold+' 46%)"></span><span>'+escS(TT(th.name))+'</span></button>';
  }).join('');
  var hs='';
  var step=(S.lgStep||0);
  if(step===0){
    hs='<button type="button" id="setLogout" class="danger">'+escS(TT('注销账户（需验证密码，两次确认）'))+'</button>'+
       '<div class="set-desc">'+escS(TT('注销后需要重新输入用户名和密码才能登录；账户数据与设置仍然保留。'))+'</div>';
  }else if(step===1){
    hs='<div class="logout-box"><div class="logout-big">'+escS(TT('请输入当前账户的密码'))+'</div>'+
       '<div class="pw-wrap"><input type="password" id="lgPw" maxlength="64" autocomplete="current-password" placeholder="'+escS(TT('请输入当前账户的密码'))+'"><button type="button" class="pw-eye" data-eye="lgPw" aria-label="'+escS(TT('显示密码'))+'" aria-pressed="false">'+escS(TT('显示'))+'</button></div>'+
       '<div class="logout-msg" id="lgErr">'+escS(S.lgErr?TT(S.lgErr):'')+'</div>'+
       '<div class="set-actions"><button type="button" id="lgNext" class="danger">'+escS(TT('下一步'))+'</button><button type="button" id="lgCancel">'+escS(TT('取消'))+'</button></div>'+
       '<div class="logout-steps">'+escS(TT('注销账户：密码验证 → 第一次确认 → 第二次确认'))+'</div></div>';
  }else if(step===2){
    hs='<div class="logout-box"><div class="logout-big">'+escS(TT('第一次确认：确定要注销账户吗？'))+'</div>'+
       '<div class="logout-steps">'+escS(TT('当前账户'))+'：<b>'+escS(S.user?S.user.name:'')+'</b> · '+escS(TT('注销后需要重新输入用户名和密码才能登录；账户数据与设置仍然保留。'))+'</div>'+
       '<div class="set-actions"><button type="button" id="lgNext2" class="danger">'+escS(TT('继续注销'))+'</button><button type="button" id="lgCancel">'+escS(TT('返回（不注销）'))+'</button></div></div>';
  }else{
    hs='<div class="logout-box"><div class="logout-big">'+escS(TT('第二次确认：立即注销并退出登录？'))+'</div>'+
       '<div class="logout-steps">'+escS(TT('当前账户'))+'：<b>'+escS(S.user?S.user.name:'')+'</b> · '+escS(TT('注销后需要重新输入用户名和密码才能登录；账户数据与设置仍然保留。'))+'</div>'+
       '<div class="set-actions"><button type="button" id="lgConfirm" class="danger">'+escS(TT('确认注销'))+'</button><button type="button" id="lgCancel">'+escS(TT('取消注销'))+'</button></div></div>';
  }
  var vol=Math.max(0,Math.min(100,Number(p.volume)||0));
  var bgmOn=(typeof Bgm!=='undefined'&&Bgm.on!==false);
  var bgmVol=(typeof Bgm!=='undefined'&&Bgm.volume!=null)?Math.max(0,Math.min(100,Math.round(Bgm.volume))):55;
  var bgmBattle=(typeof Bgm!=='undefined'&&Bgm.battle)?Bgm.battle:'lowalt';
  body.innerHTML=
    '<div class="set-sec"><div class="set-title">'+escS(TT('语言 / Language'))+'</div>'+
    '<div class="set-desc">'+escS(TT('界面语言：选择后立即生效，并保存到账户。'))+'</div><div class="lang-opts">'+langs+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('主题颜色'))+'</div>'+
    '<div class="set-desc">'+escS(TT('主题会改变背景、面板、按钮与棋盘颜色，并随账户保存。'))+'</div><div class="theme-grid">'+themes+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('音效音量'))+'</div>'+
    '<div class="vol-row"><input type="range" id="setVol" min="0" max="100" step="5" value="'+vol+'" aria-label="'+escS(TT('音效音量'))+'">'+
    '<span id="setVolVal">'+vol+'%</span><button type="button" id="setSfxTest">'+escS(TT('试听音效'))+'</button></div>'+
    '<div class="set-desc">'+escS(TT('拖动滑块调整音量（0 = 静音）；游戏内「音效」按钮也可快速开关。'))+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('背景音乐'))+'</div>'+
    '<label class="switch-row" for="setBgmOn"><input type="checkbox" id="setBgmOn"'+(bgmOn?' checked':'')+'><span>'+escS(TT('开启背景音乐（关闭后所有页面静音）'))+'</span></label>'+
    '<div class="vol-row"><input type="range" id="setBgmVol" min="0" max="100" step="5" value="'+bgmVol+'" aria-label="'+escS(TT('背景音乐音量'))+'"><span id="setBgmVolVal">'+bgmVol+'%</span></div>'+
    '<div class="set-desc">'+escS(TT('背景音乐音量与开关保存在本设备（不影响音效音量）；「一键重置设置」会恢复默认（开启 / 55%）。'))+'</div>'+
    '<div class="battle-bgm-row"><label for="setBgmBattle">'+escS(TT('对战音乐'))+'</label><select id="setBgmBattle" aria-label="'+escS(TT('对战音乐'))+'">'+
    '<option value="lowalt"'+(bgmBattle==='lowalt'?' selected':'')+'>'+escS(TT('《低空余电》'))+'</option>'+
    '<option value="steel"'+(bgmBattle==='steel'?' selected':'')+'>'+escS(TT('《钢铁苍穹》（原曲）'))+'</option></select></div>'+
    '<div class="set-desc">'+escS(TT('进入布阵、对战与战后画面时播放所选曲目；主页、大厅、选机与其他页面仍播放《钢铁苍穹》。选择保存在本设备；一键重置恢复《低空余电》。'))+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('AI 等待'))+'</div>'+
    '<label class="switch-row" for="setAiWait"><input type="checkbox" id="setAiWait"'+(p.aiWait?' checked':'')+'><span>'+escS(TT('开启后 AI 回合内每次行动随机等待 0–2 秒（0–1 秒概率更大）；关闭保持快速节奏。'))+'</span></label>'+
    '<div class="set-desc">'+escS(TT('人机对战地图界面也有同一开关，两处同步并保存在账户中。'))+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('对战邀请'))+'</div>'+
    '<label class="switch-row" for="setAllowInvite"><input type="checkbox" id="setAllowInvite"'+(p.allowInvite!==false?' checked':'')+'><span>'+escS(TT('允许空闲玩家邀请我对战（关闭后其他玩家无法向我发送对战邀请）'))+'</span></label>'+
    '<div class="set-desc">'+escS(TT('关闭后仍可查看在线玩家并主动邀请他人；此开关只影响别人邀请你。在主页点击「当前在线」可查看玩家状态。'))+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('重置'))+'</div>'+
    '<div class="set-actions"><button type="button" id="setReset">'+escS(TT('一键重置设置'))+'</button><span class="set-msg" id="setMsg">'+escS(S.setMsg?TT(S.setMsg):'')+'</span></div>'+
    '<div class="set-desc">'+escS(TT('将语言、主题、音效音量、AI 等待与对战邀请设置恢复为默认值（不影响战绩、密码与账号）。'))+'</div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('修改密码'))+'</div>'+
    '<div class="set-desc">'+escS(TT('无需输入原密码；输入两遍新密码确认。修改后下次登录请使用新密码。'))+'</div>'+
    '<div class="pw-grid">'+
    '<div class="pw-wrap"><input type="password" id="setNewPw" maxlength="64" placeholder="'+escS(TT('新密码'))+'" autocomplete="new-password" aria-label="'+escS(TT('新密码'))+'"><button type="button" class="pw-eye" data-eye="setNewPw" aria-label="'+escS(TT('显示密码'))+'" aria-pressed="false">'+escS(TT('显示'))+'</button></div>'+
    '<div class="pw-wrap"><input type="password" id="setNewPw2" maxlength="64" placeholder="'+escS(TT('再次输入新密码'))+'" autocomplete="new-password" aria-label="'+escS(TT('再次输入新密码'))+'"><button type="button" class="pw-eye" data-eye="setNewPw2" aria-label="'+escS(TT('显示密码'))+'" aria-pressed="false">'+escS(TT('显示'))+'</button></div>'+
    '</div><div class="set-actions"><button type="button" id="setPwSave">'+escS(TT('确认修改密码'))+'</button><span class="pw-msg'+(S.pwMsgKind?' '+S.pwMsgKind:'')+'" id="setPwMsg">'+escS(S.pwMsg?TT(S.pwMsg):'')+'</span></div></div>'+
    '<div class="set-sec"><div class="set-title">'+escS(TT('账户'))+'</div>'+
    '<div class="set-acct">'+escS(TT('当前账户'))+'：<b>'+escS(S.user?S.user.name:'')+'</b>'+(S.user&&S.user.uid?' · UID '+S.user.uid:'')+'<br>'+escS(TT('设置保存在账户中，下次登录自动加载。'))+'</div>'+
    '<div class="set-actions">'+hs+'</div></div>';
  if(window.BattleDesktop&&!S.user){
    Array.prototype.forEach.call(body.querySelectorAll('.set-sec'),function(sec){
      if(sec.querySelector('#setPwSave')||sec.querySelector('.set-acct'))sec.classList.add('hidden');
    });
  }
  // 语言
  Array.prototype.forEach.call(body.querySelectorAll('.lang-opts button'),function(btn){
    btn.onclick=function(){var l=btn.getAttribute('data-lang');if(!l||l===S.prefs.lang)return;
      S.prefs.lang=l;if(S.user)S.user.prefs.lang=l;if(window.I18N)I18N.setLang(l);
      S.setMsg='已保存';renderSettings();savePrefs({lang:l});try{Sfx.play('save')}catch(e){}
    };
  });
  // 主题
  Array.prototype.forEach.call(body.querySelectorAll('.theme-card'),function(btn){
    btn.onclick=function(){var th=btn.getAttribute('data-theme-id');if(!th||th===S.prefs.theme)return;
      S.prefs.theme=th;if(S.user)S.user.prefs.theme=th;applyTheme(th);S.setMsg='已保存';renderSettings();savePrefs({theme:th});try{Sfx.play('save')}catch(e){}
    };
  });
  // 音量
  var vr=$('setVol');
  if(vr){
    vr.oninput=function(){var v=Math.max(0,Math.min(100,Math.round(Number(this.value)||0)));S.prefs.volume=v;if(S.user)S.user.prefs.volume=v;if(typeof Sfx!=='undefined'&&Sfx.setVolume)Sfx.setVolume(v);if($('setVolVal'))$('setVolVal').textContent=v+'%';};
    vr.onchange=function(){var v=Math.max(0,Math.min(100,Math.round(Number(this.value)||0)));S.prefs.volume=v;if(S.user)S.user.prefs.volume=v;if(typeof Sfx!=='undefined'&&Sfx.setVolume)Sfx.setVolume(v);savePrefs({volume:v});try{Sfx.play('tick')}catch(e){}};
  }
  if($('setSfxTest'))$('setSfxTest').onclick=function(){try{Sfx.init();Sfx.play('test')}catch(e){}};
  if($('setBgmOn'))$('setBgmOn').onchange=function(){if(typeof Bgm!=='undefined'&&Bgm.setEnabled)Bgm.setEnabled(!!this.checked);try{Sfx.init();Sfx.play('toggle')}catch(e){}};
  if($('setBgmVol')){$('setBgmVol').oninput=function(){var v=Math.max(0,Math.min(100,Math.round(Number(this.value)||0)));if(typeof Bgm!=='undefined'&&Bgm.setVolume)Bgm.setVolume(v);if($('setBgmVolVal'))$('setBgmVolVal').textContent=v+'%'};$('setBgmVol').onchange=function(){var v=Math.max(0,Math.min(100,Math.round(Number(this.value)||0)));if(typeof Bgm!=='undefined'&&Bgm.setVolume)Bgm.setVolume(v);try{Sfx.play('tick')}catch(e){}}}
  if($('setBgmBattle'))$('setBgmBattle').onchange=function(){if(typeof Bgm!=='undefined'&&Bgm.setBattle)Bgm.setBattle(this.value);try{Sfx.init();Sfx.play('toggle')}catch(e){}};
  if($('setAiWait'))$('setAiWait').onchange=function(){var v=!!this.checked;S.prefs.aiWait=v;if(S.user)S.user.prefs.aiWait=v;if($('aiWait'))$('aiWait').checked=v;savePrefs({aiWait:v});try{Sfx.play('toggle')}catch(e){}};
  if($('setAllowInvite'))$('setAllowInvite').onchange=function(){var v=!!this.checked;S.prefs.allowInvite=v;if(S.user)S.user.prefs.allowInvite=v;savePrefs({allowInvite:v});try{Sfx.play('toggle')}catch(e){}};
  if($('setReset'))$('setReset').onclick=function(){
    var keepLineups=sanitizeMapLineups(S.prefs&&S.prefs.mapLineups),keepAiLineups=sanitizeMapLineups(S.prefs&&S.prefs.mapAiLineups);
    var resetPrefs=Object.assign({},DEFAULT_PREFS,{mapLineups:keepLineups,mapAiLineups:keepAiLineups});
    S.prefs=Object.assign({},resetPrefs);if(S.user)S.user.prefs=Object.assign({},resetPrefs);
    if(typeof Bgm!=='undefined'&&Bgm.resetDefaults){try{Bgm.resetDefaults()}catch(e){}}
    S.lgStep=0;S.lgErr='';S.pwMsg='';S.pwMsgKind='';S.setMsg='已恢复默认设置';applySettings();renderSettings();savePrefs(Object.assign({},resetPrefs),'已恢复默认设置');try{Sfx.play('reset')}catch(e){}
  };
  if($('setPwSave'))$('setPwSave').onclick=changePasswordFromSettings;
  if($('setLogout'))$('setLogout').onclick=function(){S.lgStep=1;S.lgErr='';renderSettings();var e=$('lgPw');if(e){e.focus();e.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();if($('lgNext'))$('lgNext').click()}}}};
  if($('lgCancel'))$('lgCancel').onclick=function(){S.lgStep=0;S.lgErr='';renderSettings()};
  if($('lgNext'))$('lgNext').onclick=function(){
    var pw=($('lgPw')&&$('lgPw').value)||'';
    if(!pw){S.lgErr='请输入当前账户的密码';renderSettings();return}
    S.lgErr='';var btn=$('lgNext');if(btn){btn.disabled=true;btn.textContent=TT('验证中…')}
    Store.verifyPassword(S.user.name,pw).then(function(){S.lgStep=2;S.lgErr='';renderSettings()}).catch(function(e){
      S.lgErr=(e&&e.message==='bad_password')?'密码错误，无法注销':'验证失败，请稍后再试';renderSettings();
    });
  };
  if($('lgNext2'))$('lgNext2').onclick=function(){S.lgStep=3;S.lgErr='';renderSettings()};
  if($('lgConfirm'))$('lgConfirm').onclick=function(){
    if(S.lgStep!==3)return;
    S.lgStep=0;S.lgErr='';S.setMsg='';
    if(typeof stopSocial==='function')stopSocial();
    try{Store.logout()}catch(e){}
    S.user=null;S.userPw='';S.mode=null;S.presence={state:'idle',room:''};Net.endLan(0);
    try{localStorage.removeItem('bp5_name')}catch(e){}
    if($('loginName'))$('loginName').value='';
    if($('loginInfo'))$('loginInfo').textContent=TT('注销成功');
    show('login');try{Sfx.play('logout')}catch(e){}
  };
}
function renderSetMsg(){var e=$('setMsg');if(e)e.textContent=S.setMsg?TT(S.setMsg):''}
function savePrefs(patch,okMsg){
  return Store.setPrefs(patch).then(function(){S.setMsg=okMsg||'已保存';renderSetMsg();return true}).catch(function(){S.setMsg='保存失败，请稍后再试';renderSetMsg();toast(TT('保存失败，请稍后再试'));return false});
}

function guideCreditsHtml() {
  return '<div class="credits guide-credits" id="guideCredits">'+
    '<div class="cr-row"><span class="cr-label">软件开发者：</span><span class="cr-names" data-no-i18n>lllloul</span></div>'+
    '<div class="cr-row"><span class="cr-label">制作人：</span><span class="cr-names">大肥鱼、lllloul</span></div>'+
    '<div class="cr-row"><span class="cr-label">特别鸣谢：</span><span class="cr-credit"><span data-no-i18n>阳光劈瓜大男孩</span>（<span>测试</span>）</span><span class="cr-dot">·</span><span class="cr-credit"><span data-no-i18n>cure</span>（<span>宣发</span>）</span></div>'+
    '</div>';
}
function renderGuide() {
  var b = $('guideBody');
  if(window.I18N){var gh=I18N.guideHtml();if(gh){b.innerHTML=gh+guideCreditsHtml();return}}
  b.innerHTML = '';
  var h = function (t) { var e = document.createElement('h3'); e.textContent = t; b.appendChild(e); return e; };
  var p = function (t) { var e = document.createElement('p'); e.textContent = t; b.appendChild(e); return e; };
  var ul = function (arr) { var u = document.createElement('ul'); arr.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u.appendChild(li); }); b.appendChild(u); };
  h('胜利条件'); p('击毁对方所有攻击性单位（轰炸机、战斗机、战略轰炸机）即获胜。');
  h('回合与资源');
  ul(['每回合开始获得 2K；运输机在场时改为 3K，运输机被击毁后恢复 2K。',
      '攻击：轰炸机 1K、战斗机 2K（轰炸机与侦察机均全灭后降为 1K）、战略轰炸机 2K；自杀式攻击 2K（运输机/战略轰炸机，7×7，攻击后消失，并使敌方下个回合 K−1）；侦察 1K；修理 2K（存活维修车的 7×7 范围内仅 1K）；诱饵移动 0K（每回合限一次）；维修车移动 2K；预警机干扰 1K、静默基础侦察 2K。',
      '攻击通常不会告诉你是否命中，只有侦察才能确认结果；攻击过的格子会显示 ?。但友方轰炸机或侦察机全灭后，战斗机攻击会立即确认本次是否命中（相当于对该格侦察）；两者均全灭时，战斗机攻击只花 1K。']);
  h('迷雾与侦察');
  ul(['对方攻击过的格子显示 ?；已确认落空显示为蓝色圆点，已确认命中/受损为红色标记，被击落的残骸为灰色 ×。',
      '侦察是主要的情报来源：基础侦察横扫一整行/纵扫一整列，确认攻击格命中/落空与残骸。基础侦察范围随地图大小比例放大：小图 26×36 为 7 整行/5 整列，中图 39×54 为 11 整行/7 整列，大图 52×72 为 13 整行/9 整列（核心受损分别为 5/3、7/5、9/5；自定义地图按同比例）；高级侦察固定 7×7，并提示是否存在未受损目标。另：友方轰炸机或侦察机任一类全灭后，战斗机攻击后立即确认本次是否命中；两者均全灭时，战斗机攻击花费 −1K（只花 1K）。',
      '普通侦察（含预警机静默侦察）被干扰：被干扰区域内你攻击过的格子会显示为未命中（蓝色圆点），不会提示受到干扰，也无法得知敌方是否干扰；区域内残骸不会显示；区域外正常。',
      '高级侦察发现未受损目标时：7×7 扫描框变红并颤抖、播放警报音，两条侦察日志变为红橙色；无目标或基础侦察仍为青色。高级侦察被干扰时不计入该区域，并提示「部分区域受干扰，结果不完整」。']);
  h('反击');
  ul(['被攻击时，7×7 内的战斗机可免费反击，每次最多 2 架，由防守方手动选择目标。',
      '防空导弹在 9×9 内一次性拦截，拦截后获得 1 格反击。',
      '战斗机攻击不会引发反击；轰炸机/战略轰炸机攻击（含战略轰炸机自杀式攻击、运输机自杀式攻击）会引发战斗机或导弹反击。',
      '反击与普通攻击一样手动选目标，命中/击毁结果双方可见。',
 '预警机反击：敌方侦察碰到预警区时，可在敌方回合结束后、我方回合开始前用 1 架战斗机免费反击 1 格；该机本回合不能行动；反击后我方预警反击冷却 1 个敌方回合（多架预警机共享）。']);
  h('预警机');
  ul(['预警机价格 $22、可编队；本身不能攻击、不算攻击机、可被攻击和击毁（不影响胜负条件）；整机同色，中心格（图中黄色）即预警中心。',
      '预警触发：敌方侦察的覆盖范围与以中心格为中心的 7×7 区域有重叠即触发；当中心 3×3 区域内任一格受损，预警区缩为 5×5。',
 '预警反击：触发时若我方场上有战斗机，敌方回合结束后弹出提示——任选 1 架战斗机免费攻击敌方任意 1 格；该机本回合不能行动；反击后我方所有预警机共享冷却 1 个敌方回合；放弃则敌方不会发现触发且不进入冷却。',
      '干扰（1K）：指定我方 3×3 区域；紧接的敌方回合内，敌方普通侦察（含预警机静默侦察）扫到该区域时，区域内已攻击过的格子会显示为未命中（蓝色圆点），不提示受干扰、也无法得知我方是否干扰；区域内的残骸不会显示；敌方高级侦察不计入该区域，并提示「部分区域受干扰，结果不完整」；区域外正常；预警触发仍照常；敌方回合结束后失效；我方会收到「预警机干扰生效」提示。',
      '静默侦察（2K）：预警机可做与侦察机相同的基础侦察（范围随地图大小缩放：小图7整行/5整列、中图11整行/7整列、大图13整行/9整列），此次侦察不会被敌方预警机发现；预警机不能做高级侦察。']);
  h('维修车（3.10 新单位）');
  ul(['价格 $45、可编队；标准对局每场最多带 2 辆（自定义 PvE 不限制）；单格 1/1——任意一次命中即被击毁；不算攻击机、不参与胜负判定。',
      '支援维修：存活时，只要目标单位任意一格位于以维修车为中心的 7×7 范围内，我方修理该单位只需 1K（范围外仍 2K）；维修车被击毁后失效。维修车本身被动生效，修理其他单位不会占用它的行动。',
      '移动（2K）：选中维修车后点自己棋盘上任意空格（不能被其他存活单位占据，可覆盖残骸），无路径限制；移动算维修车本回合行动。',
  '维修车没有攻击、侦察、干扰等能力；可被任意攻击命中并击毁（会留下 1 格残骸）；存活时选中可看到 7×7 支援范围，修理模式会标出可 1K 修理的受损格。']);
  h('防空气球');
  ul(['价格 $5、可编队；标准对局每场最多带 4 个（自定义 PvE 不限制）；单格 1/1，但只有被选为主动攻击的中心格时才会被击毁，非中心的范围溅射、反击或预警机反击均不能击毁，消失后不留残骸；不算攻击机、不参与胜负判定。',
      '反击：当你用主动攻击把防空气球所在格选为攻击中心（轰炸机/战略轰炸机的中心格，或战斗机所点的格）时，无论这次攻击是否对敌方单位造成伤害，气球立即消失，并只在攻击单位未受损的机翼格中随机伤害 1 格——轰炸机每格 1/4（3 点）、战斗机每格 1/2（6 点）、战略轰炸机每格 1/6（2 点）；不再让所有机翼格一起受伤，也不会一次击毁攻击机（12 耐久）。该触发先于防空导弹拦截与正常伤害结算。',
      '防空气球不能攻击、移动、侦察或干扰，也不能被修理；选中时不会出现操作按钮。']);
  h('自杀式攻击');
  ul(['运输机、战略轰炸机可花 2K 发动自杀式攻击：以选中格为中心的 7×7 全范围（49 格，不挖角；超出棋盘的部分忽略）；不要求战略轰炸机准备完毕（准备中也可发动，普通 21 格攻击仍需准备完毕）。',
      '操作：选中运输机/战略轰炸机 → 点「自杀攻击 2K」→ 点敌方棋盘选择 7×7 中心 → 弹窗确认（显示目标中心、范围格数、消耗 2K、该单位攻击后消失）→ 点「确认」才执行；点「取消」不扣 K、不执行，可重选中心。',
      '结算：7×7 范围内正常命中/击毁（含防空导弹拦截、防空气球触发、战斗机反击等原有规则）；随后该运输机/战略轰炸机消失且不留残骸，并使敌方下个回合 K−1（多次自杀的减 K 可叠加）。若它是我方最后一架攻击机（战略轰炸机），消失后按原规则判负。',
      '运输机不能普通攻击，只能发动自杀式攻击；战略轰炸机的普通 21 格攻击规则不变。']);
  h('单位');
  ['bomber', 'fighter', 'recon', 'awacs', 'repairtruck', 'balloon', 'strat', 'missile', 'decoy', 'transport'].forEach(function (k) {
    var u = BG.UNITS[k];
    var row = document.createElement('div'); row.className = 'unit';
    row.appendChild(guideShape(k));
    var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = u.name;
    var ds = document.createElement('div'); ds.className = 'ds';
    var meta = (u.price ? ('价格 $' + u.price) : '不可编队');
    ds.innerHTML = '<span class="tag">' + (u.price ? '可编队' : '第 10 回合加入') + '</span> · ' + meta + '<br>' + GUIDE_UNITS[k];
    row.appendChild(nm); row.appendChild(ds); b.appendChild(row);
  });
  h('编队规则');
  ul(['编制至少 4 架（其余单位数量不限；维修车最多 2 辆、防空气球最多 4 个，标准对局生效；自定义 PvE 不受这两个上限限制），至少 1 架轰炸机 + 1 架侦察机；每个单位有价格：轰炸机 $30、战斗机 $25、侦察机 $20、预警机 $22、维修车 $45、防空气球 $5、战略轰炸机 $60、防空导弹 $25、诱饵 $8；编队总价不得超过地图预算。',
      '地图预算：26×36 为 $450；39×54 为 $600；52×72 为 $750。经典 15 架编队总价 $398，在三种地图上都合法。',
      '每张地图分别保存一套我方编队和一套 AI 编队：26×36、39×54、52×72 各自独立；自定义 PvE 按「宽×高+总价上限」独立。默认编队也不同：小图经典 15 架（$398）；中图均衡支援 23 架（$573）；大图重装 31 架（$723）。修改后自动保存，登录账号后随服务器同步到电脑端与手机端；切换地图不会互相覆盖。',
      '运输机不能编队，固定第 10 回合加入。',
      '编队页可点「一键重置」恢复为当前地图的默认编队（小图经典 / 中图均衡支援 / 大图重装）；人机模式会同时保证 AI 编队合法且 AI 总价与玩家相差 ≤ $30。',
      '自定义 PvE 中编队总价上限由你设定（$70–$3000），且不限制 AI 与玩家的总价差；维修车/防空气球的数量上限不适用；一键重置会给出上限内的合法编队。']);
  h('攻击与作用范围');
  ul(['所有攻击的点击距离不限（可打任意格）；命中形状：轰炸机 3 格直线（核心受损 2 格）、战斗机 1 格、战略轰炸机 5×5 去四角 21 格；运输机/战略轰炸机自杀式攻击为 7×7 全范围（49 格，中心为目标格，不挖角，2K，攻击后消失，并使敌方下个回合 K−1）。',
      '战斗机反击 7×7（核心与任一命中格横纵距离 ≤3，最多 2 架）；预警反击任意 1 格。',
      '侦察机基础侦察（与预警机静默基础侦察共用）：随地图大小放大——小/中/大图为 7 整行 / 5 整列、11 整行 / 7 整列、13 整行 / 9 整列（核心受损 5/3、7/5、9/5）；高级侦察固定 7×7；预警机：预警 7×7（中心受损 5×5）、干扰 3×3；维修车：7×7 维修支援（目标任意一格在范围内 → 修理 1K）、可花 2K 移动到任意空格；防空气球：被选为主动攻击中心时立即消失，并只在攻击单位未受损机翼格中随机伤害 1 格（轰炸机每格 1/4、战斗机每格 1/2、战略轰炸机每格 1/6），非中心无法击毁；防空导弹：9×9 拦截；诱饵：同行 / 同列移动（0K，每回合限一次）；预警机、维修车、防空气球不能攻击，运输机不能普通攻击（可自杀式攻击）。完整的逐机范围示意图见 PDF 第 7 节。']);
  h('地图');
  ul(['标准地图：26×36（小，预算 $450）、39×54（中，$600）、52×72（大，$750）；在模式选择之后选择地图；随机匹配只匹配相同地图。',
      '自定义 PvE 可自己输入地图宽高（宽 12–80、高 16–120）与编队总价上限（$70–$3000），并使用自定义棋盘与规则。']);
  h('天气与地形（地图种子）');
  ul(['地图设置分为「地形」与「天气」两类。每局布阵前按模式设置种子与选项：普通人机对战只输入我方种子，敌方 AI 种子由系统随机生成且不可设置，选项跟随玩家（双方共用玩家选的开关）；自定义 PvE 可分别设置我方与对手（AI）的种子，并分别选择两方地图的选项；房间 PvP 每位玩家只输入自己的种子，选项跟随房主并由房主同步给客机（双方地图共用房主选择）；随机匹配时双方种子由系统随机生成，匹配前各自选择希望出现的地形与天气，生效的是双方都勾选的重叠部分（交集）。输入 none 时该方地图不生成任何地形或天气。地形四项（城市、山地、海洋、森林）与天气三项（雷暴区、强风带、寒潮）默认全开，可单独关闭；进入对局后双方都能看到双方种子、地形与当回合天气。',
      '规则把地形与天气区分开：地形按种子整局确定性生成、不会随回合消失；天气每回合按种子和回合序号重新判定、回合结束消失，且每方每个回合最多出现两种天气（例如同时有雷暴区与强风带，就不会再出现寒潮）。天气会避开全部地形与同回合已生成的其他天气。',
      '天气·雷暴区：每回合按种子判定，35% 概率生成一个 3×3 区域。攻击范围覆盖它则本次攻击 +1K；飞机任意一格在雷暴区内则其主动行动 +1K，可叠加；免费反击和预警机反击不额外收费。',
      '天气·强风带：每回合按种子判定，15% 概率生成一条 1×6 横带或竖带。攻击或侦察范围含风带格时整次拒绝；任意一格在风带内的飞机不可行动、不可被修理，也不进入战斗机反击或预警机反击候选。',
      '天气·寒潮：每回合按种子判定，12% 概率生成一个面积小于 49 格的矩形（宽、高均为正整数且面积不超过 48 格，形状不超出当前地图边界；每方每回合最多一片）。寒潮内的单格单位本回合无法行动且无法发挥作用：维修车不能移动、不提供 7×7 的 1K 修理支援；防空导弹不自动拦截、不触发导弹反击；防空气球不触发机翼反击并失去“非中心不可击毁”的保护，可按普通单格单位被命中击毁；诱饵不能移动。多格单位（轰炸机、战斗机、侦察机、预警机、战略轰炸机、运输机）不受寒潮影响。',
      '地形·城市：按种子分散生成 2×2 城块（小图2处、中图3处、大图5处），不可部署；攻击范围含城市格则误伤城市：攻击者下个自己的回合 K−1，同回合多次按次累计。',
      '地形·山地：按种子生成，小/中图最多1处、大图最多2处；每处所有格四向连通且不超过6×6。山地只能部署一格单位（维修车、防空导弹、防空气球、诱饵），多格单位与运输机不可部署；只有战斗机可以攻击山地格，轰炸机/战略轰炸机/运输机自杀攻击以及导弹反击的范围含山地时整次无效。',
      '地形·海洋：按种子在 0 到全图 2/3 面积之间随机取一个格数生成一块四向连通水域（可为 0 格），每方最多一块；除维修车、诱饵外都可部署。攻击范围含海洋格有 3% 概率整次攻击无效（每整轮最多1次，不提示原因）；机体大部分在海上的单位（所有格都在海面或最多2格不在海面），每整轮有 3% 概率随机1个单位本回合无法行动（每整轮最多1个）。海洋不会与城市、山地、森林或天气区域重叠。',
      '地形·森林：按种子生成1–3个四向连通的大块，总格数随机、上限随地图面积等比变化（26×36为64格，39×54为144格，52×72为256格；其他尺寸按64×面积/(26×36)四舍五入），避开城市/山地/海洋。森林内的单位受损后，接下来一整轮内侦察不能确认该格。在森林的攻击有1/3概率向周围扩散：触发后，对原攻击范围外四向相邻的每个格独立1/3受到一次普通命中伤害；被攻击位置与扩散命中的森林在下一回合开始时消失。',
      '棋盘区分显示：地形为实线彩色边框——城市灰、山地赭、森林绿、海洋蓝；天气为叠加在单位之上的虚线彩色边框——雷暴区紫、强风带青、寒潮冰白。两者都不填色、不写字。HUD 分组显示地形说明与当回合天气，悬停格可查看对应地形或天气规则。']);
  h('运输机');
  ul(['第 10 回合开始时双方各收到提示，可在自己棋盘手动放置一架或跳过。',
      '可以覆盖单位残骸，不能压在存活单位上；不能普通攻击，可花 2K 发动 7×7 自杀式攻击（攻击后消失，需弹窗确认）；在场时每回合 K=3。',
      '第 10 回合结束仍未放置，视为放弃。']);
  h('教学关卡');
  ul(['主页「教学关卡」按钮紧挨「游戏简介」：先进入真实编队页（初始 12 架 $490 超过 $450 预算；把战略轰炸机从 6 架减到 1 架、再把侦察机加到 2 架，得到 8 架 $210 合法编队），再进入真实布阵页（任选单位放到 8 个高亮位置，可撤销、右键/手机取消），最后进入固定对局战斗教学。',
      '战斗教学为固定阵容：手把手教完全部对战步骤与 8 种单位（含预警机：干扰、静默侦察、预警反击）；按顶部提示与棋盘高亮操作。',
      '可随时点提示条上的「退出教学」，不影响积分、战绩与玩家数据。',
      '教学完成可查看 / 一键复制完整战报，也可以「再学一次」。']);
  h('操作');
  ul(['主页按钮顺序：人机对战、自定义 PvE、随机匹配、创建房间、加入房间、设置、排行榜、游戏简介、教学关卡；点击模式后进入对应子界面（地图 / 难度 / 房号），每个子界面都可返回主页。主页顶部显示游戏名《空战指挥官》与当前在线人数（联机模式）。',
      '主页右上角账号栏显示 UID、名称、AI 积分与 PvP 战绩；点「更换账户」立即结束当前会话并回到登录页（下一个账号用其用户名+密码登录）。',
      '设置：语言（简体中文 / 繁體中文 / English / Русский）、主题颜色（经典军绿 / 深海蓝 / 暗夜紫 / 熔岩橙 / 赤焰红）、音效音量（0–100，0 为静音）、AI 等待；全部按账户保存。修改密码无需原密码，输入两遍新密码即可（修改后旧密码立即失效）；注销账户需验证当前密码并两次确认（只退出登录，账户数据与设置保留）；「一键重置设置」恢复默认语言/主题/音量/AI 等待，不影响账号、密码与战绩。登录/改密/注销的密码框都可点眼睛显示或隐藏。',
      '背景音乐：设置里可开关并调音量，还可选择对战音乐《低空余电》（默认）或《钢铁苍穹》；对战曲目只会在布阵、对战与战后画面切换，主页、大厅、选机与其他页面仍播放《钢铁苍穹》。背景音乐设置保存在本设备；一键重置会恢复开启、55% 与《低空余电》。',
      'AI 等待：开启后 AI 回合内每次行动随机等待 0–2 秒，其中 0–1 秒概率更大（约 70%）；在人机对战地图选择界面开关，按账户保存；对人机与自定义 PvE 的 AI 生效。',
      '布阵：任选单位，不必按队列顺序——电脑点右侧单位列表选机、点棋盘放置；右键已放置单位可直接取消；「撤销」或 Ctrl+Z 撤回上一步；手机点「选择单位」打开面板（未放置可选机、已放置可「取消放置」），并可用「撤销」。R 旋转；手机点一下预览、再点确认。',
      '按钮布局：操作区始终只保留「修理」；选中对应单位时才出现相应按钮——轰炸机/侦察机/预警机：方向；侦察机/预警机：侦察；战略轰炸机：加速、自杀攻击 2K；运输机：自杀攻击 2K；预警机：干扰。',
      '对局：先选单位，再点敌方棋盘；R 切换轰炸机/侦察机/预警机的方向。',
      '预警机：选中后点敌方棋盘做静默基础侦察（2K，方向可切）；点「干扰 1K」后点我方棋盘选择 3×3 中心；触发预警时按弹窗选择战斗机反击或放弃。',
      '修理：点「修理」再点自己棋盘上的受损格（存活维修车 7×7 范围内仅 1K）；诱饵：选中后点同行/同列空格移动（0K，每回合只能移动一次）；维修车：选中后点自己棋盘任意空格移动（2K），选中时显示 7×7 支援范围；防空气球不能主动操作，只有被敌方选为攻击中心时才会被击破并自动反击。',
      '自杀式攻击：选中运输机或战略轰炸机 → 点「自杀攻击 2K」→ 点敌方棋盘选择 7×7 中心（会显示 49 格预览）→ 在弹窗中确认（取消不扣 K、不执行）→ 结算后该机消失，并使敌方下个回合 K−1。',
      '投降需确认；结算后可看双方布阵与完整战报（不截断），支持「一键复制」战报文本；点「退出」回主页面（保持登录）。',
      'PvP 联机：电脑端选机限时 30 秒、布阵 2 分钟；手机端按设备自动放宽为 45 秒 / 3 分钟。选机超时自动用默认编队，布阵超时会把剩余单位随机放置。',
      'PvP 每回合限时 45 秒：从轮到你开始倒计时，超时自动结束当前回合；若正在选择普通反击 / 预警反击目标，超时自动放弃并结束回合；第 10 回合运输机未放超时自动跳过。AI、自定义 PvE 与教学不计时。',
      'PvP 投降与挂机：对局进行中关闭或刷新页面即视为投降（对手获胜，双方本局战绩都会记录）；连续 5 个自己的回合没有成功行动也会自动判负。直接点「结束回合」或 45 秒超时都算没有行动；成功攻击、侦察、移动、修理、干扰、反击等会清零计数。顶部倒计时旁显示「挂机 n/5」。',
      '首页会显示当前在线人数（联机模式下）。']);
  h('AI 难度与积分');
  ul(['人机对战流程：主页点「人机对战」→ 选择地图 → 选择难度 → 编队；编队页可配置双方编队：至少 4 架、至少 1 轰炸机 + 1 侦察机，总价不得超预算，且 AI 总价需与玩家相差 ≤ $30。',
      'AI 分四个难度：简单、普通、困难、地狱；地狱 AI 不需要侦察就能直接看到你的位置。',
      '积分：简单 胜 +10 / 负 -8；普通 +20 / -5；困难 +35 / -3；地狱 +60 / -2（积分最低为 0）。',
      '开始前可取消勾选「计入积分」，进入练习模式：不加分、不扣分，也不计入 AI 对局总数。',
      '人机胜率改为 AI 积分显示；排行榜仍按 PvP 胜场排序。',
      'AI 编队页可点「返回主页」退出（不扣分、不计场数）；电脑上按 Esc 也可以返回。',
      '自定义 PvE：主页单独按钮。可输入地图宽高（12–80 × 16–120）、编队总价上限（$70–$3000）并选择 AI 难度；双方仅需编队合法（≥4 架、含轰炸机+侦察机、不超总价上限；维修车/防空气球数量不限），不限制 AI 总价差；结算不计 AI 积分、不计 AI 场数、不上榜。']);
  h('账号与联机');
  ul(['用户名（最多 16 字符）+ 密码首次登录即注册；同一账号同一时间只能在一个页面登录；每个账户的语言、主题、音量、AI 等待等偏好会保存到账户。',
      'AI 按积分统计；PvP 按场数与胜率统计；排行榜按 PvP 胜利场数排序，显示全部玩家（可滚动查看），并标注总人数。',
      '在线人数实时更新：首页约每秒刷新一次，登录 / 退出 / 切回页面时立即刷新；心跳每 5 秒，异常断开最多约 15 秒后移除。',
      '联机：一人创建房间或随机匹配，另一人加入；局域网与公网都可以（服务器地址由房主提供）。']);
  h('在线玩家与对战邀请');
  ul(['点击主页「当前在线：N 人」打开在线玩家列表：空闲中、PvE 游玩中（显示游玩时长）、PvP 对战中（显示房间号与游玩时长）；点击玩家名可查看其 PvP 历史战绩。',
      '可向空闲且未关闭邀请的玩家发出对战邀请：先选择地图大小（小图 26×36 / 中图 39×54 / 大图 52×72）；同一玩家每 30 秒最多发送一次邀请。',
      '对方会收到弹窗（显示邀请人与地图），有 30 秒选择「同意」或「拒绝」：同意后双方自动进入该地图的联机对局（编队 → 布阵 → 对局）；拒绝则邀请窗口关闭。',
      '勾选「5 分钟内不接受该玩家邀请」再点拒绝：对方 5 分钟内无法再邀请你；对方会看到提示与剩余时间。',
      '邀请方在等待窗口点「取消邀请」或关闭窗口后，被邀请方的邀请弹窗会消失；对方离线或开始其他游戏时邀请也会自动取消；30 秒未回应则过期。',
      '设置 →「对战邀请」可开关「允许空闲玩家邀请我对战」：关闭后其他玩家无法向你发送邀请（仍可主动邀请别人）。']);
  h('PvP 战绩历史');
  ul(['每局 PvP 结束时会记录：时间、对手、地图、结果（胜 / 负）、对战回合数（最终回合数）。',
      '在排行榜或在线玩家列表中点击玩家名，即可查看该玩家的 PvP 历史战绩表；表头含 时间 / 对手 / 地图 / 结果 / 回合数。',
      '账号的 PvP 总场次、总胜场仍按累计统计；历史战绩按每局记录展示（最新在前）。']);
  b.insertAdjacentHTML('beforeend', guideCreditsHtml());
}
$('bGuide').onclick = function () { renderGuide(); show('guide'); };
$('bGuideBack').onclick = function () { show('home'); renderUserBar(); };
$('bSettings').onclick = function () { S.lgStep=0;S.lgErr='';S.setMsg='';S.pwMsg='';S.pwMsgKind='';renderSettings();show('settings') };
$('setBack').onclick = function () { S.lgStep=0;S.lgErr='';S.setMsg='';show('home') };
