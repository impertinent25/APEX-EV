export function uniformStrategy(numActions) {
  const s = 1 / numActions;
  return Float64Array.from({ length: numActions }, () => s);
}

/** Regret matching+: estratégia atual a partir de arrependimentos acumulados. */
export function regretMatching(regret, numActions) {
  const strat = new Float64Array(numActions);
  let sum = 0;
  for (let a = 0; a < numActions; a++) {
    const v = regret[a] > 0 ? regret[a] : 0;
    strat[a] = v;
    sum += v;
  }
  if (sum <= 0) return uniformStrategy(numActions);
  for (let a = 0; a < numActions; a++) strat[a] /= sum;
  return strat;
}

export function ensureInfo(map, key, numActions) {
  let row = map.get(key);
  if (!row) {
    row = {
      regret: new Float64Array(numActions),
      strategySum: new Float64Array(numActions),
      actions: numActions
    };
    map.set(key, row);
  }
  return row;
}

export function averageStrategy(map) {
  const out = new Map();
  for (const [key, row] of map) {
    const avg = new Float64Array(row.actions);
    let sum = 0;
    for (let a = 0; a < row.actions; a++) sum += row.strategySum[a];
    if (sum <= 0) {
      out.set(key, uniformStrategy(row.actions));
      continue;
    }
    for (let a = 0; a < row.actions; a++) avg[a] = row.strategySum[a] / sum;
    out.set(key, avg);
  }
  return out;
}