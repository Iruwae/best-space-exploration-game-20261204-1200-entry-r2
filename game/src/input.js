// Input: keyboard and mouse. The chart is steered with keys and clicked
// with the mouse — nothing in this file touches the game state itself.

import { planetPosition } from './world.js';

// The live key state the flight step reads each frame.
export function newInput() {
  return {
    left: false,
    right: false,
    thrust: false,
    scanPressed: false,
    surveyPressed: false,
    click: null, // {x, y} in canvas pixels, consumed by the main loop
  };
}

// Wire the keyboard: arrows or WASD to fly, Space to scan, E to survey.
export function bindKeyboard(input) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = true;
        event.preventDefault();
        break;
      case 'ArrowUp':
      case 'KeyW':
        input.thrust = true;
        event.preventDefault();
        break;
      case 'Space':
        input.scanPressed = true;
        event.preventDefault();
        break;
      case 'KeyE':
        input.surveyPressed = true;
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (event) => {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = false;
        break;
      case 'ArrowUp':
      case 'KeyW':
        input.thrust = false;
        break;
      default:
        break;
    }
  });
}

// Wire the mouse: a click on the chart picks a destination planet.
// The click is stored and consumed by the main loop, never handled here.
export function bindMouse(input, canvas, state, camera) {
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    input.click = { x, y };
  });
}

// Turn a click into the nearest planet within a generous radius,
// so clicking near a world selects it even at thumbnail distance.
export function planetAtClick(state, camera, click, viewWidth, viewHeight) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of state.planets) {
    const pos = planetPosition(planet);
    const screenX = (pos.x - camera.x) * camera.zoom + viewWidth / 2;
    const screenY = (pos.y - camera.y) * camera.zoom + viewHeight / 2;
    const distance = Math.hypot(click.x - screenX, click.y - screenY);
    const reach = planet.radius * camera.zoom + 40;
    if (distance < reach && distance < bestDistance) {
      best = planet;
      bestDistance = distance;
    }
  }
  return best;
}
