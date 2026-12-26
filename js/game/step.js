'use strict';

// ---- One step -------------------------------------------------------------------------
function update(dt) {
  if (card) {
    cardAge += dt;
    if (wasPressed('hold')) closeCard(true);
    else if (wasPressed('action')) closeCard(false);
    return;
  }
  handleInput();
  newsLeft -= dt;
  // Fast speeds take more steps, slow ones take shorter steps, so no step is ever longer than at 1×.
  const steps = Math.ceil(speed);
  for (let i = 0; i < steps && state === 'playing'; i++) simulate(dt * RULES.pace * speed / steps);
  if (state !== 'playing') dropSave();
  else if ((_saveIn -= dt) <= 0) saveRound();
}

function simulate(dt) {
  time += dt;
  gold += income() * dt;
  updateStory(); updateGrudges(dt); updateStores(dt); updateHouses(dt); updateUnits(dt); updateBuildings(dt); updateShots(dt); updateReport();
  if (state === 'playing' && time >= RULES.storyLength) {
    const kept = buildings.length - 1;
    score += 500 + kept * 40;
    const friends = [0, 1, 2, 3].filter(friendly).map(h => HOUSES[h].name).join(' and ');
    endRound(true, { title: 'The war is over', detail: `The Crossing still stands, with ${kept} buildings and the friendship of ${friends}. Renown ${formatScore(score)}.` });
  }
}
