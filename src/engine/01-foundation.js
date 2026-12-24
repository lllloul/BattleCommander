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
