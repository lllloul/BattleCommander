'use strict';
/* ===== src/app/05-lobby.js · 联机房间大厅状态与取消 ===== */
/* lobby */
function lobbyShow(room,info,canGo){
  S.lobbyBase=info||'';
  $('lobbyRoom').textContent=room||'';
  $('lobbyInfo').textContent=info||'';
  $('lobbyGo').disabled=!canGo;
  renderLanRemote();
  show('lobby');
}
function copyLanInvite(text){
  window.__lastLanCopyUrl=text;
  function done(ok){
    window.__lastLanCopyOk=!!ok;
    toast(ok?'IPv6 远程邀请地址已复制':'复制失败，请手动选中地址复制');
  }
  function fallback(){done(legacyCopy(text))}
  try{
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(function(){done(true)},fallback);
    else fallback();
  }catch(e){fallback()}
}
function renderLanRemote(){
  var box=$('lobbyRemote');if(!box)return;
  box.innerHTML='';
  var info=(Net.lan&&Net.lanHosting)?Net.lanInfo:null;
  var urls=info&&info.ipv6Urls&&info.ipv6Urls.length?info.ipv6Urls:[];
  if(!info||typeof info.ipv6Listening!=='boolean'){box.classList.add('hidden');return}
  box.classList.remove('hidden');
  var title=document.createElement('div');title.className='lri-title';
  if(urls.length)title.textContent='IPv6 远程直连（把完整邀请地址发给对方；仍用上面的 4 位房间号加入）';
  else if(info.ipv6Listening)title.textContent='已监听 IPv6，但未检测到公网 IPv6 地址；仍可使用局域网 / 虚拟局域网联机。';
  else title.textContent='本机 IPv6 监听未能开启；仍可使用局域网 / 虚拟局域网联机。';
  box.appendChild(title);
  urls.forEach(function(url){
    var row=document.createElement('div');row.className='lri-row';
    var code=document.createElement('code');code.textContent=url;row.appendChild(code);
    var btn=document.createElement('button');btn.type='button';btn.className='lri-copy';btn.textContent='复制地址';
    btn.title='复制含临时邀请口令的 IPv6 远程地址';
    btn.onclick=function(){copyLanInvite(url)};
    row.appendChild(btn);box.appendChild(row);
  });
  if(urls.length){
    var note=document.createElement('div');note.className='lri-note';
    note.textContent='对方打开「局域网联机」，输入房间号，把完整邀请地址粘贴到「房主地址（可选）」再点加入。仅将邀请地址发给对手；连不上时请确认 Windows 防火墙和路由器 IPv6 防火墙允许本机 TCP '+Net.lanInfo.port+' 入站。';
    box.appendChild(note);
  }
}
$('lobbyGo').onclick=function(){
  Net.send({type:'go'});
  startRoster(Net.role==='host'?'host':'guest');
};
