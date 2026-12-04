// Starlight Survey — every tuning number and colour in one place.
// The whole game reads its balance from here, so a single edit retunes it.

export const CONFIG = {
  // Canvas the player sees (the chart fills the whole window).
  viewWidth: 1280,
  viewHeight: 720,

  // The chart camera: how much of the system fits on screen.
  cameraZoom: 0.62,
  cameraFollow: 0.08,

  // Ship flight: thrust, top speed, drift and the fuel it costs.
  shipThrust: 420,
  shipMaxSpeed: 300,
  shipTurnRate: 3.4,
  shipDrag: 0.35,
  fuelMax: 100,
  fuelBurnPerSecond: 1.6,
  fuelScanCost: 2,
  fuelCacheBonus: 25,

  // Scanning: how far a scan reaches and how long it takes to answer.
  scanRange: 950,
  scanSpeed: 620,
  scanCooldown: 1.2,

  // Surveying a world: how close you must be, how long it takes, what it pays.
  surveyRange: 170,
  surveySeconds: 2.0,
  surveyDataInner: 120,
  surveyDataMid: 220,
  surveyDataOuter: 400,
  anomalyData: 600,

  // Mission clock: the expedition lasts this long in seconds.
  missionSeconds: 720,

  // World scale: orbit radii in chart units, planet draw radii in pixels.
  systemRadius: 4200,

  // Colours: a near-black blue field, warm planets, one accent, one warning.
  // The warning colour is reserved for low fuel and danger only.
  colours: {
    space: '#050914',
    spaceEdge: '#0a1226',
    nebulaTeal: 'rgba(46, 120, 140, 0.20)',
    nebulaViolet: 'rgba(96, 70, 160, 0.16)',
    nebulaAmber: 'rgba(190, 120, 50, 0.10)',
    star: '#dfe8ff',
    starDim: '#8fa3c8',
    accent: '#7fe3ff',
    accentDim: '#3f8fb0',
    warning: '#ff5a3c',
    good: '#7dff9e',
    panel: 'rgba(8, 16, 34, 0.82)',
    panelBorder: 'rgba(127, 227, 255, 0.28)',
    text: '#e8f2ff',
    textDim: '#9db4d4',
    route: '#7fe3ff',
    orbit: 'rgba(160, 190, 235, 0.16)',
  },

  // The expedition's fiction: ship, system and the log's opening line.
  shipName: 'Wayfinder',
  systemName: 'Kestrel Reach',
  expedition: 'Expedition 7 — Chart the Reach',
};
