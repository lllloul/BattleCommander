'use strict';
/* ===== src/app/01-canvas.js · 棋盘 canvas、网格、单位/敌情/预览/技能范围绘制 ===== */
/* canvas */
function setCanvas(cv,cs){var d=window.devicePixelRatio||1,z=S.zoom||1;cv.dataset.cs=cs;cv.width=Math.round(COLS*cs*d);cv.height=Math.round(ROWS*cs*d);cv.style.width=(COLS*cs*z)+'px';cv.style.height=(ROWS*cs*z)+'px';var c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);cv._z=z;return c}
function cellAt(cv,e){var r=cv.getBoundingClientRect();var x=Math.floor((e.clientX-r.left)/(r.width/COLS)),y=Math.floor((e.clientY-r.top)/(r.height/ROWS));if(x<0||x>=COLS||y<0||y>=ROWS)return null;return [x,y]}
function grid(c,cs){var ts=getComputedStyle(document.body);var bg=(ts.getPropertyValue('--boardBg')||'').trim()||'#081008',ln=(ts.getPropertyValue('--boardLine')||'').trim()||'#1c2a18',bd=(ts.getPropertyValue('--canvasBorder')||'').trim()||'#46543c';c.fillStyle=bg;c.fillRect(0,0,COLS*cs,ROWS*cs);c.strokeStyle=ln;c.lineWidth=1;c.beginPath();for(var x=0;x<=COLS;x++){c.moveTo(x*cs+.5,0);c.lineTo(x*cs+.5,ROWS*cs)}for(var y=0;y<=ROWS;y++){c.moveTo(0,y*cs+.5);c.lineTo(COLS*cs,y*cs+.5)}c.stroke();c.strokeStyle=bd;c.lineWidth=1.5;c.strokeRect(.75,.75,COLS*cs-1.5,ROWS*cs-1.5)}
function fill(c,x,y,cs,col,a){c.globalAlpha=a==null?1:a;c.fillStyle=col;c.fillRect(x*cs+1,y*cs+1,cs-2,cs-2);c.globalAlpha=1}
function stroke(c,x,y,cs,col,w){c.strokeStyle=col;c.lineWidth=w||1;c.strokeRect(x*cs+1.5,y*cs+1.5,cs-3,cs-3)}
function color(k){return BG.UNITS[k]?BG.UNITS[k].color:'#888'}
function boardCS(dual){
  var vw=window.innerWidth,vh=window.innerHeight;
  // 布阵页只摆一个棋盘，按 .wrap 的实际可用空间算格子大小；
  // 否则大图（尤其自定义 80×120）沿用对战页的粗略估算并卡在 7px，
  // 棋盘总高会超出 .wrap 被裁掉，边缘若干行的悬停/点按预览就看不到。
  if(typeof $==='function'){
    var pl=$('place');
    if(pl&&!pl.classList.contains('hidden')){
      var wr=pl.querySelector('.wrap');
      if(wr&&wr.clientWidth&&wr.clientHeight){
        var fw=Math.floor((wr.clientWidth-20)/COLS),fh=Math.floor((wr.clientHeight-20)/ROWS);
        return Math.max(3,Math.min(22,Math.min(fw,fh)));
      }
    }
  }
  if(isMobile()){
    var w=(vw-22)/COLS,reserve=330,ge=$('game');
    if(ge&&!ge.classList.contains('hidden')){
      var bar=document.querySelector('#game .bar'),tabs=document.querySelector('#game .tabs');
      reserve=(bar?bar.offsetHeight:0)+(tabs?tabs.offsetHeight:0)+Math.min(Math.floor(vh*0.26),230)+14;
    }else{
      var pb=document.querySelector('#place .bar');
      if(pb&&!$('place').classList.contains('hidden'))reserve=pb.offsetHeight+20;
    }
    var h=(vh-reserve)/ROWS;
    return Math.max(6,Math.min(22,Math.floor(Math.min(w,h))));
  }
  var w2=(vw-330)/(COLS*2),h2=(vh-120)/ROWS;return Math.max(7,Math.min(22,Math.floor(Math.min(w2,h2))))
}

function showLeaderboard(){
  if(loginRequired('请先登录在线账号后查看排行榜'))return;
  var render=function(rows){
  var html='<h2>排行榜</h2><div class="lb-sub">按 PvP 胜利场数排序 · 共 '+rows.length+' 名玩家（全部显示，可滚动） · 点击玩家名查看 PvP 历史战绩</div><div class="lb">';
    if(!rows.length)html+='<div class="lbrow">还没有记录</div>';
    rows.forEach(function(r,i){
      var ai=r.ai||{games:0,wins:0},pv=r.pvp||{games:0,wins:0};
      html+='<div class="lbrow"><span>'+(i+1)+'. #'+(r.uid||'-')+' <button type="button" class="lb-name" data-history="'+escS(r.name||'')+'">'+escS(r.name||'')+'</button></span><span>PvP '+pv.games+'场 '+(pv.games?Math.round(pv.wins*100/pv.games):0)+'% · AI 积分 '+(r.aiPoints||0)+'</span></div>';
    });
    html+='</div><button id="lbClose" class="primary">关闭</button>';
    $('obox').innerHTML=html;$('overlay').classList.remove('hidden');
    $('lbClose').onclick=function(){hideOverlay()};
  };
  if(Store.online){
    fetch('/api/leaderboard').then(function(r){if(!r.ok)throw 0;return r.json()})
      .then(function(j){render(j.users||[])}).catch(function(){toast('排行榜获取失败')});
  }else{
    var rows=Object.keys(Store.users).map(function(k){return Store.users[k]});
    rows.sort(function(a,b){return (b.pvp.wins||0)-(a.pvp.wins||0)||(b.pvp.games||0)-(a.pvp.games||0)||((b.ai&&b.ai.wins)||0)-((a.ai&&a.ai.wins)||0)});
    render(rows);
  }
}

var SID=(function(){try{var s=sessionStorage.getItem('bp5_sid');if(!s){s='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);sessionStorage.setItem('bp5_sid',s)}return s}catch(e){return 's'+Math.random().toString(36).slice(2)}})();
var AI_POINTS={easy:{win:10,lose:8,name:'简单'},normal:{win:20,lose:5,name:'普通'},hard:{win:35,lose:3,name:'困难'},hell:{win:60,lose:2,name:'地狱'}};
function aiDelta(level,win){var d=AI_POINTS[level]||AI_POINTS.normal;return win?d.win:-d.lose}
