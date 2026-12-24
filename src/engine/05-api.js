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
