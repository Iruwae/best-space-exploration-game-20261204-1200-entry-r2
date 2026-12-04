// Scanning: an expanding ring from the ship that answers — it pings,
// then reveals every site inside its reach.

import { CONFIG } from './config.js';

// A new scan, centred on the ship, starting from nothing.
export function startScan(expedition) {
  return {
    active: true,
    x: expedition.ship.x,
    y: expedition.ship.y,
    radius: 0,
    maxRadius: CONFIG.scanRange,
    revealed: [],
    cooldown: CONFIG.scanCooldown,
  };
}

// Grow the ring one step. Returns the sites it has just revealed.
export function stepScan(scan, expedition, dt) {
  if (!scan.active) return [];
  scan.radius += CONFIG.scanSpeed * dt;
  const fresh = [];
  for (const planet of expedition.planets) {
    for (const site of planet.sites) {
      if (site.found) continue;
      // A hidden site only answers once its world has been scanned.
      if (site.hidden && !planet.scanned) continue;
      const dx = siteX(planet, site) - scan.x;
      const dy = siteY(planet, site) - scan.y;
      if (Math.hypot(dx, dy) <= scan.radius && !scan.revealed.includes(site)) {
        scan.revealed.push(site);
        fresh.push({ planet, site });
      }
    }
  }
  if (scan.radius >= scan.maxRadius) scan.active = false;
  return fresh;
}

// Where a site sits on the chart: near its planet, at a fixed offset.
export function siteX(planet, site) {
  const angle = siteAngle(site);
  const distance = planet.radius + 190;
  return Math.cos(planet.orbitAngle) * planet.orbitRadius + Math.cos(angle) * distance;
}

export function siteY(planet, site) {
  const angle = siteAngle(site);
  const distance = planet.radius + 190;
  return Math.sin(planet.orbitAngle) * planet.orbitRadius + Math.sin(angle) * distance;
}

// A site's fixed angle around its planet, derived from its own name,
// so the same site always sits in the same place.
function siteAngle(site) {
  let hash = 0;
  for (let i = 0; i < site.id.length; i++) hash = (hash * 31 + site.id.charCodeAt(i)) >>> 0;
  return (hash % 360) * (Math.PI / 180);
}

// The scan is finished when the ring has faded past its full reach.
export function scanFinished(scan) {
  return !scan.active;
}

// Can the ship scan right now? It needs fuel and a cooled scanner.
export function canScan(expedition, scan) {
  return expedition.fuel > CONFIG.fuelScanCost && (!scan || !scan.active) && (!scan || scan.cooldown <= 0);
}
