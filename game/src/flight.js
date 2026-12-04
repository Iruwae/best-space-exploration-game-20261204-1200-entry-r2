// Flight: thrust, drift and fuel. The ship turns, burns, and coasts —
// every burn costs fuel, and coasting costs nothing.

import { CONFIG } from './config.js';

// Turn the ship toward a heading, limited by the turn rate.
export function steerToward(ship, targetAngle, dt) {
  let diff = targetAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-CONFIG.shipTurnRate * dt, Math.min(CONFIG.shipTurnRate * dt, diff));
  ship.angle += step;
}

// Fire the main engine along the ship's nose. Returns the fuel burned.
export function thrust(ship, dt) {
  const burn = CONFIG.fuelBurnPerSecond * dt;
  ship.vx += Math.cos(ship.angle) * CONFIG.shipThrust * dt;
  ship.vy += Math.sin(ship.angle) * CONFIG.shipThrust * dt;
  ship.thrusting = true;
  return burn;
}

// Coast: drag slowly bleeds speed, the ship keeps drifting. Drifting is
// free — the only fuel cost in the game is burning the engine.
export function coast(ship, dt) {
  const drag = Math.max(0, 1 - CONFIG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.thrusting = false;
}

// Clamp speed to the ship's top speed.
export function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }
}

// Move the ship one step and remember where it has been for the trail.
export function advanceShip(ship, dt) {
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
}

// How fast the ship is moving right now.
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Distance from the ship to a point on the chart.
export function distanceTo(ship, x, y) {
  return Math.hypot(x - ship.x, y - ship.y);
}

// One full flight step: steer, burn or coast, clamp, move.
export function stepFlight(expedition, input, dt) {
  const ship = expedition.ship;
  if (input.left) ship.angle -= CONFIG.shipTurnRate * dt;
  if (input.right) ship.angle += CONFIG.shipTurnRate * dt;
  if (input.thrust && expedition.fuel > 0) {
    expedition.fuel = Math.max(0, expedition.fuel - thrust(ship, dt));
  } else {
    coast(ship, dt);
  }
  clampSpeed(ship);
  advanceShip(ship, dt);
}
