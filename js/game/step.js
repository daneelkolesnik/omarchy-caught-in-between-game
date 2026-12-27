'use strict';

// ---- One step -------------------------------------------------------------------------
function update(dt) {
  if (card) {
    cardAge += dt;
    if (card.kind === 'offers') { for (let i = 0; i < 3 && card.kind === 'offers'; i++) if (wasPressed('n' + (i + 1))) chooseOffer(i); return; }
    if (card.kind === 'trade') for (let i = 0; i < 3; i++) if (wasPressed('n' + (i + 1))) chooseDeal(i);
    if (wasPressed('hold')) closeCard(true);
    else if (wasPressed('action')) closeCard(false);
    return;
  }
  if (logOpen) { historyInput(); return; }
  handleInput();
  report.played += dt;
  newsLeft -= dt;
  // Fast speeds take more steps, slow ones take shorter steps, so no step is ever longer than at 1×.
  const steps = Math.ceil(speed);
  for (let i = 0; i < steps && state === 'playing' && !card; i++) simulate(dt * RULES.pace * speed / steps);
  if (state !== 'playing') dropSave();
  else if ((_saveIn -= dt) <= 0) saveRound();
}

function simulate(dt) {
  time += dt;
  for (const what of RESOURCES) gain({ [what]: income(what) * dt });
  updateStory(); updateRavens(dt); updateGrudges(dt); updateStores(dt); updateHouses(dt); updateUnits(dt); updateBuildings(dt); updateGates(dt); updateWatch(dt); updateKeeps(dt); updateMarket(dt); updateHunger(dt); updateCarts(dt); updateBandits(dt); updateShots(dt); updateReport();
  checkLastWar();
  if (state === 'playing' && !lastWar && time >= RULES.storyLength) {
    const kept = buildings.length - 1;
    score += 500 + kept * 40;
    const friends = [0, 1, 2, 3].filter(friendly).map(h => HOUSES[h].name).join(' and ');
    endRound(true, { title: T('The war is over', 'Війну закінчено'), detail: T(`The Crossing still stands, with ${kept} buildings and the friendship of ${friends}. Renown ${formatScore(score)}.`, `Перехрестя вистояло. Будівель лишилося: ${kept}, твої друзі: ${nms([0, 1, 2, 3].filter(friendly))}. Слава ${formatScore(score)}.`) });
  }
}
