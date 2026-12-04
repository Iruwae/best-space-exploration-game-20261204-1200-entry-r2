// The Kestrel Reach: six named worlds, their hidden sites, and the
// expedition state. No drawing lives here — this file only knows facts.

import { CONFIG } from './config.js';

// One world of the Reach. `kind` picks its baked texture and palette;
// `zone` decides how much survey data it pays; `sites` are found by scan.
function makePlanet(def) {
  return {
    id: def.id,
    name: def.name,
    kind: def.kind,
    blurb: def.blurb,
    orbitRadius: def.orbitRadius,
    orbitAngle: def.orbitAngle,
    radius: def.radius,
    zone: def.zone,
    palette: def.palette,
    scanned: false,
    surveyed: false,
    sites: (def.sites || []).map((site) => ({ ...site, found: false, done: false })),
  };
}

// The six worlds, inner to outer. Outer worlds pay more and hide rarer finds.
export function buildSystem() {
  return [
    makePlanet({
      id: 'pyrrhos', name: 'Pyrrhos', kind: 'scorched',
      blurb: 'A scorched inner rock, its plains cracked by solar flares.',
      orbitRadius: 620, orbitAngle: -0.6, radius: 64, zone: 'inner',
      palette: ['#3d1a08', '#7a3410', '#c65a1e', '#e89a4a', '#2a0f04'],
      sites: [{ id: 'pyr-flare', name: 'Flare Scar', kind: 'geology', data: 90,
        text: 'A canyon glassed smooth by an ancient flare — a perfect core sample.' }],
    }),
    makePlanet({
      id: 'kargath', name: 'Kargath', kind: 'desert',
      blurb: 'A rust desert world, cratered and wind-scoured.',
      orbitRadius: 1150, orbitAngle: 0.9, radius: 88, zone: 'inner',
      palette: ['#4a1f0d', '#8a3b16', '#c96a2e', '#e8a05c', '#5c2a12'],
      sites: [
        { id: 'kar-cache', name: 'Buried Fuel Cache', kind: 'cache', data: 60,
          text: 'An old expedition cache, still sealed. Fuel for the long haul.' },
        { id: 'kar-ruin', name: 'Dune Ruins', kind: 'ruin', data: 150,
          text: 'Half-buried walls in a perfect circle. Someone was here first.' },
      ],
    }),
    makePlanet({
      id: 'ondarion', name: 'Ondarion', kind: 'giant',
      blurb: 'A banded gas giant, ringed, with two small moons.',
      orbitRadius: 1850, orbitAngle: 2.4, radius: 150, zone: 'mid',
      palette: ['#6b4a1e', '#c99a4a', '#e8c886', '#8a6a30', '#4a3410'],
      sites: [
        { id: 'ond-derelict', name: 'Derelict Ark', kind: 'derelict', data: 260,
          text: 'A dead ark drifting in the ring gap. Its charts name a hidden site.' },
        { id: 'ond-moon', name: 'Moon Halcyon', kind: 'moon', data: 120,
          text: 'A shepherd moon herding the ring — ice cliffs and old tracks.' },
      ],
    }),
    makePlanet({
      id: 'oceara', name: 'Oceara', kind: 'ocean',
      blurb: 'A blue ocean world, one storm that never ends.',
      orbitRadius: 2500, orbitAngle: -2.1, radius: 104, zone: 'mid',
      palette: ['#06283f', '#0d5a7a', '#2a9ab8', '#7fd4e8', '#0a3a52'],
      sites: [{ id: 'oce-storm', name: 'The Long Storm', kind: 'geology', data: 200,
        text: 'A storm wider than a continent, spinning for a thousand years.' }],
    }),
    makePlanet({
      id: 'nivalis', name: 'Nivalis', kind: 'ice',
      blurb: 'An ice world glowing faintly under its own aurora.',
      orbitRadius: 3150, orbitAngle: 1.5, radius: 92, zone: 'outer',
      palette: ['#0d2a3f', '#2a6a8a', '#7fc4de', '#d8f2ff', '#123f58'],
      sites: [
        { id: 'niv-glow', name: 'Aurora Shelf', kind: 'geology', data: 240,
          text: 'Ice that hums with light. The aurora is singing back.' },
        { id: 'niv-cache', name: 'Frozen Cache', kind: 'cache', data: 80,
          text: 'A supply pod frozen into the shelf — fuel, still good.' },
      ],
    }),
    makePlanet({
      id: 'veyl', name: 'Veyl', kind: 'dark',
      blurb: 'A far dark world. Something out there answers scans.',
      orbitRadius: 3850, orbitAngle: -1.2, radius: 96, zone: 'outer',
      palette: ['#0a0618', '#241a3f', '#4a3670', '#7a5aa8', '#160d28'],
      sites: [
        { id: 'vey-anomaly', name: 'The Anomaly', kind: 'anomaly', data: 600, hidden: true,
          text: 'A signal with no source, counting down. Resolve it to finish the survey.' },
      ],
    }),
  ];
}

// Where a planet sits on its orbit, in chart coordinates. Orbits are
// fixed angles, so the chart is the same every expedition.
export function planetPosition(planet) {
  return {
    x: Math.cos(planet.orbitAngle) * planet.orbitRadius,
    y: Math.sin(planet.orbitAngle) * planet.orbitRadius,
  };
}

// Survey data a world pays, by how far out it sits.
export function surveyValue(planet) {
  if (planet.zone === 'inner') return CONFIG.surveyDataInner;
  if (planet.zone === 'mid') return CONFIG.surveyDataMid;
  return CONFIG.surveyDataOuter;
}

// A fresh expedition: ship at the inner edge, full tanks, clock running.
export function newExpedition(planets) {
  const start = planetPosition(planets[0]);
  return {
    planets,
    ship: {
      x: start.x + 260, y: start.y + 320,
      vx: 0, vy: 0, angle: -Math.PI / 4,
      thrusting: false, trail: [],
    },
    fuel: CONFIG.fuelMax,
    data: 0,
    clock: CONFIG.missionSeconds,
    destination: null,
    surveyTarget: null,
    surveyProgress: 0,
    scannedCount: 0,
    anomalyResolved: false,
    phase: 'flying', // flying | won | lost-fuel | lost-time
    elapsed: 0,
  };
}

// Fuel a straight burn to a planet costs: distance decides, far costs more.
export function fuelCostTo(expedition, planet) {
  const target = planetPosition(planet);
  const dx = target.x - expedition.ship.x;
  const dy = target.y - expedition.ship.y;
  const distance = Math.hypot(dx, dy);
  return Math.max(3, Math.round(distance / 95));
}

// Has every world been surveyed and the anomaly resolved?
export function isSurveyComplete(expedition) {
  return expedition.planets.every((p) => p.surveyed) && expedition.anomalyResolved;
}

// Worlds still unvisited, for the minimap's question marks.
export function undiscoveredPlanets(expedition) {
  return expedition.planets.filter((p) => !p.surveyed);
}
