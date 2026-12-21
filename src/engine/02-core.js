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
