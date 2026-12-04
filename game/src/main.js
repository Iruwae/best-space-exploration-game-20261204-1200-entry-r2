// Main: wires the loop together — state, flight, scan, survey, log,
// the DOM heads-up display and the win and lose states.

import { CONFIG } from './config.js';
import { buildSystem, newExpedition, planetPosition, fuelCostTo, surveyValue, isSurveyComplete } from './world.js';
import { stepFlight, distanceTo } from './flight.js';
import { startScan, stepScan, canScan } from './scan.js';
import { newLog, logDiscovery, logNote, visibleEntries } from './log.js';
import { bakeAllTextures } from './planets.js';
import { bakeBackdrop, makeCamera, followShip, drawChart, drawMinimap } from './render.js';
import { newInput, bindKeyboard, bindMouse, planetAtClick } from './input.js';
import { playScanPing, playRevealChime, playDiscoveryChord, playLowFuelAlarm, playSurveyDone } from './audio.js';

// Build the whole game and start its loop. `shot` is the staged state
// name from the URL query, or null for a fresh expedition.
export function startGame(shot) {
  const planets = buildSystem();
  const expedition = newExpedition(planets);
  const log = newLog();
  logNote(log, 'Expedition launched',
    'Wayfinder leaves the inner edge. Chart all six worlds of the Reach.');
  const textures = bakeAllTextures(planets);
  const backdrop = bakeBackdrop(20261204);
  const camera = makeCamera(expedition.ship.x, expedition.ship.y, CONFIG.cameraZoom);
  const input = newInput();
  const canvas = document.getElementById('chart');
  const miniCanvas = document.getElementById('minimap');
  const miniCtx = miniCanvas.getContext('2d');
  const ctx = canvas.getContext('2d');

  const game = {
    expedition, log, textures, backdrop, camera, input,
    scan: null, scanCooldownLeft: 0, bannerTimer: 0, lowFuelWarned: false,
    canvas, ctx, miniCanvas, miniCtx,
  };

  bindKeyboard(input);
  bindMouse(input, canvas, expedition, camera);
  if (shot) window.__applyShot(game, shot);
  // Exposed for play-testing and debugging; the game itself never reads it.
  window.__game = game;
  updateDestinationList(game);
  updateLogPanel(game);
  requestAnimationFrame((time) => frame(game, time));
  return game;
}

// One frame: advance the clock, fly, scan, survey, draw, refresh the HUD.
function frame(game, time) {
  const dt = Math.min(0.05, (time - (frame.lastTime || time)) / 1000 || 0.016);
  frame.lastTime = time;
  const expedition = game.expedition;

  if (expedition.phase === 'flying' && !game.freeze) {
    expedition.elapsed += dt;
    expedition.clock = Math.max(0, expedition.clock - dt);
    if (expedition.clock <= 0) {
      expedition.phase = 'lost-time';
      showPhase(game, 'MISSION CLOCK EXPIRED',
        'The expedition window closed with worlds still uncharted. The Reach keeps its secrets — for now.');
    }
    stepFlight(expedition, game.input, dt);
    handleClick(game);
    handleScan(game, dt);
    handleSurvey(game, dt);
    if (expedition.fuel <= 0 && expedition.phase === 'flying') {
      expedition.phase = 'lost-fuel';
      playLowFuelAlarm();
      showPhase(game, 'OUT OF FUEL',
        'Wayfinder drifts between worlds, tanks dry. A rescue tug is on its way — the survey ends here.');
    }
    if (expedition.fuel < 20 && !game.lowFuelWarned) {
      game.lowFuelWarned = true;
      logNote(game.log, 'Fuel warning', 'Tanks below 20. Choose the next burn carefully.');
      playLowFuelAlarm();
      updateLogPanel(game);
    }
    if (isSurveyComplete(expedition)) {
      expedition.phase = 'won';
      playDiscoveryChord();
      showPhase(game, 'SURVEY COMPLETE',
        'Every world charted, the anomaly resolved. The Kestrel Reach is mapped — Expedition 7 returns home.');
    }
  }

  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) hideBanner(game);
  }

  // A frozen (staged) game holds its camera exactly where the shot put it.
  if (!game.freeze) followShip(game.camera, expedition.ship);
  expedition.scan = game.scan;
  drawChart(game.ctx, expedition, game.camera, game.backdrop, game.textures);
  drawMinimap(game.miniCtx, expedition, 220);
  updateHud(game);
  requestAnimationFrame((nextTime) => frame(game, nextTime));
}

// A click on the chart selects the nearest planet as the destination.
function handleClick(game) {
  const click = game.input.click;
  if (!click) return;
  game.input.click = null;
  const planet = planetAtClick(game.expedition, game.camera, click, CONFIG.viewWidth, CONFIG.viewHeight);
  if (!planet) return;
  game.expedition.destination = planet;
  game.expedition.destinationCost = fuelCostTo(game.expedition, planet);
  updateDestinationList(game);
}

// Space starts a scan; the ring reveals sites as it grows past them.
function handleScan(game, dt) {
  if (game.scanCooldownLeft > 0) game.scanCooldownLeft -= dt;
  const expedition = game.expedition;
  if (game.input.scanPressed) {
    game.input.scanPressed = false;
    if (canScan(expedition, game.scan) && game.scanCooldownLeft <= 0) {
      game.scan = startScan(expedition);
      expedition.fuel = Math.max(0, expedition.fuel - CONFIG.fuelScanCost);
      game.scanCooldownLeft = CONFIG.scanCooldown;
      playScanPing();
    }
  }
  if (game.scan && game.scan.active && !game.freezeScan) {
    const fresh = stepScan(game.scan, expedition, dt);
    for (const planet of expedition.planets) {
      const distance = distanceTo(expedition.ship, planetPosition(planet).x, planetPosition(planet).y);
      if (distance <= game.scan.radius && !planet.scanned) {
        planet.scanned = true;
        logNote(game.log, `${planet.name} scanned`,
          `Orbit and surface mapped. ${planet.blurb}`);
        updateLogPanel(game);
      }
    }
    for (const { planet, site } of fresh) {
      site.found = true;
      logDiscovery(game.log, `${site.name} — ${planet.name}`, site.text);
      playRevealChime();
      updateLogPanel(game);
      if (site.kind === 'cache') {
        expedition.fuel = Math.min(CONFIG.fuelMax, expedition.fuel + CONFIG.fuelCacheBonus);
      }
      if (site.kind === 'derelict') {
        revealHiddenSite(game, 'vey-anomaly');
        logNote(game.log, 'Route chart recovered',
          'The ark’s charts mark a hidden site near Veyl. The anomaly is real.');
        updateLogPanel(game);
      }
    }
  }
}

// Reveal a hidden site (the anomaly) once its clue has been found.
function revealHiddenSite(game, siteId) {
  for (const planet of game.expedition.planets) {
    for (const site of planet.sites) {
      if (site.id === siteId) site.hidden = false;
    }
  }
}

// E starts a survey when the ship is close to a world; holding position
// finishes it, and the find lands in the log with a banner and a sound.
function handleSurvey(game, dt) {
  const expedition = game.expedition;
  if (game.input.surveyPressed) {
    game.input.surveyPressed = false;
    if (!expedition.surveyTarget) {
      const near = nearestPlanetInRange(expedition);
      if (near) {
        expedition.surveyTarget = near;
        expedition.surveyProgress = 0;
      }
    }
  }
  const target = expedition.surveyTarget;
  if (!target) return;
  const pos = planetPosition(target);
  const distance = distanceTo(expedition.ship, pos.x, pos.y);
  if (distance > target.radius + CONFIG.surveyRange) {
    expedition.surveyTarget = null;
    expedition.surveyProgress = 0;
    return;
  }
  expedition.surveyProgress += dt;
  if (expedition.surveyProgress >= CONFIG.surveySeconds) {
    completeSurvey(game, target);
  }
}

// The nearest world close enough to survey, if any.
function nearestPlanetInRange(expedition) {
  for (const planet of expedition.planets) {
    if (planet.surveyed) continue;
    const pos = planetPosition(planet);
    const distance = distanceTo(expedition.ship, pos.x, pos.y);
    if (distance <= planet.radius + CONFIG.surveyRange) return planet;
  }
  return null;
}

// Finish a survey: data, log, banner, sound — and the anomaly if it is Veyl.
function completeSurvey(game, planet) {
  const expedition = game.expedition;
  planet.surveyed = true;
  planet.scanned = true;
  expedition.scannedCount += 1;
  const value = surveyValue(planet);
  expedition.data += value;
  expedition.surveyTarget = null;
  expedition.surveyProgress = 0;
  logDiscovery(game.log, `${planet.name} surveyed`, `${planet.blurb} +${value} survey data.`);
  playSurveyDone();
  showBanner(game, `${planet.name.toUpperCase()} SURVEYED`, `${planet.blurb}  +${value} survey data`);
  if (planet.id === 'veyl') {
    const anomaly = planet.sites.find((site) => site.id === 'vey-anomaly');
    if (anomaly && anomaly.found && !anomaly.done) {
      anomaly.done = true;
      expedition.anomalyResolved = true;
      expedition.data += CONFIG.anomalyData;
      logDiscovery(game.log, 'The Anomaly resolved',
        `The signal stops counting. +${CONFIG.anomalyData} survey data. The Reach is charted.`);
      playDiscoveryChord();
      showBanner(game, 'THE ANOMALY RESOLVED',
        `The signal stops counting. +${CONFIG.anomalyData} survey data — the Reach is charted.`);
    }
  }
  updateLogPanel(game);
  updateDestinationList(game);
}

// ---- The DOM heads-up display -------------------------------------------

// Big figures, clock, fuel bar and the survey progress ring.
function updateHud(game) {
  const expedition = game.expedition;
  const fuelEl = document.getElementById('fuel-value');
  fuelEl.textContent = `${Math.round(expedition.fuel)}`;
  fuelEl.classList.toggle('low', expedition.fuel < 20);
  document.getElementById('fuel-bar').style.width = `${expedition.fuel}%`;
  document.getElementById('fuel-bar').classList.toggle('low', expedition.fuel < 20);
  document.getElementById('data-value').textContent = expedition.data.toLocaleString('en-US');
  const minutes = Math.floor(expedition.clock / 60);
  const seconds = Math.floor(expedition.clock % 60);
  document.getElementById('clock-value').textContent =
    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const target = expedition.surveyTarget;
  const surveyEl = document.getElementById('survey-status');
  if (target) {
    const percent = Math.round((expedition.surveyProgress / CONFIG.surveySeconds) * 100);
    surveyEl.textContent = `SURVEYING ${target.name.toUpperCase()} — ${percent}%`;
    surveyEl.classList.add('active');
  } else {
    surveyEl.textContent = 'APPROACH A WORLD AND PRESS E TO SURVEY';
    surveyEl.classList.remove('active');
  }
}

// The discovery log panel, newest first.
function updateLogPanel(game) {
  const list = document.getElementById('log-list');
  list.innerHTML = '';
  for (const entry of visibleEntries(game.log)) {
    const item = document.createElement('div');
    item.className = 'log-entry';
    const title = document.createElement('div');
    title.className = 'log-title';
    title.textContent = entry.title;
    const text = document.createElement('div');
    text.className = 'log-text';
    text.textContent = entry.text;
    item.appendChild(title);
    item.appendChild(text);
    list.appendChild(item);
  }
}

// The destination list: every world with its fuel cost and state.
function updateDestinationList(game) {
  const list = document.getElementById('dest-list');
  list.innerHTML = '';
  for (const planet of game.expedition.planets) {
    const cost = fuelCostTo(game.expedition, planet);
    const item = document.createElement('button');
    item.className = 'dest-item';
    if (game.expedition.destination === planet) item.classList.add('selected');
    if (planet.surveyed) item.classList.add('done');
    const affordable = cost <= game.expedition.fuel;
    if (!affordable) item.classList.add('unaffordable');
    const name = document.createElement('span');
    name.className = 'dest-name';
    name.textContent = `${planet.surveyed ? '✓ ' : ''}${planet.name}`;
    const price = document.createElement('span');
    price.className = 'dest-cost';
    price.textContent = planet.surveyed ? 'CHARTED' : `${cost} FUEL`;
    item.appendChild(name);
    item.appendChild(price);
    item.addEventListener('click', () => {
      game.expedition.destination = planet;
      game.expedition.destinationCost = fuelCostTo(game.expedition, planet);
      updateDestinationList(game);
    });
    list.appendChild(item);
  }
}

// A discovery banner across the top of the chart, visible for seconds.
function showBanner(game, title, text) {
  const banner = document.getElementById('banner');
  document.getElementById('banner-title').textContent = title;
  document.getElementById('banner-text').textContent = text;
  banner.classList.add('show');
  game.bannerTimer = 4;
}

function hideBanner(game) {
  document.getElementById('banner').classList.remove('show');
}

// The win or lose overlay, shown once when the expedition ends.
function showPhase(game, title, text) {
  const overlay = document.getElementById('phase-overlay');
  document.getElementById('phase-title').textContent = title;
  document.getElementById('phase-text').textContent = text;
  overlay.classList.add('show');
}
