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
      return target.cells.some(function (c) { return Math.abs(c.x - t.ax) <= 3 && Math.abs(c.y - t.ay) <= 3; });
    });
  }
  function repairCost(P, target) { return repairTruckCover(P, target) ? 1 : 2; }
  function wingCells(u) { var f = u && WING_FRAC[u.key]; return f ? u.cells.filter(function (c) { return c.frac === f; }) : []; }

  function snapBoard(board) {
    return board.units.map(function (u) {
      return { key: u.key, name: u.name, hp: HP, rot: u.rot, ax: u.ax, ay: u.ay,
        cells: u.cells.map(function (c) { return { x: c.x, y: c.y, hit: false, core: c.core, center: c.center }; }) };
    });
  }

  // ---------------------------------------------------------------- Board
  function Board(cols, rows) { this.cols = cols || COLS; this.rows = rows || ROWS; this.units = []; this.grid = new Map(); this.wrecks = []; }
  Board.prototype.canPlace = function (cells) {
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.x < 0 || c.x >= this.cols || c.y < 0 || c.y >= this.rows || this.grid.has(ck(c.x, c.y))) return false;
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
    if (u.key === 'balloon') return { occup: true, damaged: false, destroyed: false, unit: u, guarded: true };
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
  function newPlayer(cols, rows) {
    return { board: new Board(cols, rows), k: K_PER_ROUND, acted: new Set(), attackedBy: new Set(),
      kPenaltyNext: 0,
      idleCount: 0, turnActive: false,
      transportPending: false, transportDone: false,
      awacsTrig: null, jamZones: [], awacsCounterCdUntil: 0,
      know: { hit: new Set(), miss: new Set(), dmg: new Set(), attacked: new Set(), wrecks: new Set() } };
  }
