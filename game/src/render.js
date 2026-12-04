// Rendering: the star chart, the ship, the planets and every effect.
// All drawing lives here; nothing in this file changes game state.

import { CONFIG } from './config.js';
import { planetPosition } from './world.js';
import { siteX, siteY } from './scan.js';
import { makeRandom, randomRange } from './random.js';

// A baked deep-space backdrop: soft nebula wash and three layers of stars,
// drawn once into a big canvas and panned with a parallax offset.
export function bakeBackdrop(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 2560;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');
  const random = makeRandom(seed);
  const colours = CONFIG.colours;

  ctx.fillStyle = colours.space;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Nebula wash: three huge soft radial gradients.
  const nebulae = [
    { x: 0.22, y: 0.3, r: 0.55, colour: colours.nebulaTeal },
    { x: 0.78, y: 0.62, r: 0.6, colour: colours.nebulaViolet },
    { x: 0.55, y: 0.15, r: 0.4, colour: colours.nebulaAmber },
  ];
  for (const nebula of nebulae) {
    const glow = ctx.createRadialGradient(
      nebula.x * canvas.width, nebula.y * canvas.height, 0,
      nebula.x * canvas.width, nebula.y * canvas.height, nebula.r * canvas.width);
    glow.addColorStop(0, nebula.colour);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Stars: bright few, dim many, a handful with a cross sparkle.
  for (let layer = 0; layer < 3; layer++) {
    const count = [90, 220, 520][layer];
    for (let i = 0; i < count; i++) {
      const x = random() * canvas.width;
      const y = random() * canvas.height;
      const r = randomRange(random, 0.5, 1.1 + layer * 0.5);
      ctx.fillStyle = random() < 0.12 ? '#ffe9c4' : (random() < 0.5 ? colours.star : colours.starDim);
      ctx.globalAlpha = 0.35 + random() * 0.65;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r > 1.4 && random() < 0.4) {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - r * 4, y - 0.5, r * 8, 1);
        ctx.fillRect(x - 0.5, y - r * 4, 1, r * 8);
      }
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}

// The camera: where the chart is centred and how far it is zoomed.
export function makeCamera(x, y, zoom) {
  return { x, y, zoom: zoom || CONFIG.cameraZoom };
}

// Ease the camera toward the ship each frame.
export function followShip(camera, ship) {
  camera.x += (ship.x - camera.x) * CONFIG.cameraFollow;
  camera.y += (ship.y - camera.y) * CONFIG.cameraFollow;
}

// World coordinates to screen coordinates through the camera.
export function toScreen(camera, wx, wy, viewWidth, viewHeight) {
  return {
    x: (wx - camera.x) * camera.zoom + viewWidth / 2,
    y: (wy - camera.y) * camera.zoom + viewHeight / 2,
  };
}

// Draw the whole chart: backdrop, orbits, planets, sites, route, scan, ship.
export function drawChart(ctx, state, camera, backdrop, textures) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const colours = CONFIG.colours;

  // Backdrop, panned at a fraction of the camera for parallax depth.
  const parallax = 0.12;
  const bx = -((camera.x * camera.zoom * parallax) % 1280);
  const by = -((camera.y * camera.zoom * parallax) % 720);
  ctx.fillStyle = colours.space;
  ctx.fillRect(0, 0, W, H);
  // One draw covers the whole view: the backdrop is twice the view size
  // and the parallax offset never exceeds one view width.
  ctx.drawImage(backdrop, bx - 640, by - 360, 2560, 1440);

  // The sun at the centre of the Reach: a warm glow the orbits hang from.
  const sun = toScreen(camera, 0, 0, W, H);
  const sunGlow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 130);
  sunGlow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  sunGlow.addColorStop(0.25, 'rgba(255, 170, 80, 0.35)');
  sunGlow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 20, 0, Math.PI * 2);
  ctx.fill();

  drawOrbitRings(ctx, state, camera);
  for (const planet of state.planets) drawPlanet(ctx, planet, state, camera, textures);
  drawSiteMarkers(ctx, state, camera);
  if (state.destination) drawRouteLine(ctx, state, camera);
  if (state.scan && state.scan.active) drawScanRing(ctx, state.scan, camera);
  drawShipTrail(ctx, state.ship, camera);
  drawShip(ctx, state.ship, camera);
}

// Thin rings marking each orbit, with the planet's name beside it.
function drawOrbitRings(ctx, state, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.strokeStyle = CONFIG.colours.orbit;
  ctx.lineWidth = 1;
  for (const planet of state.planets) {
    const centre = toScreen(camera, 0, 0, W, H);
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, planet.orbitRadius * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// One planet: baked texture clipped to a disk, terminator shadow on the
// far side from the sun, atmosphere glow, ring and moons for the giant.
function drawPlanet(ctx, planet, state, camera, textures) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const pos = planetPosition(planet);
  const screen = toScreen(camera, pos.x, pos.y, W, H);
  const radius = planet.radius * camera.zoom;
  const texture = textures[planet.id];
  if (!texture) return;

  // Atmosphere glow, warm on the sun side.
  const glow = ctx.createRadialGradient(screen.x, screen.y, radius * 0.8, screen.x, screen.y, radius * 1.5);
  glow.addColorStop(0, 'rgba(140, 200, 255, 0.10)');
  glow.addColorStop(1, 'rgba(140, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(screen.x, screen.y, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // The disk itself, clipped from the baked texture.
  ctx.save();
  ctx.beginPath();
  ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(texture, screen.x - radius, screen.y - radius, radius * 2, radius * 2);
  // Terminator: shadow on the side away from the sun.
  const sunAngle = Math.atan2(screen.y - toScreen(camera, 0, 0, W, H).y, screen.x - toScreen(camera, 0, 0, W, H).x);
  const shade = ctx.createLinearGradient(
    screen.x - Math.cos(sunAngle) * radius, screen.y - Math.sin(sunAngle) * radius,
    screen.x + Math.cos(sunAngle) * radius, screen.y + Math.sin(sunAngle) * radius);
  shade.addColorStop(0, 'rgba(0, 0, 10, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 10, 0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(screen.x - radius, screen.y - radius, radius * 2, radius * 2);
  ctx.restore();

  // The giant's ring, drawn as a tilted ellipse behind and before the disk.
  if (planet.kind === 'giant') {
    ctx.save();
    ctx.translate(screen.x, screen.y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(232, 200, 134, 0.55)';
    ctx.lineWidth = radius * 0.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.9, radius * 0.42, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 200, 134, 0.8)';
    ctx.lineWidth = radius * 0.05;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.9, radius * 0.42, 0, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.restore();
    // Two small moons riding the ring.
    drawMoon(ctx, screen, radius, 0.6, 7);
    drawMoon(ctx, screen, radius, 2.6, 5);
  }

  // Name label under the planet, with a scanned tick when charted.
  // Labels are clamped to the screen so a world at the frame's edge
  // never loses its name off the side.
  ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.surveyed ? CONFIG.colours.good : CONFIG.colours.text;
  const label = planet.name.toUpperCase() + (planet.surveyed ? ' ✓' : '');
  const labelWidth = ctx.measureText(label).width;
  const labelX = Math.max(labelWidth / 2 + 8, Math.min(W - labelWidth / 2 - 8, screen.x));
  ctx.fillText(label, labelX, screen.y + radius + 26);
  if (planet.scanned && !planet.surveyed) {
    ctx.fillStyle = CONFIG.colours.textDim;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    const subLabel = 'SCANNED — APPROACH TO SURVEY';
    const subWidth = ctx.measureText(subLabel).width;
    const subX = Math.max(subWidth / 2 + 8, Math.min(W - subWidth / 2 - 8, screen.x));
    ctx.fillText(subLabel, subX, screen.y + radius + 46);
  }
}

function drawMoon(ctx, screen, radius, angle, size) {
  const x = screen.x + Math.cos(angle) * radius * 1.9;
  const y = screen.y + Math.sin(angle) * radius * 0.42;
  ctx.fillStyle = '#c8d4e8';
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
}

// Site markers: a diamond for a found site, a pulsing ring for the anomaly.
function drawSiteMarkers(ctx, state, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  for (const planet of state.planets) {
    for (const site of planet.sites) {
      if (!site.found) continue;
      const screen = toScreen(camera, siteX(planet, site), siteY(planet, site), W, H);
      const pulse = 1 + 0.12 * Math.sin(state.elapsed * 4);
      ctx.save();
      ctx.translate(screen.x, screen.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = site.kind === 'anomaly' ? CONFIG.colours.warning : CONFIG.colours.accent;
      ctx.fillRect(-7 * pulse, -7 * pulse, 14 * pulse, 14 * pulse);
      ctx.restore();
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = CONFIG.colours.text;
      ctx.fillText(site.name.toUpperCase(), screen.x, screen.y - 18);
      if (site.done) {
        ctx.fillStyle = CONFIG.colours.good;
        ctx.fillText('✓ LOGGED', screen.x, screen.y + 26);
      }
    }
  }
}

// The route line: a dashed curve from the ship to its destination,
// with the fuel cost printed beside the destination.
function drawRouteLine(ctx, state, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const ship = toScreen(camera, state.ship.x, state.ship.y, W, H);
  const target = planetPosition(state.destination);
  const dest = toScreen(camera, target.x, target.y, W, H);
  const midX = (ship.x + dest.x) / 2 + (dest.y - ship.y) * 0.18;
  const midY = (ship.y + dest.y) / 2 - (dest.x - ship.x) * 0.18;
  ctx.strokeStyle = CONFIG.colours.route;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.quadraticCurveTo(midX, midY, dest.x, dest.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Fuel cost tag at the destination end of the line.
  const cost = state.destinationCost || 0;
  const affordable = cost <= state.fuel;
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  const tag = `◈ ${cost} FUEL`;
  const tagX = dest.x + 14;
  const tagY = dest.y - 14;
  const tagWidth = ctx.measureText(tag).width + 18;
  ctx.fillStyle = 'rgba(8, 16, 34, 0.85)';
  ctx.fillRect(tagX - 9, tagY - 20, tagWidth, 28);
  ctx.fillStyle = affordable ? CONFIG.colours.good : CONFIG.colours.warning;
  ctx.fillText(tag, tagX, tagY);
}

// The scan ring: an expanding circle with a bright rim and a fading wake.
function drawScanRing(ctx, scan, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const centre = toScreen(camera, scan.x, scan.y, W, H);
  const radius = scan.radius * camera.zoom;
  ctx.strokeStyle = 'rgba(127, 227, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 227, 255, 0.25)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
}

// The drift trail: a fading curve of where the ship has been.
function drawShipTrail(ctx, ship, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const trail = ship.trail;
  if (trail.length < 2) return;
  ctx.strokeStyle = 'rgba(127, 227, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < trail.length; i++) {
    const point = toScreen(camera, trail[i].x, trail[i].y, W, H);
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
}

// The Wayfinder: one consistent silhouette — long hull, swept wings,
// bright engine flare, tilted when it turns.
export function drawShip(ctx, ship, camera) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const screen = toScreen(camera, ship.x, ship.y, W, H);
  ctx.save();
  ctx.translate(screen.x, screen.y);
  ctx.rotate(ship.angle);
  // The ship is drawn a touch larger than true scale, so it reads as the
  // hero of the frame even when the camera is zoomed out.
  const scale = Math.max(camera.zoom * 2.0, 1.0);
  ctx.scale(scale, scale);

  // Engine flare: a glowing cone that grows while the engine burns.
  if (ship.thrusting) {
    const flareLength = 26 + Math.random() * 8;
    const flare = ctx.createLinearGradient(-14, 0, -14 - flareLength, 0);
    flare.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
    flare.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
    flare.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flareLength, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Swept wings, long hull, bright nose stripe, cockpit glass.
  ctx.fillStyle = '#2a4a6b';
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(-18, -16);
  ctx.lineTo(-12, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-18, 16);
  ctx.lineTo(-12, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-16, -5);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-16, 5);
  ctx.lineTo(6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CONFIG.colours.accent;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(10, -2.5);
  ctx.lineTo(10, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#12324a';
  ctx.beginPath();
  ctx.ellipse(10, 0, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The minimap: the whole system in one corner, ship as a bright dot,
// undiscovered worlds as question marks.
export function drawMinimap(miniCtx, state, size) {
  const colours = CONFIG.colours;
  miniCtx.clearRect(0, 0, size, size);
  miniCtx.fillStyle = 'rgba(5, 9, 20, 0.9)';
  miniCtx.fillRect(0, 0, size, size);
  const scale = (size / 2 - 14) / CONFIG.systemRadius;
  const centre = size / 2;
  miniCtx.fillStyle = '#ffe9b0';
  miniCtx.beginPath();
  miniCtx.arc(centre, centre, 3, 0, Math.PI * 2);
  miniCtx.fill();
  for (const planet of state.planets) {
    const pos = planetPosition(planet);
    const x = centre + pos.x * scale;
    const y = centre + pos.y * scale;
    miniCtx.fillStyle = planet.surveyed ? colours.good : colours.textDim;
    miniCtx.beginPath();
    miniCtx.arc(x, y, planet.surveyed ? 4 : 3, 0, Math.PI * 2);
    miniCtx.fill();
    if (!planet.surveyed) {
      miniCtx.fillStyle = colours.text;
      miniCtx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      miniCtx.textAlign = 'center';
      miniCtx.fillText('?', x, y - 7);
    }
  }
  const shipX = centre + state.ship.x * scale;
  const shipY = centre + state.ship.y * scale;
  miniCtx.fillStyle = colours.accent;
  miniCtx.beginPath();
  miniCtx.arc(shipX, shipY, 4.5, 0, Math.PI * 2);
  miniCtx.fill();
  miniCtx.strokeStyle = colours.accent;
  miniCtx.beginPath();
  miniCtx.arc(shipX, shipY, 8, 0, Math.PI * 2);
  miniCtx.stroke();
}
