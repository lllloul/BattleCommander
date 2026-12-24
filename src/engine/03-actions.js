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
