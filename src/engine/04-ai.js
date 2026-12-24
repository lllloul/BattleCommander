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
