/* ===== src/engine/01-foundation.js · 常量、单位/价格/预算定义、棋盘工具与 Board、newPlayer ===== */
/* 空战指挥官（改编版）规则引擎 v1.0 —— 浏览器与 Node 共用
 * 规则依据：规则v1.0；反击改为免费（对话最终确认）。
 * 坐标：x 向右、y 向下；(0,0) 为放置锚点。耐久 12 点。
 */
(function (global) {
  'use strict';

  var COLS = 26, ROWS = 36, HP = 12, K_PER_ROUND = 2;
  var FRAC = { '1/1': 12, '1/2': 6, '1/3': 4, '1/4': 3, '1/6': 2 };

  // 每格：[dx, dy, 1/x, 是否核心]
  var UNITS = {
    bomber: {
      key: 'bomber', name: '轰炸机', short: '轰', color: '#6fae52', cost: 1, price: 30, cap: 6,
      cells: [[0, -1, '1/1', 0], [-2, 0, '1/4', 0], [-1, 0, '1/4', 0], [0, 0, '1/2', 1], [1, 0, '1/4', 0], [2, 0, '1/4', 0],
        [0, 1, '1/2', 1], [0, 2, '1/2', 1], [-1, 3, '1/4', 0], [0, 3, '1/4', 0], [1, 3, '1/4', 0]]
    },
    fighter: {
      key: 'fighter', name: '战斗机', short: '战', color: '#d4ac3c', cost: 2, price: 25, cap: 6,
      cells: [[0, -1, '1/1', 0], [-1, 0, '1/2', 0], [0, 0, '1/1', 1], [1, 0, '1/2', 0],
        [-1, 1, '1/2', 0], [0, 1, '1/1', 0], [1, 1, '1/2', 0]]
    },
    recon: {
      key: 'recon', name: '侦察机', short: '侦', color: '#3fa6b4', cost: 1, price: 20, cap: 4,
      cells: [[0, -1, '1/1', 0], [-2, 0, '1/4', 0], [-1, 0, '1/4', 0], [0, 0, '1/2', 1], [1, 0, '1/4', 0], [2, 0, '1/4', 0],
        [0, 1, '1/2', 1], [-1, 2, '1/4', 0], [0, 2, '1/4', 0], [1, 2, '1/4', 0]]
    },
    awacs: {
      key: 'awacs', name: '预警机', short: '警', color: '#5a9bd8', cost: 1, price: 22, cap: 4,
      // 黄色中心格 (0,0) 为预警中心；整机同色，仅用 center 标记判定预警区
      cells: [[0, -2, '1/1', 0],
        [-1, -1, '1/3', 0], [0, -1, '1/3', 0], [1, -1, '1/3', 0],
        [-2, 0, '1/4', 0], [-1, 0, '1/3', 0], [0, 0, '1/3', 0, 1], [1, 0, '1/3', 0], [2, 0, '1/4', 0],
        [-1, 1, '1/3', 0], [0, 1, '1/3', 0], [1, 1, '1/3', 0],
        [0, 2, '1/4', 0],
        [-1, 3, '1/4', 0], [0, 3, '1/4', 0], [1, 3, '1/4', 0]]
    },
    repairtruck: {
      key: 'repairtruck', name: '维修车', short: '修', color: '#c9a45c', cost: 0, price: 45, cap: 2,
      // 3.10 新单位：单格 1/1（任意一次命中即击毁）；存活时以它为中心的 7×7 范围内，修理目标单位只需 1K
      cells: [[0, 0, '1/1', 0]]
    },
    balloon: {
      key: 'balloon', name: '防空气球', short: '球', color: '#a8b9c9', cost: 0, price: 5, cap: 4,
      // 3.19：防空气球只有在被选为攻击中心时才会被击破（其他命中/溅射/反击均不能击毁）。
      cells: [[0, 0, '1/1', 0]]
    },
    strat: {
      key: 'strat', name: '战略轰炸机', short: '略', color: '#9a6cc0', cost: 2, price: 60, cap: 1,
      cells: [[0, -3, '1/3', 0], [1, -3, '1/3', 0], [0, -2, '1/3', 0], [1, -2, '1/3', 0],
        [-1, -1, '1/6', 0], [0, -1, '1/4', 0], [1, -1, '1/4', 0], [2, -1, '1/6', 0],
        [-3, 0, '1/6', 0], [-2, 0, '1/6', 0], [-1, 0, '1/6', 0], [0, 0, '1/4', 0], [1, 0, '1/4', 0], [2, 0, '1/6', 0], [3, 0, '1/6', 0], [4, 0, '1/6', 0],
        [0, 1, '1/4', 0], [1, 1, '1/4', 0], [0, 2, '1/4', 0], [1, 2, '1/4', 0],
        [-1, 3, '1/6', 0], [0, 3, '1/6', 0], [1, 3, '1/6', 0], [2, 3, '1/6', 0]]
    },
    missile: { key: 'missile', name: '防空导弹', short: '弹', color: '#c0524a', cost: 0, price: 25, cap: 3, cells: [[0, 0, null, 0]] },
    decoy: { key: 'decoy', name: '诱饵', short: '饵', color: '#c08244', cost: 0, price: 8, cap: 3, cells: [[0, 0, null, 0]] },
    transport: {
      key: 'transport', name: '运输机', short: '运', color: '#7fd6c2', cost: 0, price: 0, cap: 0,
      cells: [
        [-1, -3, '1/2', 1], [0, -3, '1/2', 0],
        [-1, -2, '1/2', 0], [0, -2, '1/2', 0],
        [-4, -1, '1/6', 0], [-3, -1, '1/6', 0], [-2, -1, '1/6', 0], [-1, -1, '1/4', 0], [0, -1, '1/4', 0], [1, -1, '1/6', 0], [2, -1, '1/6', 0], [3, -1, '1/6', 0],
        [-3, 0, '1/6', 0], [-2, 0, '1/6', 0], [-1, 0, '1/4', 0], [0, 0, '1/4', 0], [1, 0, '1/6', 0], [2, 0, '1/6', 0],
        [-1, 1, '1/4', 0], [0, 1, '1/4', 0],
        [-1, 2, '1/4', 0], [0, 2, '1/4', 0],
        [-3, 3, '1/6', 0], [-2, 3, '1/6', 0], [-1, 3, '1/6', 0], [0, 3, '1/6', 0], [1, 3, '1/6', 0], [2, 3, '1/6', 0]
      ]
    }
  };

  var CLASSIC = { bomber: 4, fighter: 4, recon: 3, strat: 1, missile: 2, decoy: 1 };
  // v3.33.1：三张标准地图的默认编队不再相同。小图延续经典；中图补上预警/维修/气球；
  // 大图进一步扩充轰炸机、战斗机、预警机等重装编队。三者均在各自预算内且满足编队规则。
  var MAP_DEFAULT_ROSTERS = {
    small: CLASSIC,
    medium: { bomber: 4, fighter: 5, recon: 4, awacs: 1, repairtruck: 2, balloon: 2, strat: 1, missile: 2, decoy: 2 },
    large: { bomber: 6, fighter: 6, recon: 4, awacs: 2, repairtruck: 2, balloon: 4, strat: 1, missile: 3, decoy: 3 }
  };
  function defaultRosterCounts(cols, rows) {
    var area = (cols || COLS) * (rows || ROWS);
    var src = area >= 3000 ? MAP_DEFAULT_ROSTERS.large : area >= 1500 ? MAP_DEFAULT_ROSTERS.medium : MAP_DEFAULT_ROSTERS.small;
    return Object.assign({}, src);
  }
  var ATTACK = ['bomber', 'fighter', 'strat'];
  // 资金系统：价格（$）由原权重 ×10 得出；编队总价不得超过地图预算
  var PRICES = { bomber: 30, fighter: 25, recon: 20, awacs: 22, repairtruck: 45, balloon: 5, strat: 60, missile: 25, decoy: 8 };
  var CAPS = { bomber: 6, fighter: 6, recon: 4, awacs: 4, repairtruck: 2, balloon: 4, strat: 1, missile: 3, decoy: 3 };
  // 3.11 起实际生效的编队数量上限（仅标准对局；自定义 PvE 不限制；其余单位仍不设上限）
  var ROSTER_LIMITS = { repairtruck: 2, balloon: 4 };
  // 防空气球：机翼 = 攻击机对应 fraction 的格子（轰炸机 1/4、战斗机 1/2、战略轰炸机 1/6）
  var WING_FRAC = { bomber: '1/4', fighter: '1/2', strat: '1/6' };
  var ROSTER = { min: 4, aiGap: 30 };
  var MAP_BUDGET = { small: 450, medium: 600, large: 750 };
  // 轰炸机规则：攻击后休整 1 个完整回合（跳过一次自己的回合，再下一回合恢复可攻击）
  var BOMBER_REST_ROUNDS = 1;
  function budgetCap(cols, rows) {
    var area = (cols || COLS) * (rows || ROWS);
    if (area >= 3000) return MAP_BUDGET.large;   // 52×72 → $750
    if (area >= 1500) return MAP_BUDGET.medium;  // 39×54 → $600
    return MAP_BUDGET.small;                     // 26×36 → $450
  }

  // v3.27：侦察机基础侦察的覆盖条数随地图尺寸线性放大（按中心半径四舍五入到奇数，保持居中/对称）。
  // 基准小图 26×36：横向整行扫描盖 7 行，纵向整列扫描盖 5 列；核心受损分别为 5 / 3。
  // 中图 39×54（1.5×）→ 11 行 / 7 列（受损 7 / 5）；大图 52×72（2×）→ 13 行 / 9 列（受损 9 / 5）。
  // 自定义地图：横扫按 rows/36、纵扫按 cols/26 放大（不缩到基准以下）；预警机的静默基础侦察共用此范围。
  function reconBasicSpan(cols, rows, dir, damaged) {
    var base = dir === 'H' ? (damaged ? 5 : 7) : (damaged ? 3 : 5);
    var ratio = dir === 'H' ? (rows || 36) / 36 : (cols || 26) / 26;
    if (!(ratio > 1)) return base;
    var radius = Math.round(((base - 1) / 2) * ratio);
    return radius * 2 + 1;
  }

  function rosterStats(counts) {
    var n = 0, total = 0;
    Object.keys(PRICES).forEach(function (k) { var c = counts[k] || 0; n += c; total += c * PRICES[k]; });
    return { n: n, total: total };
  }
  function rosterLegal(counts, cols, rows, budgetOverride) {
    var s = rosterStats(counts), errs = [];
    var budget = (budgetOverride != null && !isNaN(budgetOverride)) ? Number(budgetOverride) : budgetCap(cols, rows);
    var isCustom = (budgetOverride != null && !isNaN(budgetOverride));
    if (s.n < ROSTER.min) errs.push('至少 ' + ROSTER.min + ' 架');
    if ((counts.bomber || 0) < 1) errs.push('至少 1 架轰炸机');
    if ((counts.recon || 0) < 1) errs.push('至少 1 架侦察机');
    if (!isCustom) {
      Object.keys(ROSTER_LIMITS).forEach(function (k) {
        if ((counts[k] || 0) > ROSTER_LIMITS[k]) errs.push((UNITS[k] ? UNITS[k].name : k) + '每场最多带 ' + ROSTER_LIMITS[k] + ' 个');
      });
    }
    if (s.total > budget) errs.push('总价 $' + s.total + ' 超过预算 $' + budget);
    return { ok: errs.length === 0, errors: errs, stats: s };
  }

  function inB(x, y) { return x >= 0 && x < COLS && y >= 0 && y < ROWS; }
  function ck(x, y) { return x + ',' + y; }
  function parseKey(k) { var a = k.split(','); return [parseInt(a[0], 10), parseInt(a[1], 10)]; }
  function rotate(dx, dy, r) {
    switch (r) {
      case 90: return [-dy, dx];
      case 180: return [-dx, -dy];
      case 270: return [dy, -dx];
      default: return [dx, dy];
    }
  }
  function normRot(r) { return ((r % 360) + 360) % 360; }
  function other(p) { return p === 'A' ? 'B' : 'A'; }

  function transportAlive(P) {
    return P.board.units.some(function (u) { return u.alive && u.key === 'transport'; });
  }
  function roundK(P) { return transportAlive(P) ? K_PER_ROUND + 1 : K_PER_ROUND; }

  // 3.19：友方普通轰炸机 / 侦察机在开局时存在、现在全部被击毁的判定。
  // 用 initial 记录避免测试里未编队的空棋盘（没有携带过该机种）被误判为“全灭”。
  function initialHas(g, pid, key) {
    var arr = g.initial && g.initial[pid];
    return !!(arr && arr.some(function (u) { return u.key === key; }));
  }
  function allBombersDead(g, pid) {
    return initialHas(g, pid, 'bomber') && !g.players[pid].board.units.some(function (u) { return u.alive && u.key === 'bomber'; });
  }
  function allReconDead(g, pid) {
    return initialHas(g, pid, 'recon') && !g.players[pid].board.units.some(function (u) { return u.alive && u.key === 'recon'; });
  }
  function fighterIntelActive(g, pid) {
    return allBombersDead(g, pid) || allReconDead(g, pid);
  }
  function fighterAttackCost(g, pid) {
    return (allBombersDead(g, pid) && allReconDead(g, pid)) ? 1 : 2;
  }

  function makeUnit(id, keyName, rotation, ax, ay) {
    var spec = UNITS[keyName];
    var u = { id: id, key: keyName, name: spec.name, rot: normRot(rotation), ax: ax, ay: ay, cells: [],
      hp: HP, alive: true, cooldown: 0, prep: keyName === 'strat' ? 4 : 0, hits: 0,
      awacsCdUntil: 0, noActRound: 0 };
    for (var i = 0; i < spec.cells.length; i++) {
      var c = spec.cells[i], r = rotate(c[0], c[1], u.rot);
      u.cells.push({ x: ax + r[0], y: ay + r[1], frac: c[2], dmg: c[2] ? FRAC[c[2]] : 0, core: !!c[3], center: !!c[4], hit: false });
    }
    return u;
  }

  function coreDamaged(u) { return u.cells.some(function (c) { return c.core && c.hit; }); }
  // 预警机：黄色中心格 3×3 内任一格受损 → 预警区从 7×7 缩为 5×5
  function awacsCenterDamaged(u) { return u.cells.some(function (c) { return Math.abs(c.x - u.ax) <= 1 && Math.abs(c.y - u.ay) <= 1 && c.hit; }); }
  function awacsRadius(u) { return awacsCenterDamaged(u) ? 2 : 3; }
  function awacsCover(u, cells) {
    var r = awacsRadius(u);
    return cells.some(function (c) { return Math.abs(c[0] - u.ax) <= r && Math.abs(c[1] - u.ay) <= r; });
  }
  function awacsOf(P) { return P.board.units.filter(function (u) { return u.alive && u.key === 'awacs'; }); }
  function fighterAlive(P) { return P.board.units.some(function (u) { return u.alive && u.key === 'fighter'; }); }
  // 3.10 维修车：存活时，目标单位任意一格位于维修车为中心 7×7（|dx|≤3 且 |dy|≤3）内 → 修理目标只需 1K
  function repairTruckAlive(P) { return P.board.units.some(function (u) { return u.alive && u.key === 'repairtruck'; }); }
  function repairTruckCover(P, target) {
    var trucks = P.board.units.filter(function (u) { return u.alive && u.key === 'repairtruck'; });
    if (!trucks.length || !target || !target.cells) return false;
    return trucks.some(function (t) {
      if (terrainBoardColdwaveFrozen(P.board, t)) return false;
      return target.cells.some(function (c) { return Math.abs(c.x - t.ax) <= 3 && Math.abs(c.y - t.ay) <= 3; });
    });
  }
  function repairCost(P, target) { return repairTruckCover(P, target) ? 1 : 2; }
  function repairBlockedAt(P, x, y) { return !!(P && P.repairBlocked && P.repairBlocked.has(ck(x, y))); }
  function wingCells(u) { var f = u && WING_FRAC[u.key]; return f ? u.cells.filter(function (c) { return c.frac === f; }) : []; }

  function snapBoard(board) {
    return board.units.map(function (u) {
      return { key: u.key, name: u.name, hp: HP, rot: u.rot, ax: u.ax, ay: u.ay,
        cells: u.cells.map(function (c) { return { x: c.x, y: c.y, hit: false, core: c.core, center: c.center }; }) };
    });
  }

  // ---------------------------------------------------------------- terrain/weather v3 (per-side seeds/options)
  // 地形（静态，按种子整局生成）：城市/山地/海洋/森林。none=该方不生成任何地形或天气。
  // 天气（动态，每回合重新判定）：雷暴区/强风带/寒潮；每方每个回合最多出现两种天气。
  var TERRAIN_KINDS = ['city','mountain','ocean','forest'];
  var WEATHER_KINDS = ['thunder','wind','coldwave'];
  var TERRAIN_OPTION_KINDS = TERRAIN_KINDS.concat(WEATHER_KINDS);
  var TERRAIN = {
    thunderChance:0.35, windChance:0.15, coldwaveChance:0.12, thunderSize:3, windLength:6, thunderAttackCost:1, thunderActionCost:1,
    coldwaveMaxCells:48, maxWeatherTypes:2,
    mountainMinSize:3, mountainMaxSize:6, mountainMaxSmall:1, mountainMaxMedium:1, mountainMaxLarge:2,
    oceanMaxAreaRatio:2/3, forestMaxCells:64, forestSpreadChance:1/3, forestSpreadNeighborChance:1/3,
    oceanAttackFailChance:0.03, oceanUnitRestChance:0.03
  };
  // 森林总格数上限与地图面积成正比（26×36 基准 = 64）：39×54 = 144，52×72 = 256。
  function terrainForestMaxCells(cols,rows){
    return Math.max(4,Math.round(TERRAIN.forestMaxCells*cols*rows/(26*36)));
  }
  function terrainHashString(str){
    var h=2166136261>>>0; str=String(str);
    for(var i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); }
    return h>>>0;
  }
  function terrainSeedText(raw){ return raw==null?'':String(raw).trim(); }
  function terrainIsNone(raw){ return terrainSeedText(raw).toLowerCase()==='none'; }
  function terrainSeedValue(raw,cols,rows){
    var s=terrainSeedText(raw);
    if(!s)return terrainHashString('bc4-default|'+cols+'x'+rows);
    if(/^\d{1,10}$/.test(s))return Number(s)>>>0;
    return terrainHashString(s);
  }
  function terrainRng(seed){
    var a=seed>>>0;
    return function(){a|=0;a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
  }
  function terrainDefaultOptions(){ return {city:true,mountain:true,ocean:true,forest:true,thunder:true,wind:true,coldwave:true}; }
  function terrainNormalizeOptions(raw){
    var d=terrainDefaultOptions();
    if(raw&&typeof raw==='object')for(var i=0;i<TERRAIN_OPTION_KINDS.length;i++){var k=TERRAIN_OPTION_KINDS[i];if(Object.prototype.hasOwnProperty.call(raw,k))d[k]=!!raw[k];}
    return d;
  }
  function terrainOffTutorial(){
    try{var st=global.__DBG&&global.__DBG.S;return !!(st&&st.mode==='tutorial')}catch(e){return false}
  }
  function terrainSide(g,side){ return g&&g.terrainSides&&g.terrainSides[side]?g.terrainSides[side]:null; }
  function terrainHas(g,kind,x,y,side){
    var td=terrainSide(g,side||'A'); if(!td||!td.sets||!td.sets[kind])return false;
    return !!td.sets[kind][ck(x,y)];
  }
  function terrainTargetIn(g,kind,cells,side){
    side=side||'A';
    if(!g||!g.terrainSides)return false;
    for(var i=0;i<cells.length;i++)if(terrainHas(g,kind,cells[i][0],cells[i][1],side))return true;
    return false;
  }
  function terrainUnitIn(g,kind,u,side){
    side=side||'A';
    if(!u||!u.cells)return false;
    for(var i=0;i<u.cells.length;i++)if(terrainHas(g,kind,u.cells[i].x,u.cells[i].y,side))return true;
    return false;
  }
  // 寒潮只影响恰好占一格、且该格位于寒潮矩形内的单位（维修车/防空气球/防空导弹/诱饵）。
  // 直接读棋盘上该方的实时天气集合，单格单位移动进出寒潮后立即生效，无需额外缓存状态。
  function terrainBoardColdwaveFrozen(board,u){
    if(!board||!u||!u.cells||u.cells.length!==1)return false;
    var td=board.terrainSide;if(!td||!td.sets||!td.sets.coldwave)return false;
    var c=u.cells[0];return !!td.sets.coldwave[ck(c.x,c.y)];
  }
  function terrainColdwaveFrozen(g,u,side){
    side=side||'A';
    var P=g&&g.players&&g.players[side];if(!P||!P.board)return false;
    return terrainBoardColdwaveFrozen(P.board,u);
  }
  function terrainIsWeatherKind(kind){ return WEATHER_KINDS.indexOf(kind)>=0; }
  function terrainWeatherTypes(td){
    var out=[];if(!td)return out;
    if(td.thunder&&td.thunder.length)out.push('thunder');
    if(td.wind&&td.wind.length)out.push('wind');
    if(td.coldwave&&td.coldwave.length)out.push('coldwave');
    return out;
  }
  function terrainBoundaryCount(g,u,kind,side){
    if(!u||!u.cells)return 0;
    var n=0; for(var i=0;i<u.cells.length;i++)if(!terrainHas(g,kind,u.cells[i].x,u.cells[i].y,side))n++;
    return n;
  }
  function terrainFreeFighterAlive(g,pid){
    var us=g.players[pid].board.units;
    for(var i=0;i<us.length;i++)if(us[i].alive&&us[i].key==='fighter'&&us[i].noActRound!==g.round&&!terrainUnitIn(g,'wind',us[i],pid))return true;
    return false;
  }
  function terrainActionCost(g,u,side){ return terrainUnitIn(g,'thunder',u,side||'A')?TERRAIN.thunderActionCost:0; }
  function terrainAttackCost(g,u,cells,side){
    var extra=0, defender=other(side||'A');
    if(terrainTargetIn(g,'thunder',cells,defender))extra+=TERRAIN.thunderAttackCost;
    if(terrainUnitIn(g,'thunder',u,side||'A'))extra+=TERRAIN.thunderActionCost;
    return extra;
  }
  function terrainCityHit(g,cells,side){ return terrainTargetIn(g,'city',cells,side); }
  function terrainMountainHit(g,cells,side){ return terrainTargetIn(g,'mountain',cells,side); }
  function terrainOceanHit(g,cells,side){ return terrainTargetIn(g,'ocean',cells,side); }
  function terrainBoxText(cells){
    if(!cells||!cells.length)return '';
    var x0=cells[0][0],x1=x0,y0=cells[0][1],y1=y0;
    for(var i=1;i<cells.length;i++){x0=Math.min(x0,cells[i][0]);x1=Math.max(x1,cells[i][0]);y0=Math.min(y0,cells[i][1]);y1=Math.max(y1,cells[i][1]);}
    return '('+x0+','+y0+') - ('+x1+','+y1+')';
  }
  function terrainListToSet(list){var set={};for(var i=0;i<list.length;i++)set[ck(list[i][0],list[i][1])]=1;return set;}
  function terrainGenerateCityGroups(cols,rows,seed){
    if(cols<2||rows<2)return [];
    var rng=terrainRng(terrainHashString(seed+'|city'));
    var want=Math.max(2,Math.min(8,Math.ceil(cols*rows/800))),used={},groups=[];
    var gx=Math.ceil(Math.sqrt(want)),gy=Math.ceil(want/gx),ids=[];
    for(var gi=0;gi<gx*gy;gi++)ids.push(gi);
    for(var sh=ids.length-1;sh>0;sh--){var sj=Math.floor(rng()*(sh+1)),tmp=ids[sh];ids[sh]=ids[sj];ids[sj]=tmp}
    for(var si=0;si<ids.length&&groups.length<want;si++){
      var i=ids[si]%gx,j=Math.floor(ids[si]/gx),sx0=Math.floor(i*cols/gx),sx1=Math.floor((i+1)*cols/gx),sy0=Math.floor(j*rows/gy),sy1=Math.floor((j+1)*rows/gy);
      if(sx1-sx0<2||sy1-sy0<2)continue;
      var placed=false;
      for(var a=0;a<300&&!placed;a++){
        var x=sx0+Math.floor(rng()*(sx1-sx0-1)),y=sy0+Math.floor(rng()*(sy1-sy0-1));
        var cells=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]],ok=true;
        for(var k=0;k<cells.length;k++)if(used[ck(cells[k][0],cells[k][1])]){ok=false;break}
        if(ok){var cx=x+.5,cy=y+.5;for(var q=0;q<groups.length;q++){var pcx=groups[q][0][0]+.5,pcy=groups[q][0][1]+.5;if(Math.abs(cx-pcx)<3&&Math.abs(cy-pcy)<3){ok=false;break}}}
        if(!ok)continue;
        for(var k2=0;k2<cells.length;k2++)used[ck(cells[k2][0],cells[k2][1])]=1;
        groups.push(cells);placed=true;
      }
    }
    return groups;
  }
  function terrainGrowMountainShape(rng,w,h){
    var start=[Math.floor(rng()*w),Math.floor(rng()*h)];
    var target=Math.max(4,Math.min(w*h,Math.round(w*h*(0.55+rng()*0.4))));
    var queued={},list=[],front=[];
    function add(x,y){if(x<0||y<0||x>=w||y>=h)return;var k=ck(x,y);if(queued[k])return;queued[k]=1;front.push([x,y])}
    queued[ck(start[0],start[1])]=1;list.push(start);add(start[0]+1,start[1]);add(start[0]-1,start[1]);add(start[0],start[1]+1);add(start[0],start[1]-1);
    while(list.length<target&&front.length){
      var i=Math.floor(rng()*front.length),p=front[i];front[i]=front[front.length-1];front.pop();
      list.push(p);add(p[0]+1,p[1]);add(p[0]-1,p[1]);add(p[0],p[1]+1);add(p[0],p[1]-1);
    }
    return list;
  }
  function terrainGenerateMountainGroups(cols,rows,seed,occupied){
    var rng=terrainRng(terrainHashString(seed+'|mountain'));
    var limit=(cols*rows>=3000)?TERRAIN.mountainMaxLarge:((cols*rows>=1500)?TERRAIN.mountainMaxMedium:TERRAIN.mountainMaxSmall);
    var used={},groups=[];for(var z in occupied)used[z]=1;
    var maxW=Math.min(TERRAIN.mountainMaxSize,cols),maxH=Math.min(TERRAIN.mountainMaxSize,rows);
    for(var m=0;m<limit;m++){
      var placed=false;
      for(var a=0;a<700&&!placed;a++){
        var minW=Math.min(TERRAIN.mountainMinSize,maxW),minH=Math.min(TERRAIN.mountainMinSize,maxH);
        var w=minW+Math.floor(rng()*(maxW-minW+1)),h=minH+Math.floor(rng()*(maxH-minH+1));
        if(w<1||h<1)break;
        var shape=terrainGrowMountainShape(rng,w,h);
        var ox=Math.floor(rng()*(cols-w+1)),oy=Math.floor(rng()*(rows-h+1)),clash=false,glob=[];
        for(var i=0;i<shape.length;i++){var gx=ox+shape[i][0],gy=oy+shape[i][1];if(used[ck(gx,gy)]){clash=true;break}glob.push([gx,gy])}
        if(clash)continue;
        for(var j=0;j<glob.length;j++)used[ck(glob[j][0],glob[j][1])]=1;
        groups.push(glob);placed=true;
      }
      if(!placed)break;
    }
    return groups;
  }
  function terrainGenerateOcean(cols,rows,seed,occupied){
    var rng=terrainRng(terrainHashString(seed+'|ocean'));
    var area=cols*rows,cap=Math.floor(area*TERRAIN.oceanMaxAreaRatio);
    var target=Math.floor(rng()*(cap+1));
    if(target>cap)target=cap;
    var free=area;for(var z in occupied)free--;
    if(target>free)target=free;
    if(target<1)return [];
    var starts=[];
    for(var x=0;x<cols;x++){if(!occupied[ck(x,0)])starts.push([x,0]);if(rows>1&&!occupied[ck(x,rows-1)])starts.push([x,rows-1])}
    for(var y=1;y<rows-1;y++){if(!occupied[ck(0,y)])starts.push([0,y]);if(cols>1&&!occupied[ck(cols-1,y)])starts.push([cols-1,y])}
    if(!starts.length){for(var yy=0;yy<rows;yy++)for(var xx=0;xx<cols;xx++)if(!occupied[ck(xx,yy)])starts.push([xx,yy]);}
    if(!starts.length)return [];
    var s=starts[Math.floor(rng()*starts.length)],seen={},front=[],ocean=[];
    function add(x,y){if(x<0||y<0||x>=cols||y>=rows||occupied[ck(x,y)]||seen[ck(x,y)])return;seen[ck(x,y)]=1;front.push([x,y])}
    seen[ck(s[0],s[1])]=1;ocean.push(s);add(s[0]+1,s[1]);add(s[0]-1,s[1]);add(s[0],s[1]+1);add(s[0],s[1]-1);
    while(ocean.length<target&&front.length){var idx=Math.floor(rng()*front.length),p=front[idx];front[idx]=front[front.length-1];front.pop();ocean.push(p);add(p[0]+1,p[1]);add(p[0]-1,p[1]);add(p[0],p[1]+1);add(p[0],p[1]-1)}
    return ocean;
  }
  function terrainGenerateForest(cols,rows,seed,occupied){
    var rng=terrainRng(terrainHashString(seed+'|forest'));
    var forestMax=terrainForestMaxCells(cols,rows);
    var wantBlocks=1+Math.floor(rng()*3), total=Math.min(forestMax,32+Math.floor(rng()*Math.max(1,forestMax-31)));
    var free=cols*rows;for(var z in occupied)free--;
    if(total>free)total=free;
    if(total<1)return {groups:[],list:[]};
    var blocks=Math.min(wantBlocks,total),remaining=total,groups=[],used={},list=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(var b=0;b<blocks;b++){
      var left=blocks-b,target=Math.max(1,Math.floor(remaining/left));
      var avoid={};for(var k in occupied)avoid[k]=1;for(var k2 in used)avoid[k2]=1;
      for(var ku in used){var uq=parseKey(ku);for(var ud=0;ud<4;ud++){var unk=ck(uq[0]+dirs[ud][0],uq[1]+dirs[ud][1]);if(!used[unk])avoid[unk]=1}}
      var comps=[],compSeen={};
      for(var sy=0;sy<rows;sy++)for(var sx=0;sx<cols;sx++){
        var sk=ck(sx,sy);if(avoid[sk]||compSeen[sk])continue;
        var compQ=[[sx,sy]],comp=[];compSeen[sk]=1;
        for(var ch=0;ch<compQ.length;ch++){var cp=compQ[ch];comp.push(cp);for(var cd=0;cd<4;cd++){var cx=cp[0]+dirs[cd][0],cy=cp[1]+dirs[cd][1],ckx=ck(cx,cy);if(cx>=0&&cy>=0&&cx<cols&&cy<rows&&!avoid[ckx]&&!compSeen[ckx]){compSeen[ckx]=1;compQ.push([cx,cy])}}}
        comps.push(comp);
      }
      if(!comps.length)break;
      var valid=comps.filter(function(cp){return cp.length>=target});
      if(!valid.length){var longest=0;for(var ci=0;ci<comps.length;ci++)if(comps[ci].length>longest)longest=comps[ci].length;target=longest;valid=comps.filter(function(cp){return cp.length===longest})}
      var chosenComp=valid[Math.floor(rng()*valid.length)],startCell=chosenComp[Math.floor(rng()*chosenComp.length)];
      var seen={},front=[],g=[];seen[ck(startCell[0],startCell[1])]=1;g.push(startCell);
      for(var d0=0;d0<4;d0++){var ax=startCell[0]+dirs[d0][0],ay=startCell[1]+dirs[d0][1],akk=ck(ax,ay);if(ax>=0&&ay>=0&&ax<cols&&ay<rows&&!avoid[akk]&&!seen[akk]){seen[akk]=1;front.push([ax,ay])}}
      while(g.length<target&&front.length){var idx=Math.floor(rng()*front.length),p=front[idx];front[idx]=front[front.length-1];front.pop();g.push(p);for(var d1=0;d1<4;d1++){var nx=p[0]+dirs[d1][0],ny=p[1]+dirs[d1][1],nk=ck(nx,ny);if(nx>=0&&ny>=0&&nx<cols&&ny<rows&&!avoid[nk]&&!seen[nk]){seen[nk]=1;front.push([nx,ny])}}}
      for(var gi=0;gi<g.length;gi++){used[ck(g[gi][0],g[gi][1])]=1;list.push(g[gi])}
      groups.push(g);remaining-=g.length;
      if(remaining<=0)break;
    }
    return {groups:groups,list:list};
  }
  function terrainBuildSide(cols,rows,rawSeed,rawOptions){
    var text=terrainSeedText(rawSeed),empty=terrainIsNone(text),opt=terrainNormalizeOptions(rawOptions);
    var td={rawSeed:text,seed:terrainSeedValue(text,cols,rows),empty:empty,options:opt,cities:[],cityGroups:[],mountains:[],mountainGroups:[],ocean:[],thunder:[],wind:[],coldwave:[],forest:[],forestGroups:[],forestBlind:{},forestBurnAt:{},sets:{city:{},thunder:{},wind:{},coldwave:{},mountain:{},ocean:{},forest:{}},staticSet:{},round:1};
    if(empty||terrainOffTutorial())return td;
    var occupied={};
    if(opt.city){td.cityGroups=terrainGenerateCityGroups(cols,rows,td.seed);for(var i=0;i<td.cityGroups.length;i++)for(var j=0;j<td.cityGroups[i].length;j++){var c=td.cityGroups[i][j];td.cities.push(c);occupied[ck(c[0],c[1])]=1}}
    if(opt.mountain){td.mountainGroups=terrainGenerateMountainGroups(cols,rows,td.seed,occupied);for(var a=0;a<td.mountainGroups.length;a++)for(var b=0;b<td.mountainGroups[a].length;b++){var mc=td.mountainGroups[a][b];td.mountains.push(mc);occupied[ck(mc[0],mc[1])]=1}}
    if(opt.ocean){td.ocean=terrainGenerateOcean(cols,rows,td.seed,occupied);for(var k=0;k<td.ocean.length;k++)occupied[ck(td.ocean[k][0],td.ocean[k][1])]=1}
    if(opt.forest){var fr=terrainGenerateForest(cols,rows,td.seed,occupied);td.forestGroups=fr.groups;td.forest=fr.list;for(var fi=0;fi<td.forest.length;fi++)occupied[ck(td.forest[fi][0],td.forest[fi][1])]=1}
    td.sets.city=terrainListToSet(td.cities);td.sets.mountain=terrainListToSet(td.mountains);td.sets.ocean=terrainListToSet(td.ocean);td.sets.forest=terrainListToSet(td.forest);
    for(var ss in occupied)td.staticSet[ss]=1;
    return td;
  }
  function terrainLogBoth(g,side,text,kind){
    g.addLog((side==='A'?'我方地形：':'敌方地形：')+text,kind||'round','A');
    g.addLog((side==='B'?'我方地形：':'敌方地形：')+text,kind||'round','B');
  }
  function weatherLogBoth(g,side,text,kind){
    g.addLog((side==='A'?'我方天气：':'敌方天气：')+text,kind||'round','A');
    g.addLog((side==='B'?'我方天气：':'敌方天气：')+text,kind||'round','B');
  }
  function terrainLogInitial(g){
    if(g._terrainIntroLogged)return;
    g._terrainIntroLogged=true;
    for(var si=0;si<2;si++){var side=si===0?'A':'B',td=terrainSide(g,side);
      if(td.empty){terrainLogBoth(g,side,'种子 none · 本图不生成任何地形','round');continue}
      terrainLogBoth(g,side,'种子 '+td.rawSeed+' · 城市 '+(td.options.city?td.cityGroups.length+'处'+td.cities.length+'格':'关')+' · 山地 '+(td.options.mountain?td.mountainGroups.length+'处'+td.mountains.length+'格':'关')+' · 海洋 '+(td.options.ocean?td.ocean.length+'格（≤2/3）':'关')+' · 森林 '+(td.options.forest?td.forestGroups.length+'块'+td.forest.length+'格':'关'),'round');
    }
  }
  // 寒潮形状：宽高均为正整数、面积不超过 48 格（严格小于 49 格）的所有矩形，按地图尺寸裁剪。
  // 不额外限制长边，因此 9×5、12×4、24×2 等面积合法的矩形也可能出现。
  function terrainColdwaveShapes(cols,rows){
    var out=[],maxCells=TERRAIN.coldwaveMaxCells;
    for(var w=1;w<=Math.min(cols,maxCells);w++)for(var h=1;h<=Math.min(rows,Math.floor(maxCells/w));h++)out.push([w,h]);
    return out;
  }
  function terrainRollSideWeather(g,side){
    var td=terrainSide(g,side);if(!td)return;
    td.round=g.round;td.thunder=[];td.wind=[];td.coldwave=[];
    td.sets.thunder={};td.sets.wind={};td.sets.coldwave={};
    if(td.empty||terrainOffTutorial())return;
    var blocked={};for(var z in td.staticSet)blocked[z]=1;
    var activeWeather=0,maxWeather=TERRAIN.maxWeatherTypes;
    function commitWeather(kind,cells){
      td[kind]=cells;td.sets[kind]=terrainListToSet(cells);
      for(var i=0;i<cells.length;i++)blocked[ck(cells[i][0],cells[i][1])]=1;
      activeWeather++;
    }
    var ts=TERRAIN.thunderSize;
    if(activeWeather<maxWeather&&td.options.thunder&&g.cols>=ts&&g.rows>=ts){
      var rng=terrainRng(terrainHashString(td.seed+'|thunder|'+g.round));
      if(rng()<TERRAIN.thunderChance){
        var maxX=g.cols-ts,maxY=g.rows-ts;
        for(var a=0;a<400;a++){
          var x=Math.floor(rng()*(maxX+1)),y=Math.floor(rng()*(maxY+1)),cells=[],ok=true;
          for(var dy=0;dy<ts&&ok;dy++)for(var dx=0;dx<ts;dx++){var k=ck(x+dx,y+dy);if(blocked[k]){ok=false;break}cells.push([x+dx,y+dy])}
          if(ok){commitWeather('thunder',cells);break}
        }
      }
    }
    var wl=Math.min(TERRAIN.windLength,g.cols,g.rows);
    if(activeWeather<maxWeather&&td.options.wind&&wl>=2){
      var rng2=terrainRng(terrainHashString(td.seed+'|wind|'+g.round));
      if(rng2()<TERRAIN.windChance){
        for(var t=0;t<400;t++){
          var horiz=rng2()<.5,wc=[],wok=true;
          if(horiz){var wx=Math.floor(rng2()*(g.cols-wl+1)),wy=Math.floor(rng2()*g.rows);for(var q=0;q<wl;q++)wc.push([wx+q,wy])}
          else{var wy2=Math.floor(rng2()*(g.rows-wl+1)),wx2=Math.floor(rng2()*g.cols);for(var q2=0;q2<wl;q2++)wc.push([wx2,wy2+q2])}
          for(var q3=0;q3<wc.length;q3++)if(blocked[ck(wc[q3][0],wc[q3][1])]){wok=false;break}
          if(wok){commitWeather('wind',wc);break}
        }
      }
    }
    // 固定按 雷暴区→强风带→寒潮 顺序判定；已达到两种天气时不再生成后续种类。
    if(activeWeather<maxWeather&&td.options.coldwave){
      var rng3=terrainRng(terrainHashString(td.seed+'|coldwave|'+g.round));
      if(rng3()<TERRAIN.coldwaveChance){
        var shapes=terrainColdwaveShapes(g.cols,g.rows);
        if(shapes.length){
          var shp=shapes[Math.floor(rng3()*shapes.length)],cw=shp[0],ch=shp[1];
          for(var cwa=0;cwa<400;cwa++){
            var cx=Math.floor(rng3()*(g.cols-cw+1)),cy=Math.floor(rng3()*(g.rows-ch+1)),ccells=[],cok=true;
            for(var cdy=0;cdy<ch&&cok;cdy++)for(var cdx=0;cdx<cw;cdx++){var ckey=ck(cx+cdx,cy+cdy);if(blocked[ckey]){cok=false;break}ccells.push([cx+cdx,cy+cdy])}
            if(cok){commitWeather('coldwave',ccells);break}
          }
        }
      }
    }
  }
  function terrainRollOceanRest(g){
    if(terrainOffTutorial()||g._oceanRestRollRound===g.round)return;
    g._oceanRestRollRound=g.round;
    var pool=[];
    ['A','B'].forEach(function(side){
      var td=terrainSide(g,side);if(td.empty||!td.ocean.length)return;
      g.players[side].board.units.forEach(function(u){
        if(!u.alive||u.noActRound===g.round)return;
        if(terrainBoundaryCount(g,u,'ocean',side)<=2)pool.push({u:u,side:side});
      });
    });
    if(!pool.length)return;
    if(Math.random()>=TERRAIN.oceanUnitRestChance)return;
    var pick=pool[Math.floor(Math.random()*pool.length)];pick.u.noActRound=g.round;
  }
  function terrainOceanAttackFails(g,pid,cells){
    if(g._oceanFailRound===g.round)return false;
    if(!terrainTargetIn(g,'ocean',cells,other(pid)))return false;
    if(Math.random()>=TERRAIN.oceanAttackFailChance)return false;
    g._oceanFailRound=g.round;return true;
  }
  function terrainForestBlindActive(g,side,x,y){
    var td=terrainSide(g,side);if(!td||!td.forestBlind)return false;
    var until=td.forestBlind[ck(x,y)]||0;return g.round<=until;
  }
  function terrainForestAfterAttack(g,pid,cells,damagedKeys){
    var side=other(pid),td=terrainSide(g,side);if(!td||!td.sets.forest)return;
    var inAttack={},forested=[],i;
    for(i=0;i<cells.length;i++){var k=ck(cells[i][0],cells[i][1]);inAttack[k]=1;if(td.sets.forest[k])forested.push(cells[i])}
    if(!forested.length)return;
    if(damagedKeys)for(var d=0;d<damagedKeys.length;d++)if(td.sets.forest[damagedKeys[d]])td.forestBlind[damagedKeys[d]]=Math.max(td.forestBlind[damagedKeys[d]]||0,g.round+1);
    var around={},aroundList=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(i=0;i<forested.length;i++)for(var di=0;di<4;di++){var nx=forested[i][0]+dirs[di][0],ny=forested[i][1]+dirs[di][1],nk=ck(nx,ny);if(!g.inB(nx,ny)||inAttack[nk]||around[nk])continue;around[nk]=1;aroundList.push([nx,ny])}
    var spread=false,affected=[],spreadHits=0,destroyedNames=[],planeKills=0;
    if(aroundList.length&&Math.random()<TERRAIN.forestSpreadChance){
      spread=true;
      for(i=0;i<aroundList.length;i++){
        if(Math.random()>=TERRAIN.forestSpreadNeighborChance)continue;
        var ax=aroundList[i][0],ay=aroundList[i][1],ak=ck(ax,ay),r=g.players[side].board.hit(ax,ay);
        affected.push(ak);g.players[side].attackedBy.add(ak);g.players[pid].know.attacked.add(ak);
        if(r.damaged){spreadHits++;if(td.sets.forest[ak])td.forestBlind[ak]=Math.max(td.forestBlind[ak]||0,g.round+1)}
        if(r.destroyed&&r.unit){destroyedNames.push(r.unit.name);if(r.unit.key!=='decoy'&&r.unit.key!=='balloon')planeKills++}
      }
      g.addLog('森林火势向周围扩散，波及 '+affected.length+' 个相邻格','attack');
      if(spreadHits)g.addLog('你被森林火势命中 '+spreadHits+' 格','hit',other(pid));
      destroyedNames.forEach(function(n){g.addLog('森林火势击毁：'+n,'destroy',other(pid))});
      if(planeKills)g.addLog('森林火势击毁敌方 '+planeKills+' 架（类型未知）','destroy',pid);
    }
    var burn={};for(i=0;i<forested.length;i++)burn[ck(forested[i][0],forested[i][1])]=1;
    for(i=0;i<affected.length;i++)if(td.sets.forest[affected[i]])burn[affected[i]]=1;
    var newly=0;
    for(var bk in burn){if(!td.sets.forest[bk])continue;var due=g.round+1;if(!td.forestBurnAt[bk]||due<td.forestBurnAt[bk]){td.forestBurnAt[bk]=due;newly++}}
    if(newly)g.addLog('森林被烧：'+newly+' 格将在下回合开始时消失','info');
  }
  function terrainForestRefreshGroups(td){
    td.sets.forest=terrainListToSet(td.forest);td.staticSet={};
    ['city','mountain','ocean','forest'].forEach(function(k){for(var key in td.sets[k])td.staticSet[key]=1});
    var dirs=[[1,0],[-1,0],[0,1],[0,-1]],seen={},groups=[],set=td.sets.forest;
    for(var i=0;i<td.forest.length;i++){var start=td.forest[i],sk=ck(start[0],start[1]);if(seen[sk])continue;seen[sk]=1;var q=[start],glist=[];for(var h=0;h<q.length;h++){var p=q[h];glist.push(p);for(var d=0;d<4;d++){var qx=p[0]+dirs[d][0],qy=p[1]+dirs[d][1],qk=ck(qx,qy);if(set[qk]&&!seen[qk]){seen[qk]=1;q.push([qx,qy])}}}groups.push(glist)}
    td.forestGroups=groups;
  }
  function terrainApplyForestBurns(g){
    ['A','B'].forEach(function(side){
      var td=terrainSide(g,side);if(!td||!td.forestBurnAt)return;
      var due={},any=false;for(var k in td.forestBurnAt)if(g.round>=td.forestBurnAt[k]){due[k]=1;any=true}
      if(!any)return;
      var before=td.forest.length;
      td.forest=td.forest.filter(function(c){return !due[ck(c[0],c[1])]});
      for(var k2 in due)delete td.forestBurnAt[k2];
      if(td.forest.length===before)return;
      terrainForestRefreshGroups(td);
      terrainLogBoth(g,side,'森林被烧毁：'+(before-td.forest.length)+' 格消失','info');
    });
  }
  function terrainRollWeather(g){
    if(terrainOffTutorial())return;
    terrainApplyForestBurns(g);
    terrainRollSideWeather(g,'A');terrainRollSideWeather(g,'B');
    terrainRollOceanRest(g);
    terrainLogInitial(g);
    var any=false;
    ['A','B'].forEach(function(side){
      var td=terrainSide(g,side);
      if(td.thunder.length){any=true;weatherLogBoth(g,side,'本回合雷暴区 '+terrainBoxText(td.thunder)+'：攻击落入该区 +1K；区内飞机行动 +1K','warn')}
      if(td.wind.length){any=true;weatherLogBoth(g,side,'本回合强风带 '+terrainBoxText(td.wind)+'：不可攻击/侦察该区；区内飞机不可行动','warn')}
      if(td.coldwave.length){any=true;weatherLogBoth(g,side,'本回合寒潮 '+terrainBoxText(td.coldwave)+'：区内单格单位无法行动与发挥作用','warn')}
    });
    if(!any)g.addLog('本回合双方均无雷暴区、强风带或寒潮。','info');
  }
  function terrainView(g,side){
    side=side||'A';var td=terrainSide(g,side);if(!td)return null;
    function cp(arr){return (arr||[]).map(function(c){return [c[0],c[1]]})}
    var wth={thunder:cp(td.thunder),wind:cp(td.wind),coldwave:cp(td.coldwave)};
    return {cities:cp(td.cities),mountains:cp(td.mountains),ocean:cp(td.ocean),forest:cp(td.forest),thunder:wth.thunder,wind:wth.wind,coldwave:wth.coldwave,weather:wth,weatherTypes:terrainWeatherTypes(td),round:g.round,
      seed:td.seed,seedText:td.rawSeed,empty:!!td.empty,options:terrainNormalizeOptions(td.options),side:side,
      cfg:{thunderChance:TERRAIN.thunderChance,windChance:TERRAIN.windChance,coldwaveChance:TERRAIN.coldwaveChance,thunderSize:TERRAIN.thunderSize,windLength:TERRAIN.windLength,coldwaveMaxCells:TERRAIN.coldwaveMaxCells,maxWeatherTypes:TERRAIN.maxWeatherTypes,mountainMaxSize:TERRAIN.mountainMaxSize}};
  }

  // ---------------------------------------------------------------- Board
  function Board(cols, rows, terrainSide) {
    this.cols = cols || COLS; this.rows = rows || ROWS; this.units = []; this.grid = new Map(); this.wrecks = [];
    this.applyTerrainSide(terrainSide);
  }
  Board.prototype.applyTerrainSide = function (td) {
    this.terrainSide = td || null;
    this.cities = td && td.sets ? td.sets.city : {};
    this.mountains = td && td.sets ? td.sets.mountain : {};
    this.ocean = td && td.sets ? td.sets.ocean : {};
  };
  Board.prototype.canPlace = function (cells, keyName) {
    var noOcean = keyName === 'repairtruck' || keyName === 'decoy';
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], key = ck(c.x, c.y);
      if (c.x < 0 || c.x >= this.cols || c.y < 0 || c.y >= this.rows || this.grid.has(key) || (this.cities && this.cities[key])) return false;
      if (this.mountains && this.mountains[key] && cells.length !== 1) return false;
      if (noOcean && this.ocean && this.ocean[key]) return false;
    }
    return true;
  };
  Board.prototype.add = function (u) {
    this.units.push(u);
    for (var i = 0; i < u.cells.length; i++) this.grid.set(ck(u.cells[i].x, u.cells[i].y), u);
  };
  Board.prototype.remove = function (u, wreck) {
    u.alive = false;
    this.units = this.units.filter(function (x) { return x !== u; });
    for (var i = 0; i < u.cells.length; i++) this.grid.delete(ck(u.cells[i].x, u.cells[i].y));
    if (wreck && u.key !== 'missile' && u.key !== 'decoy' && u.key !== 'balloon') {
      this.wrecks.push({ key: u.key, cells: u.cells.map(function (c) { return { x: c.x, y: c.y }; }) });
    }
  };
  Board.prototype.byId = function (id) { return this.units.find(function (u) { return u.id === id; }); };
  Board.prototype.unitAt = function (x, y) { return this.grid.get(ck(x, y)); };
  Board.prototype.hit = function (x, y) {
    var u = this.unitAt(x, y);
    if (!u) return { occup: false, damaged: false, destroyed: false };
    // 3.19：防空气球只能由“主动攻击选其为中心”的 triggerBalloon 击破；
    // 范围溅射、战斗机/导弹反击、预警机反击等普通命中均无法伤害它。
    // 寒潮：位于寒潮内的防空气球无法发挥作用，不再拥有上述保护，可按普通单格单位被命中击毁。
    if (u.key === 'balloon' && !terrainBoardColdwaveFrozen(this, u)) return { occup: true, damaged: false, destroyed: false, unit: u, guarded: true };
    if (u.key === 'decoy') {
      u.hits++;
      if (u.hits >= 3) { this.remove(u); return { occup: true, damaged: true, destroyed: true, unit: u }; }
      return { occup: true, damaged: true, destroyed: false, unit: u };
    }
    var cell = null;
    for (var i = 0; i < u.cells.length; i++) if (u.cells[i].x === x && u.cells[i].y === y) { cell = u.cells[i]; break; }
    if (!cell) return { occup: true, damaged: false, destroyed: false, unit: u };
    if (cell.hit) return { occup: true, damaged: false, destroyed: false, unit: u, already: true };
    cell.hit = true;
    u.hp -= cell.dmg;
    if (u.hp <= 0) { this.remove(u, true); return { occup: true, damaged: true, destroyed: true, unit: u }; }
    return { occup: true, damaged: true, destroyed: false, unit: u };
  };
  Board.prototype.layout = function () {
    return this.units.map(function (u) { return { key: u.key, rot: u.rot, ax: u.ax, ay: u.ay }; });
  };

  // ---------------------------------------------------------------- Game
  function newPlayer(cols, rows, terrainSide) {
    return { board: new Board(cols, rows, terrainSide), k: K_PER_ROUND, acted: new Set(), attackedBy: new Set(),
      kPenaltyNext: 0, kPenaltyCity: false,
      idleCount: 0, turnActive: false,
      transportPending: false, transportDone: false,
      awacsTrig: null, jamZones: [], awacsCounterCdUntil: 0,
      repairBlocked: new Set(),
      know: { hit: new Set(), miss: new Set(), dmg: new Set(), attacked: new Set(), wrecks: new Set() } };
  }

/* ===== src/engine/02-core.js · Game 构造、放置/开局/自动布阵、攻击与侦察范围几何 ===== */
  function Game(cols, rows, terrainSeedA, terrainSeedB, terrainOptsA, terrainOptsB) {
    this.cols = cols || COLS; this.rows = rows || ROWS;
    if (terrainSeedA === undefined) { terrainSeedA = 'default-A|' + this.cols + 'x' + this.rows; terrainSeedB = 'default-B|' + this.cols + 'x' + this.rows; }
    else if (terrainSeedB === undefined) terrainSeedB = terrainSeedA;
    if (terrainOptsB === undefined) terrainOptsB = terrainOptsA;
    this.terrainSides = { A: terrainBuildSide(this.cols, this.rows, terrainSeedA, terrainOptsA), B: terrainBuildSide(this.cols, this.rows, terrainSeedB, terrainOptsB) };
    this.players = { A: newPlayer(this.cols, this.rows, this.terrainSides.A), B: newPlayer(this.cols, this.rows, this.terrainSides.B) };
    this.round = 1; this.turn = 'A'; this.winner = null; this.pending = []; this.log = [];
    this.reaction = null; this.winReason = null; this.idleLimit = 0;
    this.started = false; this.uid = 0;
    this._oceanFailRound = 0; this._oceanRestRollRound = 0; this._terrainIntroLogged = false;
  }
  Game.prototype.setTerrainSide = function (side, rawSeed, options) {
    var td = terrainBuildSide(this.cols, this.rows, rawSeed, options);
    this.terrainSides[side] = td;
    if (this.players && this.players[side]) this.players[side].board.applyTerrainSide(td);
    return td;
  };

  Game.prototype.err = function (m) { return { ok: false, error: m }; };
  Game.prototype.inB = function (x, y) { return x >= 0 && x < this.cols && y >= 0 && y < this.rows; };
  Game.prototype.addLog = function (text, kind, to) {
    this.log.push({ text: text, kind: kind || 'info', to: to || null });
  };
  Game.prototype.other = other;

  Game.prototype.placeTransport = function (pid, a) {
    var P = this.players[pid];
    if (this.winner) return this.err('对局已结束');
    if (this.round < 10) return this.err('第 10 回合才有运输机');
    if (!P.transportPending) return this.err('现在不能放置运输机');
    if (a && a.skip) {
      P.transportPending = false; P.transportDone = true;
      this.addLog('你跳过了运输机', 'info', pid);
      return { ok: true, skipped: true };
    }
    var rot = a ? (a.rot || 0) : 0, x = a ? a.x : 0, y = a ? a.y : 0;
    if (typeof x !== 'number' || typeof y !== 'number') return this.err('位置无效');
    var u = makeUnit(pid + '-transport', 'transport', rot, x, y);
    if (!P.board.canPlace(u.cells, u.key)) return this.err('位置放不下');
    P.board.add(u);
    P.transportPending = false; P.transportDone = true;
    P.k = Math.max(P.k, roundK(P));
    this.addLog('运输机加入战场：每回合 K 变为 3（被击毁后恢复 2）', 'info', pid);
    return { ok: true, unitId: u.id };
  };

  Game.prototype.place = function (pid, keyName, rotation, ax, ay) {
    if (this.started) return this.err('已经开战');
    if (keyName === 'transport') return this.err('运输机第 10 回合才加入');
    if (!UNITS[keyName]) return this.err('未知单位');
    var id = pid + '-' + (++this.uid);
    var u = makeUnit(id, keyName, rotation, ax, ay);
    if (!this.players[pid].board.canPlace(u.cells, keyName)) return this.err('放不下');
    this.players[pid].board.add(u);
    return { ok: true, unit: u };
  };

  Game.prototype.autoPlace = function (pid, counts) {
    counts = counts || CLASSIC;
    var board = this.players[pid].board;
    board.units.length = 0; board.grid.clear();
    var self = this;
    Object.keys(counts).forEach(function (key) {
      for (var i = 0; i < counts[key]; i++) {
        var done = false;
        for (var t = 0; t < 600 && !done; t++) {
          var rot = [0, 90, 180, 270][Math.floor(Math.random() * 4)];
          var ax = Math.floor(Math.random() * self.cols), ay = Math.floor(Math.random() * self.rows);
          var u = makeUnit(pid + '-' + (++self.uid), key, rot, ax, ay);
          if (board.canPlace(u.cells, key)) { board.add(u); done = true; }
        }
      }
    });
    return board.units.length;
  };

  Game.prototype.start = function () {
    this.started = true;
    this.initial = { A: snapBoard(this.players.A.board), B: snapBoard(this.players.B.board) };
    this.round = 1; this.turn = 'A'; this.winner = null; this.pending = [];
    this.players.A.k = K_PER_ROUND; this.players.B.k = K_PER_ROUND;
    this.players.A.kPenaltyNext = 0; this.players.B.kPenaltyNext = 0;
    this.players.A.kPenaltyCity = false; this.players.B.kPenaltyCity = false;
    this.players.A.repairBlocked = new Set(); this.players.B.repairBlocked = new Set();
    this.players.A.acted = new Set(); this.players.B.acted = new Set();
    this.players.A.idleCount = 0; this.players.B.idleCount = 0;
    this.players.A.turnActive = false; this.players.B.turnActive = false;
    this.winReason = null; this.idleLimit = 0;
    this._oceanFailRound = 0; this._oceanRestRollRound = 0; this._terrainIntroLogged = false;
    this.addLog('战斗开始。你只有 2K，先侦察还是先盲炸？', 'round');
    terrainRollWeather(this);
  };

  Game.prototype.attackCells = function (u, x, y, dir) {
    var cells = [];
    if (u.key === 'fighter') { cells.push([x, y]); }
    else if (u.key === 'strat') {
      for (var dx = -2; dx <= 2; dx++) for (var dy = -2; dy <= 2; dy++) {
        if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
        if (this.inB(x + dx, y + dy)) cells.push([x + dx, y + dy]);
      }
    } else if (u.key === 'bomber') {
      var n = coreDamaged(u) ? 2 : 3;
      if (n === 3) {
        for (var i = -1; i <= 1; i++) {
          var nx = dir === 'H' ? x + i : x, ny = dir === 'H' ? y : y + i;
          if (this.inB(nx, ny)) cells.push([nx, ny]);
        }
      } else {
        cells.push([x, y]);
        var nx2 = dir === 'H' ? x + 1 : x, ny2 = dir === 'H' ? y : y + 1;
        if (this.inB(nx2, ny2)) cells.push([nx2, ny2]);
      }
    }
    return cells;
  };

  // 3.12 自杀式攻击：以选中格为中心的 7×7 全范围（不挖角），超出棋盘的部分忽略
  Game.prototype.suicideCells = function (x, y) {
    var cells = [];
    for (var dx = -3; dx <= 3; dx++) for (var dy = -3; dy <= 3; dy++) {
      if (this.inB(x + dx, y + dy)) cells.push([x + dx, y + dy]);
    }
    return cells;
  };

  Game.prototype.reconCells = function (u, x, y, dir, basic) {
    var cells = [], i, d;
    if (basic) {
      var h = reconBasicSpan(this.cols, this.rows, 'H', coreDamaged(u));
      var v = reconBasicSpan(this.cols, this.rows, 'V', coreDamaged(u));
      if (dir === 'H') {
        var half = (h - 1) / 2;
        for (d = -half; d <= half; d++) { var yy = y + d; if (!this.inB(0, yy)) continue; for (i = 0; i < this.cols; i++) cells.push([i, yy]); }
      } else {
        var half2 = (v - 1) / 2;
        for (d = -half2; d <= half2; d++) { var xx = x + d; if (!this.inB(xx, 0)) continue; for (i = 0; i < this.rows; i++) cells.push([xx, i]); }
      }
    } else {
      for (var dx = -3; dx <= 3; dx++) for (var dy = -3; dy <= 3; dy++) if (this.inB(x + dx, y + dy)) cells.push([x + dx, y + dy]);
    }
    return cells;
  };

/* ===== src/engine/03-actions.js · Game.act：攻击/侦察/反击/预警机/运输机/导弹/诱饵/结束回合与 viewFor ===== */
  Game.prototype.act = function (pid, a) {
    if (!a) return this.err('空行动');
    if (a.type === 'counter') return this.doCounter(pid, a.targets);
    if (this.reaction) {
      if (a.type === 'awacs' && pid === this.reaction.pid) return this.doAwacsReaction(pid, a);
      return this.err('请先处理预警机反击');
    }
    if (a.type === 'awacs') return this.err('现在没有预警机反击');
    if (this.winner) return this.err('对局已结束');
    if (a.type === 'transport') return this.placeTransport(pid, a);
    if (this.pending.length) return this.err('请先处理反击');
    if (!this.started) return this.err('还没开始');
    if (this.turn !== pid) return this.err('还没轮到你');
    var P = this.players[pid];
    if (a.type === 'endTurn') return this.endTurn(pid);
    if (a.type === 'repair') {
      var cell = null, target = P.board.unitAt(a.x, a.y);
      if (!target) return this.err('这里没有你的单位');
      if (terrainUnitIn(this, 'wind', target, pid)) return this.err('强风带内的飞机不可行动');
      for (var i = 0; i < target.cells.length; i++) if (target.cells[i].x === a.x && target.cells[i].y === a.y) cell = target.cells[i];
      if (!cell || !cell.hit) return this.err('这一格没有受损');
      if (repairBlockedAt(P, a.x, a.y)) return this.err('这一格被战略轰炸命中，本回合无法修理');
      var baseRepairK = repairCost(P, target), repairTax = terrainActionCost(this, target, pid), repairK = baseRepairK + repairTax;
      if (P.k < repairK) return this.err('K 不足（修理要 ' + repairK + 'K）');
      P.k -= repairK; P.acted.add(target.id);
      cell.hit = false; target.hp = Math.min(HP, target.hp + cell.dmg);
      this.addLog('修复了 ' + target.name + ' 的一格（+' + cell.dmg + ' 耐久）' + (baseRepairK === 1 ? ' · 维修车支援仅 1K' : '') + (repairTax ? ' · 雷暴区行动 +1K' : ''), 'repair', pid);
      this.postAction(pid);
      return { ok: true, cost: repairK, repairK: repairK };
    }
    var u = P.board.byId(a.unitId);
    if (!u || !u.alive) return this.err('单位不存在');
    if (P.acted.has(u.id)) return this.err('该单位本回合已行动过');
    if (u.noActRound === this.round) return this.err('该单位本回合不可行动');
    if (terrainUnitIn(this, 'wind', u, pid)) return this.err('强风带内的飞机不可行动');
    if (terrainBoardColdwaveFrozen(P.board, u)) return this.err('寒潮内的一格单位无法行动');
    if (a.type === 'speedup') {
      if (u.key !== 'strat') return this.err('只有战略轰炸机可以加速');
      if (u.prep <= 0) return this.err('已经准备完毕');
      var speedTax = terrainActionCost(this, u, pid), speedCost = 1 + speedTax;
      if (P.k < speedCost) return this.err('K 不足');
      P.k -= speedCost; P.acted.add(u.id); u.prep = Math.max(0, u.prep - 1);
      this.addLog(u.name + ' 加速准备，剩余 ' + u.prep + ' 回合' + (speedTax ? '（雷暴区行动 +1K）' : ''), 'info', pid);
      this.postAction(pid);
      return { ok: true };
    }
    if (a.type === 'move') {
      if (u.key === 'repairtruck') {
        var truckCost = 2 + terrainActionCost(this, u, pid);
        if (P.k < truckCost) return this.err('K 不足（维修车移动要 ' + truckCost + 'K）');
        var txr = a.x, tyr = a.y;
        if (!this.inB(txr, tyr)) return this.err('目标越界');
        if (txr === u.ax && tyr === u.ay) return this.err('原地不动');
        if (P.board.grid.has(ck(txr, tyr))) return this.err('目标格有单位');
        P.k -= truckCost; P.acted.add(u.id);
        P.board.grid.delete(ck(u.ax, u.ay));
        u.ax = txr; u.ay = tyr;
        u.cells.forEach(function (c) { c.x = txr; c.y = tyr; });
        P.board.grid.set(ck(txr, tyr), u);
        this.addLog('维修车移动到 (' + txr + ',' + tyr + ')（消耗 ' + truckCost + 'K' + (truckCost > 2 ? ' · 雷暴区 +1K' : '') + '）', 'move', pid);
        this.postAction(pid);
        return { ok: true };
      }
      if (u.key !== 'decoy') return this.err('只有诱饵可以移动');
      var tx = a.x, ty = a.y;
      if (!this.inB(tx, ty)) return this.err('目标越界');
      if (tx === u.ax && ty === u.ay) return this.err('原地不动');
      if (tx !== u.ax && ty !== u.ay) return this.err('只能水平或竖直移动');
      if (P.board.grid.has(ck(tx, ty))) return this.err('目标格有单位');
      var sx = tx === u.ax ? 0 : (tx > u.ax ? 1 : -1);
      var sy = ty === u.ay ? 0 : (ty > u.ay ? 1 : -1);
      var cx = u.ax, cy = u.ay;
      while (cx !== tx || cy !== ty) {
        cx += sx; cy += sy;
        if (cx === tx && cy === ty) break;
        if (P.board.grid.has(ck(cx, cy))) return this.err('路径被挡住');
      }
      // 3.19：诱饵移动通常不消耗 K；雷暴区行动花费 +1K。
      var decoyTax = terrainActionCost(this, u, pid);
      if (P.k < decoyTax) return this.err('K 不足（雷暴区行动要 ' + decoyTax + 'K）');
      if (decoyTax) P.k -= decoyTax;
      P.acted.add(u.id);
      P.board.grid.delete(ck(u.ax, u.ay));
      u.ax = tx; u.ay = ty;
      u.cells.forEach(function (c) { c.x = tx; c.y = ty; });
      P.board.grid.set(ck(tx, ty), u);
      this.addLog('诱饵移动到 (' + tx + ',' + ty + ')（' + (decoyTax ? '雷暴区行动 1K' : '0K') + '）', 'info', pid);
      this.postAction(pid);
      return { ok: true };
    }
    if (a.type === 'jam') {
      if (u.key !== 'awacs') return this.err('只有预警机可以干扰');
      var jamCost = 1 + terrainActionCost(this, u, pid);
      if (P.k < jamCost) return this.err('K 不足（干扰要 ' + jamCost + 'K）');
      var jx = a.x, jy = a.y;
      if (!this.inB(jx, jy)) return this.err('干扰区域越界');
      var jcells = [];
      for (var jdx = -1; jdx <= 1; jdx++) for (var jdy = -1; jdy <= 1; jdy++) {
        if (this.inB(jx + jdx, jy + jdy)) jcells.push([jx + jdx, jy + jdy]);
      }
      P.k -= jamCost; P.acted.add(u.id);
      P.jamZones = P.jamZones || [];
      P.jamZones.push({ cx: jx, cy: jy, cells: jcells, round: this.round, awacsId: u.id });
      this.addLog('预警机部署干扰：以 (' + jx + ',' + jy + ') 为中心的 3×3 区域，下回合敌方普通侦察在该区域把已攻击格显示为未命中蓝点（不提示干扰）；高级侦察提示结果不完整', 'awacs', pid);
      this.postAction(pid);
      return { ok: true };
    }
    if (a.type === 'recon') {
      if (u.key !== 'recon' && u.key !== 'awacs') return this.err('只有侦察机或预警机可以侦察');
      var advanced = a.mode === 'advanced';
      if (u.key === 'awacs' && advanced) return this.err('预警机只能做基础侦察');
      if (advanced && u.key === 'recon' && coreDamaged(u)) return this.err('核心受损，只能基础侦察');
      var reconTax = terrainActionCost(this, u, pid), rc = (u.key === 'awacs' ? 2 : (advanced ? 2 : 1)) + reconTax;
      if (P.k < rc) return this.err('K 不足');
      var rcells = this.reconCells(u, a.x, a.y, a.dir || 'H', u.key === 'awacs' ? true : !advanced);
      if (!rcells.length) return this.err('侦察范围不合法');
      if (terrainTargetIn(this, 'wind', rcells, other(pid))) return this.err('强风带内禁止侦察');
      P.k -= rc; P.acted.add(u.id);
      var F = this.players[other(pid)], seen = 0, undamaged = 0, empty = 0, forestBlocked = 0, reconSelf = this;
      var jams = F.jamZones || [];
      var jammedN = 0;
      function isJammed(c) { return jams.some(function (z) { return z.cells.some(function (zc) { return zc[0] === c[0] && zc[1] === c[1]; }); }); }
      rcells.forEach(function (c) {
        if (terrainForestBlindActive(reconSelf, other(pid), c[0], c[1])) { forestBlocked++; return; }
        if (isJammed(c)) {
          jammedN++;
          // 3.7 规则：普通侦察（含预警机静默基础侦察）被干扰时，区域内「已攻击过」的格子按未命中处理，
          // 显示为蓝色圆点（写入 know.miss / 取消失效的命中与受损确认），不向侦察方透露发生过干扰；
          // 高级侦察不把受干扰区域计入命中/落空/未受损目标，只提示「部分区域受干扰，结果不完整」。
          if (!advanced) {
            var jk = ck(c[0], c[1]);
            if (P.know.attacked.has(jk)) {
              P.know.miss.add(jk);
              P.know.hit.delete(jk);
              P.know.dmg.delete(jk);
              empty++;
            }
          }
          return;
        }
        var kk = ck(c[0], c[1]);
        var t = F.board.unitAt(c[0], c[1]);
        if (!t) {
          if (P.know.attacked.has(kk)) {
            P.know.miss.add(kk);
            P.know.hit.delete(kk);
            P.know.dmg.delete(kk);
            empty++;
          }
          return;
        }
        var cc = null;
        for (var j = 0; j < t.cells.length; j++) if (t.cells[j].x === c[0] && t.cells[j].y === c[1]) cc = t.cells[j];
        if (cc && cc.hit) { P.know.hit.add(kk); P.know.dmg.add(kk); P.know.miss.delete(kk); seen++; }
        else undamaged++;
      });
      var rset = {};
      rcells.forEach(function (c) { rset[ck(c[0], c[1])] = 1; });
      var wreckSeen = 0;
      F.board.wrecks.forEach(function (w) {
        if (!w.cells.some(function (c) { return rset[ck(c.x, c.y)]; })) return;
        var vis = w.cells.filter(function (c) { return !isJammed([c.x, c.y]); });
        if (!vis.length) return;
        var had = vis.some(function (c) { return P.know.wrecks.has(ck(c.x, c.y)); });
        vis.forEach(function (c) { P.know.wrecks.add(ck(c.x, c.y)); });
        if (!had) wreckSeen++;
      });
      // 高级侦察发现 7×7 内有未受损目标：两条侦察日志改用 reconwarn（前端红色高亮 + 扫描框变红颤抖）；
      // 未发现或基础侦察仍用普通 recon（青色）。
      var reconKind = (advanced && undamaged > 0) ? 'reconwarn' : 'recon';
      this.addLog('侦察：确认命中 ' + seen + ' 格、落空 ' + empty + ' 格' + (wreckSeen ? ('、发现 ' + wreckSeen + ' 架残骸') : '') + (forestBlocked ? ('、森林遮蔽 ' + forestBlocked + ' 格无法确认') : ''), reconKind, pid);
      if (advanced) this.addLog('7×7 内' + (undamaged > 0 ? '存在' : '没有') + '敌方未受损目标' + (jammedN ? '（部分区域受干扰，结果不完整）' : '') + (forestBlocked ? ('（森林遮蔽 ' + forestBlocked + ' 格无法确认，结果不完整）') : ''), reconKind);
      if (jammedN) this.addLog('预警机干扰生效：敌方侦察有 ' + jammedN + ' 格受干扰', 'awacs', other(pid));
      if (u.key === 'awacs') this.addLog('预警机静默侦察：敌方预警机不会察觉本次侦察', 'awacs', pid);
      // 预警机触发：仅普通侦察机会触发；预警机自身的侦察不会被发现
      if (u.key !== 'awacs') this.detectAwacs(pid, other(pid), rcells);
      this.postAction(pid);
      return { ok: true, seen: seen, hasUndamaged: undamaged > 0 };
    }
    if (a.type === 'attack') {
      var suicide = a.mode === 'suicide';
      if (suicide) {
        if (u.key !== 'strat' && u.key !== 'transport') return this.err('只有战略轰炸机和运输机可以发动自杀式攻击');
      } else if (u.key === 'recon' || u.key === 'awacs' || u.key === 'missile' || u.key === 'decoy' || u.key === 'transport' || u.key === 'balloon') return this.err('该单位不能攻击');
      var cost = suicide ? 2 : (u.key === 'fighter' ? fighterAttackCost(this, pid) : (u.key === 'strat' ? 2 : 1));
      if (!suicide) {
        if (u.key === 'bomber' && u.cooldown > 0) return this.err('轰炸机正在休整（本回合不可行动，下回合恢复）');
        if (u.key === 'strat' && u.prep > 0) return this.err('战略轰炸机还需准备 ' + u.prep + ' 回合');
      }
      var cells = suicide ? this.suicideCells(a.x, a.y) : this.attackCells(u, a.x, a.y, a.dir || 'H');
      if (!cells.length) return this.err('目标不合法');
      if (terrainTargetIn(this, 'wind', cells, other(pid))) return this.err('强风带内禁止攻击');
      if (terrainMountainHit(this, cells, other(pid)) && u.key !== 'fighter') return this.err('山地只能由战斗机攻击');
      var terrainExtra = terrainAttackCost(this, u, cells, pid);
      cost += terrainExtra;
      if (P.k < cost) return this.err('K 不足' + (terrainExtra ? '（雷暴区额外 +' + terrainExtra + 'K）' : (u.key === 'fighter' ? '（战斗机攻击要 ' + cost + 'K）' : '')));
      if (terrainCityHit(this, cells, other(pid))) {
        P.kPenaltyNext = (P.kPenaltyNext || 0) + 1; P.kPenaltyCity = true;
        this.addLog('误伤城市：下回合 K−1', 'bad', pid);
        this.addLog('对方误伤城市：其下回合 K−1', 'info', other(pid));
      }
      P.k -= cost; P.acted.add(u.id);
      // cooldown = 休整回合数 + 1：攻击当回合结束时先减 1，下个自己的回合仍为 1（不可攻击），
      // 该回合结束再减到 0，再下一个回合恢复；等价于「休整 1 回合 / 跳过一次自己的回合」。
      if (!suicide && u.key === 'bomber') u.cooldown = BOMBER_REST_ROUNDS + 1;
      if (!suicide && u.key === 'strat') u.prep = 4;
      this.resolveAttack(pid, u, cells, a.x, a.y, suicide);
      this.postAction(pid);
      return { ok: true, suicide: suicide };
    }
    return this.err('未知行动');
  };

  // 3.20：PvP 的「连续 N 个自己的回合不行动」需要记录本回合是否成功行动。
  // 注意先标记 turnActive 再调用原 act：某些行动（花完 K）会在原函数内经
  // postAction 立刻 endTurn，若等返回后再标记就来不及被 endTurn 看到。
  var __gameActCore = Game.prototype.act;
  Game.prototype.act = function (pid, a) {
    var P = this.players && this.players[pid];
    var before = P ? P.turnActive : false;
    var voluntary = !!(a && a.type && a.type !== 'endTurn');
    if (P && voluntary) P.turnActive = true;
    var r;
    try {
      r = __gameActCore.call(this, pid, a);
    } catch (e) {
      if (P && voluntary) P.turnActive = before;
      throw e;
    }
    if (P && voluntary) {
      if (r && r.ok) {
        if (this.idleLimit > 0) P.idleCount = 0;
      } else {
        P.turnActive = before;
      }
    }
    return r;
  };

  Game.prototype.postAction = function (pid) {
    if (this.winner) return;
    if (this.pending.length) return;
    if (this.players[pid].k <= 0) this.endTurn(pid);
  };

  // 3.11 防空气球：主动攻击的目标中心格是气球时，气球立即消失；
  // 3.21 起只在未受损的机翼格中随机选一格造成该格的伤害（不再伤害全部机翼格）。
  Game.prototype.triggerBalloon = function (pid, unit, cx, cy) {
    var P = this.players[pid], F = this.players[other(pid)];
    var b = F.board.unitAt(cx, cy);
    if (!b || !b.alive || b.key !== 'balloon') return false;
    // 寒潮：被冻住的防空气球无法发挥作用，不触发击破与机翼反击，并按普通单格单位结算命中。
    if (terrainBoardColdwaveFrozen(F.board, b)) return false;
    F.board.remove(b, false);
    this.addLog('你的 防空气球 被击破，并对攻击单位的机翼造成伤害', 'destroy', other(pid));
    var frac = WING_FRAC[unit.key];
    if (!frac) return true;
    var wing = unit.cells.filter(function (c) { return c.frac === frac && !c.hit; });
    if (!wing.length) {
      this.addLog('防空气球反击：你的 ' + unit.name + ' 机翼已无未受损格，未造成伤害', 'info', pid);
      return true;
    }
    var pick = wing[Math.floor(Math.random() * wing.length)];
    pick.hit = true;
    unit.hp -= pick.dmg;
    if (terrainHas(this, 'forest', pick.x, pick.y, pid)) { var ftd = terrainSide(this, pid); ftd.forestBlind[ck(pick.x, pick.y)] = Math.max(ftd.forestBlind[ck(pick.x, pick.y)] || 0, this.round + 1); }
    this.addLog('防空气球反击：你的 ' + unit.name + ' 机翼受到伤害：随机 1 格（-' + pick.dmg +
                ' 耐久，剩余 ' + Math.max(0, unit.hp) + '）', 'hit', pid);
    if (unit.hp <= 0) {
      P.board.remove(unit, true);
      this.addLog('你的 ' + unit.name + ' 被防空气球击毁', 'destroy', pid);
      this.addLog('防空气球反击击毁攻击单位', 'destroy', other(pid));
    }
    return true;
  };

  Game.prototype.resolveAttack = function (pid, unit, cells, centerX, centerY, suicide) {
    var self = this, F = this.players[other(pid)], P = this.players[pid];
    var resolved = cells.slice(), missile = null, logText = '', hitByKey = {};
    var intelOn = unit.key === 'fighter' && fighterIntelActive(this, pid);
    if (terrainOceanAttackFails(this, pid, cells)) {
      // 海面导致攻击失败：不提示原因，按普通的“结果未知”记录。
      cells.forEach(function (c) { F.attackedBy.add(ck(c[0], c[1])); P.know.attacked.add(ck(c[0], c[1])); });
      this.addLog('你攻击了 ' + cells.length + ' 格（' + (intelOn ? '结果立即确认' : '结果未知') + '）', 'attack', pid);
      this.addLog('对方攻击了 ' + cells.length + ' 格', 'attack', other(pid));
      if (intelOn) this.applyFighterIntel(pid, cells, cells.map(function () { return false; }));
      if (suicide && unit.alive) {
        P.board.remove(unit, false);
        this.addLog('你的 ' + unit.name + ' 执行自杀式攻击后消失', 'destroy', pid);
        this.addLog('敌方 ' + unit.name + ' 执行自杀式攻击后消失', 'destroy', other(pid));
        F.kPenaltyNext = (F.kPenaltyNext || 0) + 1;
        this.addLog('自杀式攻击余波：敌方下个回合 K−1', 'round', pid);
        this.addLog('敌方自杀式攻击余波：你的下个回合 K−1', 'round', other(pid));
        this.checkWin();
      }
      return;
    }

    // 3.11：气球触发先于导弹拦截与正常伤害；无论本次攻击是否对敌方单位造成伤害都会触发
    if (centerX != null && centerY != null) {
      var balloonTriggered = this.triggerBalloon(pid, unit, centerX, centerY);
      if (balloonTriggered) hitByKey[ck(centerX, centerY)] = 1;
    }

    // 1. 防空导弹
    var missiles = F.board.units.filter(function (m) {
      return m.alive && m.key === 'missile' && !terrainBoardColdwaveFrozen(F.board, m) && cells.some(function (c) { return Math.abs(c[0] - m.ax) <= 4 && Math.abs(c[1] - m.ay) <= 4; });
    });
    if (missiles.length) {
      missile = missiles[Math.floor(Math.random() * missiles.length)];
      F.board.remove(missile);
      this.addLog('防空导弹拦截了这次攻击！', 'missile');
      if (cells.length === 1 || unit.key === 'strat') resolved = [];
      else resolved = cells.filter(function (c) { return Math.abs(c[0] - missile.ax) > 4 || Math.abs(c[1] - missile.ay) > 4; });
      if (!resolved.length) this.addLog('攻击被完全拦截，没有造成伤害', 'missile');
      // 战斗机攻击不引发反击（导弹照常拦截，但不再产生导弹反击）
      if (unit.key !== 'fighter') this.pending.push({ pid: other(pid), kind: 'missile', count: 1, remaining: 1 });
    }

    // 2. 伤害
    var hits = 0, destroyed = [], damagedKeys = [];
    resolved.forEach(function (c) {
      var r = F.board.hit(c[0], c[1]);
      if (r.damaged) { hits++; damagedKeys.push(ck(c[0], c[1])); }
      if (r.damaged || r.already) hitByKey[ck(c[0], c[1])] = 1;
      if (r.destroyed && r.unit) destroyed.push(r.unit.name);
    });
    // 战略轰炸机普通范围攻击：被攻击区域在防守方下一回合内不能修理；其他区域仍可正常修理。
    // 被防空导弹完全拦截时 resolved 为空，本区域不会获得禁修标记。
    if (!suicide && unit.key === 'strat' && resolved.length) {
      F.repairBlocked = F.repairBlocked || new Set();
      cells.forEach(function (c) { F.repairBlocked.add(ck(c[0], c[1])); });
      this.addLog('战略轰炸余波：被炸区域在防守方下一回合内无法修理', 'round');
    }
    // 只告诉防守方“你被打了”；攻方拿不到任何命中信息，必须侦察
    if (resolved.length) {
      this.addLog('你攻击了 ' + cells.length + ' 格（' + (intelOn ? '结果立即确认' : '结果未知') + '）', 'attack', pid);
      this.addLog('对方攻击了 ' + cells.length + ' 格', 'attack', other(pid));
    }
    if (hits) this.addLog('你被命中 ' + hits + ' 格', 'hit', other(pid));
    destroyed.forEach(function (n) { self.addLog('被击毁：' + n, 'destroy', other(pid)); });
    var planeKills = destroyed.filter(function (n) { return n !== '诱饵' && n !== '防空气球'; }).length;
    if (planeKills) this.addLog('击毁敌方 ' + planeKills + ' 架（类型未知）', 'destroy', pid);
    cells.forEach(function (c) { F.attackedBy.add(ck(c[0], c[1])); });

    // 3. 知识更新：攻方只知道“自己打过这些格”，结果未知
    var K = P.know;
    cells.forEach(function (c) { K.attacked.add(ck(c[0], c[1])); });
    terrainForestAfterAttack(this, pid, cells, damagedKeys);

    // 3.19：轰炸机或侦察机任一类全灭后，战斗机攻击立即确认命中 / 未命中；
    // 两者均全灭时 fighterAttackCost() 已把攻击花费降到 1K。
    if (intelOn) {
      var intelFlags = cells.map(function (c) { return !!hitByKey[ck(c[0], c[1])]; });
      this.applyFighterIntel(pid, cells, intelFlags);
    }

    // 3.12 自杀式攻击：伤害/气球/导弹结算后，运输机或战略轰炸机消失（不留残骸），再判胜负
    if (suicide && unit.alive) {
      P.board.remove(unit, false);
      this.addLog('你的 ' + unit.name + ' 执行自杀式攻击后消失', 'destroy', pid);
      this.addLog('敌方 ' + unit.name + ' 执行自杀式攻击后消失', 'destroy', other(pid));
    }
    if (suicide) {
      F.kPenaltyNext = (F.kPenaltyNext || 0) + 1;
      this.addLog('自杀式攻击余波：敌方下个回合 K−1', 'round', pid);
      this.addLog('敌方自杀式攻击余波：你的下个回合 K−1', 'round', other(pid));
    }

    // 4. 胜负
    this.checkWin();

    // 5. 战斗机反击（免费；每次敌方攻击最多 2 架；战斗机攻击不引发反击）
    if (resolved.length && !this.winner && unit.key !== 'fighter') {
      var eligible = F.board.units.filter(function (u) {
        if (!u.alive || u.key !== 'fighter') return false;
        if (u.noActRound === self.round) return false;
        if (terrainUnitIn(self, 'wind', u, other(pid))) return false;
        var core = null;
        for (var i = 0; i < u.cells.length; i++) if (u.cells[i].core) core = u.cells[i];
        if (!core) return false;
        return resolved.some(function (c) { return Math.abs(c[0] - core.x) <= 3 && Math.abs(c[1] - core.y) <= 3; });
      });
      if (eligible.length) {
        var n = Math.min(2, eligible.length);
        this.pending.push({ pid: other(pid), kind: 'fighter', count: n, remaining: n });
        this.addLog('战斗机触发反击 ×' + n + '（免费）', 'counter');
      }
    }
  };

  // 3.19：战斗机攻击后的单格情报反馈。flags[i]=true 表示该格本次确认命中；
  // false 则按未命中记入知识（相当于对该格做一次侦察）。
  Game.prototype.applyFighterIntel = function (pid, targets, flags) {
    if (!fighterIntelActive(this, pid) || !targets || !targets.length) return null;
    var K = this.players[pid].know, hitN = 0;
    targets.forEach(function (t, i) {
      var kk = ck(t[0], t[1]);
      if (flags && flags[i]) {
        K.hit.add(kk); K.dmg.add(kk); K.miss.delete(kk); hitN++;
      } else {
        K.miss.add(kk); K.hit.delete(kk); K.dmg.delete(kk);
      }
    });
    var msg = hitN === targets.length ? '命中' : (hitN === 0 ? '未命中' : '命中 ' + hitN + ' 格 / 未命中 ' + (targets.length - hitN) + ' 格');
    this.addLog('战斗机攻击后立即确认：' + msg, hitN ? 'hit' : 'recon', pid);
    return hitN;
  };

  Game.prototype.doCounter = function (pid, targets) {
    if (!this.winner && !this.pending.length) return this.err('没有待处理的反击');
    if (!this.pending.length) return this.err('没有待处理的反击');
    var p = this.pending[0];
    if (p.pid !== pid) return this.err('不是你的反击');
    if (Array.isArray(targets) && targets.length === 0) {
      this.pending.shift();
      this.addLog('放弃反击', 'info');
      if (!this.pending.length && !this.winner) this.postAction(this.turn);
      return { ok: true, skipped: true };
    }
    if (!Array.isArray(targets) || targets.length !== p.remaining) return this.err('反击目标数量不对');
    for (var i = 0; i < targets.length; i++) if (!this.inB(targets[i][0], targets[i][1])) return this.err('目标越界');
    if (terrainTargetIn(this, 'wind', targets, other(pid))) return this.err('强风带内禁止攻击');
    if (terrainMountainHit(this, targets, other(pid)) && p.kind !== 'fighter') return this.err('山地只能由战斗机攻击');
    var foe = this.players[other(pid)], know = this.players[pid].know, self = this, killed = 0;
    var counterFlags = [], counterDamaged = [];
    if (terrainOceanAttackFails(this, pid, targets)) {
      targets.forEach(function (t) { know.attacked.add(ck(t[0], t[1])); });
      if (p.kind === 'fighter') this.applyFighterIntel(pid, targets, targets.map(function () { return false; }));
      this.pending.shift();
      this.addLog((p.kind === 'missile' ? '导弹反击' : '战斗机反击') + '（结果未知）', 'counter');
      this.checkWin();
      if (!this.pending.length && !this.winner) this.postAction(this.turn);
      return { ok: true };
    }
    targets.forEach(function (t, ti) {
      var r = foe.board.hit(t[0], t[1]);
      counterFlags[ti] = !!(r.damaged || r.already);
      know.attacked.add(ck(t[0], t[1]));
      if (r.damaged) { counterDamaged.push(ck(t[0], t[1])); self.addLog('你被反击命中', 'hit', other(pid)); }
      if (r.destroyed && r.unit) { if (r.unit.key !== 'decoy' && r.unit.key !== 'missile' && r.unit.key !== 'balloon') killed++; self.addLog('你的 ' + r.unit.name + ' 被反击击毁', 'destroy', other(pid)); }
    });
    if (killed) this.addLog('反击击毁敌方 ' + killed + ' 架（类型未知）', 'destroy', pid);
    if (p.kind === 'fighter') this.applyFighterIntel(pid, targets, counterFlags);
    terrainForestAfterAttack(this, pid, targets, counterDamaged);
    this.pending.shift();
    this.addLog((p.kind === 'missile' ? '导弹反击' : '战斗机反击') + '（结果未知）', 'counter');
    this.checkWin();
    if (!this.pending.length && !this.winner) this.postAction(this.turn);
    return { ok: true };
  };

  // 预警机触发：敌方侦察范围与预警区（7×7，中心 3×3 受损后 5×5）有重叠时记录一次预警
  Game.prototype.detectAwacs = function (pid, def, rcells) {
    var F = this.players[def];
    if (F.awacsTrig || this.reaction) return;
    // 3.25：预警反击按整队共享冷却——任一预警机成功反击后，
    // 下一次敌方回合（此处的防守方轮次）所有预警机都不再触发。
    if (this.round <= (F.awacsCounterCdUntil || 0)) return;
    if (!terrainFreeFighterAlive(this, def)) return;
    var list = awacsOf(F);
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (this.round <= (w.awacsCdUntil || 0)) continue;
      if (!awacsCover(w, rcells)) continue;
      F.awacsTrig = { awacsId: w.id, by: pid, round: this.round };
      return;
    }
  };

  // 预警机反击：敌方回合结束后、我方回合开始前；免费，任选 1 架战斗机打任意敌方 1 格
  Game.prototype.doAwacsReaction = function (pid, a) {
    var react = this.reaction;
    if (!react || react.pid !== pid) return this.err('不是你的预警机反击');
    var P = this.players[pid], foe = this.players[other(pid)];
    if (!a.counter) {
      this.reaction = null;
      this.addLog('放弃预警机反击（敌方不会发现预警机触发了效果）', 'awacs', pid);
      return { ok: true, skipped: true };
    }
    var f = P.board.byId(a.fighterId);
    if (!f || !f.alive || f.key !== 'fighter') return this.err('请选择一架存活的战斗机');
    if (f.noActRound === this.round) return this.err('该战斗机本回合不可行动');
    if (terrainUnitIn(this, 'wind', f, pid)) return this.err('强风带内的战斗机不可行动');
    if (!this.inB(a.x, a.y)) return this.err('反击目标越界');
    if (terrainTargetIn(this, 'wind', [[a.x, a.y]], other(pid))) return this.err('强风带内禁止攻击');
    var ocFailed = terrainOceanAttackFails(this, pid, [[a.x, a.y]]);
    var r = ocFailed ? { damaged: false, destroyed: false } : foe.board.hit(a.x, a.y);
    P.know.attacked.add(ck(a.x, a.y));
    if (fighterIntelActive(this, pid)) this.applyFighterIntel(pid, [[a.x, a.y]], [!!(!ocFailed && (r.damaged || r.already))]);
    if (r.damaged) this.addLog('你被反击命中', 'hit', other(pid));
    if (r.destroyed && r.unit) this.addLog('你的 ' + r.unit.name + ' 被反击击毁', 'destroy', other(pid));
    if (r.destroyed && r.unit && r.unit.key !== 'decoy' && r.unit.key !== 'missile' && r.unit.key !== 'balloon') {
      this.addLog('预警机反击击毁敌方 1 架（类型未知）', 'destroy', pid);
    }
    this.addLog('预警机引导战斗机反击（结果未知）', 'counter', pid);
    this.addLog('对方战斗机反击（结果未知）', 'counter', other(pid));
    f.noActRound = this.round;
    var w = P.board.byId(react.awacsId);
    if (w && w.alive) w.awacsCdUntil = this.round + (pid === 'B' ? 1 : 0);
    P.awacsCounterCdUntil = this.round + (pid === 'B' ? 1 : 0); // 3.25：整队共享 1 个敌方回合冷却
    this.reaction = null;
    if (!ocFailed) terrainForestAfterAttack(this, pid, [[a.x, a.y]], r.damaged ? [ck(a.x, a.y)] : []);
    this.checkWin();
    return { ok: true };
  };

  Game.prototype.endTurn = function (pid) {
    if (this.pending.length) return this.err('请先处理反击');
    if (this.winner) return this.err('对局已结束');
    if (this.turn !== pid) return this.err('还没轮到你');
    var P = this.players[pid];
    if (P.repairBlocked && P.repairBlocked.size) P.repairBlocked.clear();
    // 3.20 PvP 挂机判负：一个自己的回合内没有成功行动（仅点结束回合/超时也算），
    // 连续达到 idleLimit 次即视为投降。该规则由 PvP 房主在开局后启用 idleLimit=5。
    if (this.idleLimit > 0) {
      if (P.turnActive) P.idleCount = 0;
      else P.idleCount = (P.idleCount || 0) + 1;
      P.turnActive = false;
      if (P.idleCount >= this.idleLimit) {
        this.surrender(pid, 'inactive');
        return { ok: true, autoSurrendered: true };
      }
      if (P.idleCount > 0) {
        this.addLog((pid === 'A' ? 'A 方' : 'B 方') + '连续 ' + P.idleCount +
                    ' 个自己的回合未行动；再 ' + (this.idleLimit - P.idleCount) +
                    ' 回合将自动判负（视为投降）', 'info');
      }
    }
    P.board.units.forEach(function (u) {
      // 轰炸机：攻击当回合末先 2→1（因 BOMBER_REST_ROUNDS=1）；
      // 下个自己的回合 cd=1 不可行动，回合末 →0，再下一回合恢复。正好休整 1 回合。
      if (u.cooldown > 0) u.cooldown--;
      if (u.key === 'strat' && u.prep > 0 && !P.acted.has(u.id)) u.prep = Math.max(0, u.prep - 1);
    });
    if (pid === 'B') {
      this.round++;
      this.players.A.k = roundK(this.players.A); this.players.B.k = roundK(this.players.B);
      this.players.A.acted = new Set(); this.players.B.acted = new Set();
      this.turn = 'A';
      this.addLog('—— 第 ' + this.round + ' 回合 ——', 'round');
      if (this.round === 10) {
        ['A', 'B'].forEach(function (pid) {
          var P = this.players[pid];
          if (!P.transportDone) P.transportPending = true;
        }, this);
        this.addLog('运输机抵达：可在自己棋盘手动放置（可覆盖残骸），在场时每回合 K=3', 'round');
      }
      if (this.round === 11) {
        ['A', 'B'].forEach(function (pid) {
          var P = this.players[pid];
          if (P.transportPending) {
            P.transportPending = false; P.transportDone = true;
            this.addLog('第 10 回合结束，运输机未放置，视为放弃', 'info', pid);
          }
        }, this);
      }
      // v3.35：上一回合天气随回合结束消失；新回合按概率重新判定。
      terrainRollWeather(this);
    } else {
      this.turn = 'B';
    }
    // 3.19 自杀式攻击余波：下一位玩家的本回合 K 减少（每笔 −1，消耗后清零）
    var nextP = this.players[this.turn], kpen = nextP.kPenaltyNext || 0;
    if (kpen > 0) {
      nextP.k = Math.max(0, nextP.k - kpen);
      nextP.kPenaltyNext = 0;
      var kpenFromCity = !!nextP.kPenaltyCity; nextP.kPenaltyCity = false;
      this.addLog((kpenFromCity ? '城市误伤余波' : '自杀式攻击余波') + '：本回合 K−' + kpen + '（当前 ' + nextP.k + 'K）', 'round', this.turn);
    }
    // 干扰只持续到对方的下一个回合结束
    this.players[other(pid)].jamZones = [];
    // 预警机反击：敌方回合结束后、我方回合开始前（由防守方决定是否反击）
    var def = other(pid), trig = this.players[def].awacsTrig;
    this.players[def].awacsTrig = null;
    if (trig && !this.winner) {
      var aw = this.players[def].board.byId(trig.awacsId);
      if (aw && aw.alive && terrainFreeFighterAlive(this, def)) {
        this.reaction = { pid: def, by: pid, awacsId: aw.id, round: this.round };
        this.addLog('预警机发现敌方侦察：可在本回合开始前用战斗机反击一次（也可放弃）', 'awacs', def);
      }
    }
    return { ok: true };
  };

  // PvP 回合超时（45s）：自动放弃待处理反击 / 预警反击 / 运输机，并结束当前回合
  Game.prototype.timeout = function () {
    if (this.winner) return { ok: false, error: '对局已结束' };
    var pid = this.turn, guard = 0;
    this.addLog('回合超时：自动结束回合', 'info');
    while (this.pending.length && guard++ < 8) {
      var p = this.pending[0];
      var rr = this.doCounter(p.pid, []);
      if (!rr.ok) break;
    }
    if (this.reaction && this.reaction.pid === pid) {
      this.doAwacsReaction(pid, { counter: false });
    }
    var P = this.players[pid];
    if (P && P.transportPending) {
      this.placeTransport(pid, { skip: true });
    }
    if (this.winner) return { ok: true, ended: true };
    if (this.turn === pid) {
      var r = this.endTurn(pid);
      if (!r.ok) return { ok: false, error: r.error };
    }
    return { ok: true, timeout: true };
  };

  Game.prototype.surrender = function (pid, reason) {
    if (this.winner) return this.err('对局已结束');
    this.winner = other(pid);
    this.winReason = reason || 'surrender';
    var who = pid === 'A' ? 'A' : 'B';
    if (this.winReason === 'page_closed') {
      this.addLog(who + ' 关闭页面，视为投降，' + other(pid) + ' 获胜', 'win');
    } else if (this.winReason === 'inactive') {
      this.addLog('连续 ' + (this.idleLimit || 5) + ' 个自己的回合未行动：' + who +
                  ' 自动判负（视为投降），' + other(pid) + ' 获胜', 'win');
    } else {
      this.addLog(who + ' 投降，' + other(pid) + ' 获胜', 'win');
    }
    return { ok: true };
  };

  Game.prototype.countAttackPlanes = function (pid) {
    return this.players[pid].board.units.filter(function (u) { return u.alive && ATTACK.indexOf(u.key) >= 0; }).length;
  };

  Game.prototype.checkWin = function () {
    if (this.winner) return;
    var a = this.countAttackPlanes('A'), b = this.countAttackPlanes('B');
    if (a === 0) { this.winner = 'B'; this.winReason = 'destroyed'; this.addLog('A 的攻击性单位全部被击毁，B 获胜！', 'win'); }
    else if (b === 0) { this.winner = 'A'; this.winReason = 'destroyed'; this.addLog('B 的攻击性单位全部被击毁，A 获胜！', 'win'); }
  };

  Game.prototype.viewFor = function (pid) {
    var P = this.players[pid], F = this.players[other(pid)], self = this;
    var units = P.board.units.map(function (u) {
      return {
        id: u.id, key: u.key, name: u.name, hp: u.hp, cooldown: u.cooldown, prep: u.prep,
        acted: P.acted.has(u.id), coreDamaged: coreDamaged(u), ax: u.ax, ay: u.ay, repairK: repairCost(P, u), coldDisabled: terrainBoardColdwaveFrozen(P.board, u),
        noAct: u.noActRound === self.round, awacsCd: u.key === 'awacs' ? Math.max(0, Math.max(u.awacsCdUntil || 0, P.awacsCounterCdUntil || 0) - self.round + 1) : 0,
        cells: u.cells.map(function (c) { return { x: c.x, y: c.y, hit: c.hit, dmg: c.dmg, core: c.core, center: c.center }; })
      };
    });
    var p = this.pending[0];
    function arr(set) { return Array.from(set).map(parseKey); }
    var out = {
      round: this.round, turn: this.turn, you: pid, k: P.k, started: this.started, cols: this.cols, rows: this.rows,
      transportPending: !!P.transportPending,
      repairBlocked: arr(P.repairBlocked || new Set()),
      fighterIntel: fighterIntelActive(this, pid), fighterAttackCost: fighterAttackCost(this, pid),
      kPenaltyNext: P.kPenaltyNext || 0,
      idleCount: P.idleCount || 0, idleLimit: this.idleLimit || 0,
      wrecks: P.board.wrecks.map(function (w) { return w.cells; }),
      myAttacked: Array.from(P.attackedBy).map(parseKey),
      enemyCount: F.board.units.length,
      enemyAttack: F.board.units.filter(function (u) { return ATTACK.indexOf(u.key) >= 0; }).length,
      units: units,
      know: { hit: arr(P.know.hit), miss: arr(P.know.miss), dmg: arr(P.know.dmg), attacked: arr(P.know.attacked), wrecks: arr(P.know.wrecks) },
      pending: p ? { kind: p.kind, count: p.count, remaining: p.remaining, owner: p.pid === pid ? 'you' : 'enemy' } : null,
      reaction: (this.reaction && this.reaction.pid === pid) ? {
        by: this.reaction.by, awacsId: this.reaction.awacsId,
        fighters: P.board.units.filter(function (u) { return u.alive && u.key === 'fighter' && u.noActRound !== self.round && !terrainUnitIn(self, 'wind', u, pid); }).map(function (u) {
          return { id: u.id, name: u.name, hp: u.hp, ax: u.ax, ay: u.ay, noAct: u.noActRound === self.round };
        })
      } : null,
      jamZones: (P.jamZones || []).map(function (z) { return { cx: z.cx, cy: z.cy, cells: z.cells }; }),
      winner: this.winner ? (this.winner === pid ? 'you' : 'enemy') : null,
      winReason: this.winReason || null,
      canAct: this.turn === pid && !this.pending.length && !this.reaction && !this.winner,
      terrain: { A: terrainView(this, 'A'), B: terrainView(this, 'B') },
      log: this.log.filter(function (e) { return !e.to || e.to === pid; }).map(function (e) { return { text: e.text, kind: e.kind }; }).slice(-40)
    };
    if (this.winner) {
      var snap = function (pl) {
        return pl.board.units.map(function (u) {
          return { key: u.key, name: u.name, hp: u.hp, rot: u.rot, ax: u.ax, ay: u.ay,
            cells: u.cells.map(function (c) { return { x: c.x, y: c.y, hit: c.hit, core: c.core, center: c.center }; }) };
        });
      };
      if (this.initial) { out.reveal = { A: this.initial.A, B: this.initial.B }; }
      else { out.reveal = { A: snap(this.players.A), B: snap(this.players.B) }; }
      out.fullLog = this.log.filter(function (e) { return !e.to || e.to === pid; })
        .map(function (e) { return { text: e.text, kind: e.kind }; });
    }
    return out;
  };

/* ===== src/engine/04-ai.js · AI 策略（普通难度 + 地狱难度） ===== */
  // ---------------------------------------------------------------- AI
  // 地狱难度：AI 直接看到玩家所有单位位置（不需要侦察），目标选择优先击毁高价值/残血单位
  function hellAction(g, pid, P, F, k) {
    var ready = P.board.units.filter(function (u) { return u.alive && u.noActRound !== g.round && !P.acted.has(u.id) && !terrainUnitIn(g, 'wind', u, pid) && !terrainBoardColdwaveFrozen(P.board, u); });
    var enemy = F.board.units.filter(function (u) { return u.alive; });
    var baseVal = { strat: 5, bomber: 4, fighter: 3.2, transport: 3, recon: 2.2, repairtruck: 2.6, missile: 1.2, decoy: 1, balloon: 0.4 };
    var cellVal = {};
    enemy.forEach(function (u) {
      u.cells.forEach(function (c) {
        if (c.hit) { cellVal[c.x + ',' + c.y] = 0; return; }
        var v = baseVal[u.key] || 1;
        if (c.core) v += 1.2;
        var dmg = c.dmg || 1;
        if (u.hp <= dmg) v += 2.5;
        else if (u.hp <= 6) v += 0.8;
        cellVal[c.x + ',' + c.y] = v;
      });
    });
    function scoreCells(cells) { var t = 0; cells.forEach(function (c) { t += cellVal[c[0] + ',' + c[1]] || 0; }); return t; }
    function bestAttack(u) {
      var best = null, bestS = 0;
      var cost = u.key === 'bomber' ? 1 : (u.key === 'fighter' ? fighterAttackCost(g, pid) : 2);
      if (k < cost) return null;
      if (u.key === 'strat' || u.key === 'bomber') {
        var dirs = u.key === 'strat' ? ['H'] : ['H', 'V'];
        enemy.forEach(function (eu) {
          eu.cells.forEach(function (c) {
            dirs.forEach(function (dir) {
              var cells = g.attackCells(u, c.x, c.y, dir);
              var t = scoreCells(cells);
              if (t > bestS) { bestS = t; best = { type: 'attack', unitId: u.id, x: c.x, y: c.y, dir: dir }; }
            });
          });
        });
      } else if (u.key === 'fighter') {
        enemy.forEach(function (eu) {
          eu.cells.forEach(function (c) {
            var t = cellVal[c.x + ',' + c.y] || 0;
            if (t > bestS) { bestS = t; best = { type: 'attack', unitId: u.id, x: c.x, y: c.y }; }
          });
        });
      }
      return best;
    }
    var order = ['strat', 'bomber', 'fighter'];
    for (var i = 0; i < order.length; i++) {
      var key = order[i];
      var cand = ready.filter(function (u) {
        if (u.key !== key) return false;
        if (key === 'strat' && u.prep > 0) return false;
        if (key === 'bomber' && u.cooldown > 0) return false;
        return true;
      })[0];
      if (!cand) continue;
      var atk = bestAttack(cand);
      if (atk) return atk;
    }
    var sp = ready.filter(function (u) { return u.key === 'strat' && u.prep > 0; })[0];
    if (sp && k >= 1) return { type: 'speedup', unitId: sp.id };
    var hurt = P.board.units.filter(function (u) { return u.alive && ['missile', 'decoy'].indexOf(u.key) < 0 && u.hp <= 6; })[0];
    if (hurt) {
      for (var j = 0; j < hurt.cells.length; j++) if (hurt.cells[j].hit && !repairBlockedAt(P, hurt.cells[j].x, hurt.cells[j].y) && k >= repairCost(P, hurt)) return { type: 'repair', unitId: hurt.id, x: hurt.cells[j].x, y: hurt.cells[j].y };
    }
    var aw = ready.filter(function (u) { return u.key === 'awacs'; })[0];
    if (aw) {
      var ownA = P.board.units.filter(function (u) { return u.alive && ['bomber', 'strat', 'fighter', 'recon', 'awacs'].indexOf(u.key) >= 0; });
      if (ownA.length && k >= 1) {
        var pickA = ownA[Math.floor(Math.random() * ownA.length)];
        return { type: 'jam', unitId: aw.id, x: pickA.ax, y: pickA.ay };
      }
      if (k >= 2) return { type: 'recon', unitId: aw.id, mode: 'basic', x: Math.floor(Math.random() * g.cols), y: Math.floor(Math.random() * g.rows), dir: Math.random() < 0.5 ? 'H' : 'V' };
    }
    return null;
  }

  function hellCounter(g, pid, count) {
    var F = g.players[other(pid)];
    var cells = [];
    var vals = { strat: 5, bomber: 4, fighter: 3, transport: 3, recon: 2, missile: 1, decoy: 1 };
    F.board.units.forEach(function (u) {
      if (!u.alive) return;
      u.cells.forEach(function (c) {
        if (c.hit) return;
        var s = vals[u.key] || 1;
        if (c.core) s += 1;
        if (u.hp <= (c.dmg || 1)) s += 2;
        cells.push({ c: c, s: s });
      });
    });
    cells.sort(function (a, b) { return b.s - a.s; });
    var out = [];
    for (var i = 0; i < count; i++) {
      var pick = cells.length ? cells.splice(Math.floor(Math.random() * Math.min(3, cells.length)), 1)[0] : null;
      if (pick) out.push([pick.c.x, pick.c.y]);
      else out.push([Math.floor(Math.random() * g.cols), Math.floor(Math.random() * g.rows)]);
    }
    return out;
  }

  var AI = {
    action: function (g, pid, level) {
      var P = g.players[pid], F = g.players[other(pid)], k = P.k, dumb = level === 'easy', hard = level === 'hard';
      if (level === 'hell') return hellAction(g, pid, P, F, k);
      var ready = P.board.units.filter(function (u) { return u.alive && u.noActRound !== g.round && !P.acted.has(u.id) && !terrainUnitIn(g, 'wind', u, pid) && !terrainBoardColdwaveFrozen(P.board, u); });
      var rand = function (n) { return Math.floor(Math.random() * n); };
      var hitSet = P.know.hit, missSet = P.know.miss;
      var hits = Array.from(hitSet).map(parseKey).filter(function (c) { return !missSet.has(ck(c[0], c[1])); });
      var att = Array.from(P.know.attacked).map(parseKey);
      var unconfirmed = att.filter(function (c) { return !hitSet.has(ck(c[0], c[1])) && !missSet.has(ck(c[0], c[1])); });
      function unknownCell() {
        for (var i = 0; i < 300; i++) { var x = rand(g.cols), y = rand(g.rows); if (!missSet.has(ck(x, y))) return [x, y]; }
        return [rand(g.cols), rand(g.rows)];
      }
      function hitCell() { return hits.length ? hits[rand(hits.length)] : null; }

      var strat = ready.filter(function (u) { return u.key === 'strat' && u.prep === 0; })[0];
      if (strat && k >= 2) { var c0 = hitCell() || unknownCell(); return { type: 'attack', unitId: strat.id, x: c0[0], y: c0[1] }; }

      var recon = ready.filter(function (u) { return u.key === 'recon'; })[0];
      if (recon && k >= 1) {
        var want = unconfirmed.length > 0 || hits.length === 0;
        var chance = dumb ? 0.35 : (hard ? (want ? 0.95 : 0.45) : (want ? 0.85 : 0.3));
        if (Math.random() < chance) {
          var base = unconfirmed.length ? unconfirmed[rand(unconfirmed.length)] : (hitCell() || unknownCell());
          var adv = !dumb && hits.length > 0 && !coreDamaged(recon) && k >= 2 && Math.random() < (hard ? 0.8 : 0.5);
          return { type: 'recon', unitId: recon.id, mode: adv ? 'advanced' : 'basic', x: base[0], y: base[1], dir: Math.random() < 0.5 ? 'H' : 'V' };
        }
      }

      // 预警机：干扰（1K）或潜行基础侦察（2K，不会触发敌方预警机）
      var awacs = ready.filter(function (u) { return u.key === 'awacs'; })[0];
      if (awacs) {
        if (k >= 1 && (P.jamZones || []).length === 0 && Math.random() < (dumb ? 0.15 : (hard ? 0.55 : 0.35))) {
          var ownA = P.board.units.filter(function (u) { return u.alive && ['bomber', 'strat', 'fighter', 'recon', 'awacs'].indexOf(u.key) >= 0; });
          if (ownA.length) { var pickA = ownA[rand(ownA.length)]; return { type: 'jam', unitId: awacs.id, x: pickA.ax, y: pickA.ay }; }
        }
        if (k >= 2) {
          var wantA = unconfirmed.length > 0 || hits.length === 0;
          var chA = dumb ? 0.25 : (hard ? (wantA ? 0.8 : 0.35) : (wantA ? 0.65 : 0.25));
          if (Math.random() < chA) {
            var baseA = unconfirmed.length ? unconfirmed[rand(unconfirmed.length)] : (hitCell() || unknownCell());
            return { type: 'recon', unitId: awacs.id, mode: 'basic', x: baseA[0], y: baseA[1], dir: Math.random() < 0.5 ? 'H' : 'V' };
          }
        }
      }

      var bomber = ready.filter(function (u) { return u.key === 'bomber' && u.cooldown === 0; })[0];
      if (bomber && k >= 1) {
        if (!dumb && hits.length && Math.random() < (hard ? 0.95 : 0.75)) {
          var best = null, bestScore = -1;
          hits.slice(0, 8).forEach(function (h) {
            ['H', 'V'].forEach(function (dir) {
              var cells = g.attackCells(bomber, h[0], h[1], dir);
              var score = cells.reduce(function (s, c) {
                return s + (hitSet.has(ck(c[0], c[1])) ? 1 : 0) + (missSet.has(ck(c[0], c[1])) ? -1 : 0);
              }, 0);
              if (score > bestScore) { bestScore = score; best = { type: 'attack', unitId: bomber.id, x: h[0], y: h[1], dir: dir }; }
            });
          });
          if (best) return best;
        }
        var bc = unknownCell();
        return { type: 'attack', unitId: bomber.id, x: bc[0], y: bc[1], dir: rand(2) ? 'H' : 'V' };
      }

      var fighter = ready.filter(function (u) { return u.key === 'fighter'; })[0];
      var fighterCost = fighterAttackCost(g, pid);
      if (fighter && k >= fighterCost && (hits.length > 0 || Math.random() < (hard ? 0.75 : 0.55))) {
        var fc = hitCell() || unknownCell();
        return { type: 'attack', unitId: fighter.id, x: fc[0], y: fc[1] };
      }

      if (!dumb) {
        var hurt = P.board.units.filter(function (u) { return u.alive && ['missile', 'decoy'].indexOf(u.key) < 0 && u.hp <= 6; })[0];
        if (hurt) {
          var hc = null;
          for (var i = 0; i < hurt.cells.length; i++) if (hurt.cells[i].hit && !repairBlockedAt(P, hurt.cells[i].x, hurt.cells[i].y)) { hc = hurt.cells[i]; break; }
          if (hc && k >= repairCost(P, hurt)) return { type: 'repair', unitId: hurt.id, x: hc.x, y: hc.y };
        }
      }

      var sp = ready.filter(function (u) { return u.key === 'strat' && u.prep > 0; })[0];
      if (sp && k >= 1) return { type: 'speedup', unitId: sp.id };

      var any = ready.filter(function (u) { return ['bomber', 'fighter'].indexOf(u.key) >= 0; });
      if (any.length) {
        var u2 = any[0];
        if (u2.key === 'fighter' && k < fighterCost) return null;
        var ac = unknownCell();
        return { type: 'attack', unitId: u2.id, x: ac[0], y: ac[1], dir: 'H' };
      }
      return null;
    },
    counter: function (g, pid, count, level) {
      if (level === 'hell') return hellCounter(g, pid, count);
      var P = g.players[pid];
      var hits = Array.from(P.know.hit).map(parseKey);
      var misses = P.know.miss, out = [];
      for (var i = 0; i < count; i++) {
        var c = null;
        if (hits.length) c = hits[Math.floor(Math.random() * hits.length)];
        else {
          for (var t = 0; t < 200 && !c; t++) {
            var x = Math.floor(Math.random() * COLS), y = Math.floor(Math.random() * ROWS);
            if (!misses.has(ck(x, y))) c = [x, y];
          }
          if (!c) c = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)];
        }
        out.push(c);
      }
      return out;
    },
    awacsReaction: function (g, pid, level) {
      var P = g.players[pid];
      var fighters = P.board.units.filter(function (u) { return u.alive && u.key === 'fighter' && u.noActRound !== g.round && !terrainUnitIn(g, 'wind', u, pid) && !terrainBoardColdwaveFrozen(P.board, u); });
      if (!fighters.length) return { counter: false };
      if (level === 'easy' && Math.random() < 0.3) return { counter: false };
      var hits = Array.from(P.know.hit).map(parseKey).filter(function (c) { return !P.know.miss.has(ck(c[0], c[1])); });
      var target = null;
      if (hits.length) target = hits[Math.floor(Math.random() * hits.length)];
      if (!target) {
        for (var t = 0; t < 200 && !target; t++) {
          var x = Math.floor(Math.random() * g.cols), y = Math.floor(Math.random() * g.rows);
          if (!P.know.miss.has(ck(x, y))) target = [x, y];
        }
      }
      if (!target) target = [Math.floor(Math.random() * g.cols), Math.floor(Math.random() * g.rows)];
      return { counter: true, fighterId: fighters[0].id, x: target[0], y: target[1] };
    }
  };

/* ===== src/engine/05-api.js · Engine API 导出（module.exports / window.BG） ===== */

  var API = { COLS: COLS, ROWS: ROWS, HP: HP, K: K_PER_ROUND, FRAC: FRAC, UNITS: UNITS, CLASSIC: CLASSIC, BOMBER_REST_ROUNDS: BOMBER_REST_ROUNDS,
    ATTACK: ATTACK, PRICES: PRICES, CAPS: CAPS, ROSTER: ROSTER, ROSTER_LIMITS: ROSTER_LIMITS, WING_FRAC: WING_FRAC, MAP_BUDGET: MAP_BUDGET, rosterStats: rosterStats, rosterLegal: rosterLegal, budgetCap: budgetCap, reconBasicSpan: reconBasicSpan,
    allBombersDead: allBombersDead, allReconDead: allReconDead, fighterIntelActive: fighterIntelActive, fighterAttackCost: fighterAttackCost,
    Board: Board, Game: Game, AI: AI, makeUnit: makeUnit, coreDamaged: coreDamaged, ck: ck, inB: inB, rotate: rotate, other: other,
    repairTruckAlive: repairTruckAlive, repairTruckCover: repairTruckCover, repairCost: repairCost, repairBlockedAt: repairBlockedAt, wingCells: wingCells,
    MAP_DEFAULT_ROSTERS: MAP_DEFAULT_ROSTERS, defaultRosterCounts: defaultRosterCounts,
    TERRAIN: TERRAIN, TERRAIN_KINDS: TERRAIN_KINDS, WEATHER_KINDS: WEATHER_KINDS, TERRAIN_OPTION_KINDS: TERRAIN_OPTION_KINDS, terrainView: terrainView, terrainRollWeather: terrainRollWeather, terrainDefaultOptions: terrainDefaultOptions, terrainNormalizeOptions: terrainNormalizeOptions, terrainForestMaxCells: terrainForestMaxCells,
    terrainBuildSide: terrainBuildSide, terrainSide: terrainSide, terrainHas: terrainHas, terrainActionCost: terrainActionCost, terrainTargetIn: terrainTargetIn, terrainUnitIn: terrainUnitIn,
    terrainColdwaveFrozen: terrainColdwaveFrozen, terrainBoardColdwaveFrozen: terrainBoardColdwaveFrozen, terrainColdwaveShapes: terrainColdwaveShapes, terrainIsWeatherKind: terrainIsWeatherKind, terrainWeatherTypes: terrainWeatherTypes,
    terrainCityHit: terrainCityHit, terrainMountainHit: terrainMountainHit, terrainOceanHit: terrainOceanHit, terrainSeedValue: terrainSeedValue, terrainOceanAttackFails: terrainOceanAttackFails,
    terrainBoundaryCount: terrainBoundaryCount, terrainFreeFighterAlive: terrainFreeFighterAlive, terrainRollOceanRest: terrainRollOceanRest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.BG = API;
})(typeof window !== 'undefined' ? window : globalThis);
