// Screenshot staging: each shot name from the URL query (?shot=cover
// and friends) puts a real game into a distinct, readable state —
// mid-expedition, a scan answering, a discovery landing, a hard choice.
// Every shot is a genuine render of the game, never a mock-up.

import { CONFIG } from './config.js';
import { planetPosition, fuelCostTo } from './world.js';
import { startScan } from './scan.js';
import { logDiscovery, seedLog } from './log.js';

// Find a planet in the staged game by its id.
function findPlanet(game, id) {
  return game.expedition.planets.find((planet) => planet.id === id);
}

// Park the ship at a point on the chart, facing a heading, with a
// drift trail behind it so the still image shows where it has been.
function parkShip(game, x, y, angle) {
  const ship = game.expedition.ship;
  ship.x = x;
  ship.y = y;
  ship.angle = angle;
  ship.vx = Math.cos(angle) * 90;
  ship.vy = Math.sin(angle) * 90;
  ship.trail = [];
  for (let i = 26; i >= 1; i--) {
    ship.trail.push({
      x: x - Math.cos(angle) * i * 14,
      y: y - Math.sin(angle) * i * 14,
    });
  }
}

// Mark a world charted: scanned, surveyed, and logged.
function chartWorld(game, planet) {
  planet.scanned = true;
  planet.surveyed = true;
  game.expedition.scannedCount += 1;
}

// The cover: mid-expedition, Wayfinder between the desert world and
// the gas giant, engine lit, route set for the ocean world, log full.
function stageCover(game) {
  const expedition = game.expedition;
  const kargath = findPlanet(game, 'kargath');
  const ondarion = findPlanet(game, 'ondarion');
  const oceara = findPlanet(game, 'oceara');
  const kargathPos = planetPosition(kargath);
  const ondarionPos = planetPosition(ondarion);
  const midX = (kargathPos.x + ondarionPos.x) / 2;
  const midY = (kargathPos.y + ondarionPos.y) / 2;
  const angle = Math.atan2(ondarionPos.y - midY, ondarionPos.x - midX);
  parkShip(game, midX, midY, angle);
  game.expedition.ship.thrusting = true;
  game.input.thrust = true;
  chartWorld(game, findPlanet(game, 'pyrrhos'));
  chartWorld(game, kargath);
  ondarion.scanned = true;
  expedition.fuel = 62;
  expedition.data = 1240;
  expedition.clock = 482;
  expedition.destination = oceara;
  expedition.destinationCost = fuelCostTo(expedition, oceara);
  seedLog(game.log);
  // Frame both worlds in clear space: zoomed out, camera nudged so
  // Ondarion sits bottom-left with its label clear of the bottom edge
  // and Kargath lands right of the log panel's reach, ship between them.
  // (Shift measured from the ship.)
  game.camera.zoom = 0.42;
  game.cameraShift = { dx: 302, dy: -301 };
}

// The scan answering: the ring is out, a site has just been revealed
// beside the ocean world, and the log is gaining its line.
function stageScan(game) {
  const expedition = game.expedition;
  const oceara = findPlanet(game, 'oceara');
  const pos = planetPosition(oceara);
  parkShip(game, pos.x - 420, pos.y + 260, Math.atan2(pos.y - (pos.y + 260), pos.x - (pos.x - 420)));
  game.input.thrust = false;
  chartWorld(game, findPlanet(game, 'pyrrhos'));
  chartWorld(game, findPlanet(game, 'kargath'));
  oceara.scanned = true;
  const storm = oceara.sites.find((site) => site.id === 'oce-storm');
  storm.found = true;
  expedition.fuel = 48;
  expedition.data = 980;
  expedition.clock = 396;
  expedition.destination = oceara;
  expedition.destinationCost = fuelCostTo(expedition, oceara);
  seedLog(game.log);
  logDiscovery(game.log, 'The Long Storm — Oceara',
    'A storm wider than a continent, spinning for a thousand years.');
  game.scan = startScan(expedition);
  game.scan.radius = 520;
  game.freezeScan = true;
  game.camera.zoom = 0.66;
  // Nudge the camera so Oceara clears the log panel and sits in open space.
  game.cameraShift = { dx: 200, dy: -100 };
}

// The discovery landing: the ship hangs by the dark world, the anomaly
// resolved, the banner up, the survey figure higher than the cover.
function stageDiscovery(game) {
  const expedition = game.expedition;
  const veyl = findPlanet(game, 'veyl');
  const pos = planetPosition(veyl);
  parkShip(game, pos.x - 300, pos.y + 180, 0.4);
  game.input.thrust = false;
  for (const planet of expedition.planets) {
    if (planet.id !== 'veyl') chartWorld(game, planet);
  }
  veyl.scanned = true;
  veyl.surveyed = true;
  const anomaly = veyl.sites.find((site) => site.id === 'vey-anomaly');
  anomaly.found = true;
  anomaly.done = true;
  expedition.anomalyResolved = true;
  expedition.scannedCount += 1;
  expedition.fuel = 34;
  expedition.data = 2840;
  expedition.clock = 214;
  expedition.destination = null;
  seedLog(game.log);
  logDiscovery(game.log, 'The Anomaly resolved',
    'The signal stops counting. +600 survey data. The Reach is charted.');
  document.getElementById('banner-title').textContent = 'THE ANOMALY RESOLVED';
  document.getElementById('banner-text').textContent =
    'The signal stops counting. +600 survey data — the Reach is charted.';
  document.getElementById('banner').classList.add('show');
  game.bannerTimer = 999;
  game.camera.zoom = 0.66;
}

// The decision moment: fuel low, two worlds ahead, one affordable
// and one not, the clock ticking down.
function stageDecision(game) {
  const expedition = game.expedition;
  const nivalis = findPlanet(game, 'nivalis');
  const veyl = findPlanet(game, 'veyl');
  const nivalisPos = planetPosition(nivalis);
  // Park the ship down-left of Nivalis, so the ice world sits in open
  // space up-right of the ship while Veyl stays a far, unaffordable reach.
  parkShip(game, nivalisPos.x - 500, nivalisPos.y + 300, 0.2);
  game.input.thrust = false;
  chartWorld(game, findPlanet(game, 'pyrrhos'));
  chartWorld(game, findPlanet(game, 'kargath'));
  findPlanet(game, 'ondarion').scanned = true;
  expedition.fuel = 11;
  expedition.data = 1710;
  expedition.clock = 161;
  expedition.destination = veyl;
  expedition.destinationCost = fuelCostTo(expedition, veyl);
  seedLog(game.log);
  logDiscovery(game.log, 'Fuel warning',
    'Tanks below 20. Choose the next burn carefully.');
  game.camera.zoom = 0.5;
}

// The staging entry the main loop calls once at startup.
window.__applyShot = function applyShot(game, shotName) {
  const stages = {
    cover: stageCover,
    scan: stageScan,
    discovery: stageDiscovery,
    decision: stageDecision,
  };
  const stage = stages[shotName];
  if (stage) {
    stage(game);
    // Centre the camera on the staged ship, at the zoom the stage chose,
    // then apply the stage's nudge (to clear a panel, frame a world).
    game.camera.x = game.expedition.ship.x;
    game.camera.y = game.expedition.ship.y;
    if (game.cameraShift) {
      game.camera.x += game.cameraShift.dx;
      game.camera.y += game.cameraShift.dy;
    }
    // A staged shot is frozen: the ship, clock and scan hold still so the
    // frame the screenshot catches is the frame that was staged.
    game.freeze = true;
  }
};
