// Planet art: each world's surface is baked once at load from a small
// seeded-noise routine, then drawn cheaply as a shaded disk. No image
// files, no network — every texture is drawn in code.

import { makeRandom, randomRange, seedFromName } from './random.js';

// Bake one planet's surface into a square canvas, 2x its draw radius
// so the disk stays crisp. Returns the canvas.
export function bakePlanetTexture(planet) {
  const size = planet.radius * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const random = makeRandom(seedFromName(planet.name));
  const palette = planet.palette;

  // Base wash: the darkest shade of the palette.
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);

  if (planet.kind === 'giant') {
    bakeGasGiantBands(ctx, size, random, palette);
  } else if (planet.kind === 'ocean') {
    bakeOceanWorld(ctx, size, random, palette);
  } else {
    bakeRockyWorld(ctx, size, random, palette);
  }

  // Soft polar cap on the cold worlds, warm haze on the hot one.
  if (planet.kind === 'ice') bakeIceCap(ctx, size, random, palette);
  if (planet.kind === 'scorched') bakeHeatHaze(ctx, size, random, palette);

  return canvas;
}

// Banded giant: long horizontal bands with wobbly edges, plus a storm spot.
function bakeGasGiantBands(ctx, size, random, palette) {
  let y = 0;
  while (y < size) {
    const bandHeight = randomRange(random, size * 0.05, size * 0.13);
    const colour = palette[Math.floor(random() * palette.length)];
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += size / 24) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + y) * size * 0.012 + randomRange(random, -2, 2));
    }
    ctx.lineTo(size, y + bandHeight);
    ctx.lineTo(0, y + bandHeight);
    ctx.closePath();
    ctx.fill();
    y += bandHeight;
  }
  // The great storm: a pale oval spot riding one of the bands.
  const stormX = size * (0.3 + random() * 0.4);
  const stormY = size * (0.35 + random() * 0.3);
  ctx.fillStyle = palette[3];
  ctx.beginPath();
  ctx.ellipse(stormX, stormY, size * 0.11, size * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette[1];
  ctx.beginPath();
  ctx.ellipse(stormX, stormY, size * 0.07, size * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Ocean world: deep water with drifting cloud swirls and a few islands.
function bakeOceanWorld(ctx, size, random, palette) {
  ctx.fillStyle = palette[1];
  ctx.fillRect(0, 0, size, size);
  // Cloud swirls: soft pale arcs scattered across the disk.
  for (let i = 0; i < 26; i++) {
    const x = random() * size;
    const y = random() * size;
    ctx.strokeStyle = `rgba(230, 245, 255, ${0.25 + random() * 0.35})`;
    ctx.lineWidth = randomRange(random, 3, 9);
    ctx.beginPath();
    ctx.arc(x, y, randomRange(random, size * 0.04, size * 0.12),
      random() * Math.PI * 2, random() * Math.PI * 2 + randomRange(random, 1, 3));
    ctx.stroke();
  }
  // Islands: small dark landmasses poking through the blue.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = palette[0];
    ctx.beginPath();
    ctx.ellipse(random() * size, random() * size,
      randomRange(random, 4, 18), randomRange(random, 3, 10),
      random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Rocky worlds: blotchy continents and craters over the base wash.
function bakeRockyWorld(ctx, size, random, palette) {
  // Continents: overlapping soft blobs in the mid palette shades.
  for (let i = 0; i < 34; i++) {
    ctx.fillStyle = palette[1 + Math.floor(random() * (palette.length - 1))];
    ctx.globalAlpha = 0.35 + random() * 0.4;
    ctx.beginPath();
    ctx.ellipse(random() * size, random() * size,
      randomRange(random, size * 0.05, size * 0.2),
      randomRange(random, size * 0.04, size * 0.14),
      random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Craters: dark rings with a pale rim, scattered on desert and ice.
  for (let i = 0; i < 22; i++) {
    const x = random() * size;
    const y = random() * size;
    const r = randomRange(random, 2, size * 0.045);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 230, 200, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
}

// Ice world: a bright cap across the top of the disk, with pale flecks
// scattered over the lower half like wind-blown frost.
function bakeIceCap(ctx, size, random, palette) {
  const cap = ctx.createLinearGradient(0, 0, 0, size * 0.4);
  cap.addColorStop(0, 'rgba(230, 248, 255, 0.85)');
  cap.addColorStop(1, 'rgba(230, 248, 255, 0)');
  ctx.fillStyle = cap;
  ctx.fillRect(0, 0, size, size * 0.4);
  ctx.fillStyle = palette[3];
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(random() * size, size * (0.5 + random() * 0.35),
      randomRange(random, 2, 7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Scorched world: a hot glow bleeding up from the bottom edge.
function bakeHeatHaze(ctx, size, random, palette) {
  const glow = ctx.createLinearGradient(0, size, 0, size * 0.55);
  glow.addColorStop(0, 'rgba(255, 120, 40, 0.45)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, size * 0.55, size, size * 0.45);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = palette[3];
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(random() * size, size * (0.6 + random() * 0.35), randomRange(random, 2, 7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Bake every world's texture once and keep them by planet id.
export function bakeAllTextures(planets) {
  const textures = {};
  for (const planet of planets) {
    textures[planet.id] = bakePlanetTexture(planet);
  }
  return textures;
}
