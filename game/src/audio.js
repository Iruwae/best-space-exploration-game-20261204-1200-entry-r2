// Sound: small synthesised effects through WebAudio. No audio files,
// no network — every sound is an oscillator shaped in code.

// The shared audio context, created lazily on the first user gesture.
let audioContext = null;
let muted = false;

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

// One short tone: a frequency that slides, with a quick fade.
function playTone(startFreq, endFreq, duration, type, volume) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || 'sine';
  oscillator.frequency.setValueAtTime(startFreq, ctx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

// The scan ping: a bright blip that falls away as the ring expands.
// Every effect is quiet on purpose — the chart is the star, not the noise.
export function playScanPing() {
  playTone(880, 320, 0.5, 'sine', 0.14);
}

// A site revealed: two rising notes, a small chime.
export function playRevealChime() {
  playTone(660, 660, 0.12, 'triangle', 0.12);
  setTimeout(() => playTone(990, 990, 0.2, 'triangle', 0.12), 110);
}

// A discovery landing: a warm three-note chord, low to high.
export function playDiscoveryChord() {
  playTone(392, 392, 0.25, 'triangle', 0.14);
  setTimeout(() => playTone(523, 523, 0.25, 'triangle', 0.14), 120);
  setTimeout(() => playTone(784, 784, 0.4, 'triangle', 0.14), 240);
}

// The fuel warning: a low double thud when the tanks run dry.
export function playLowFuelAlarm() {
  playTone(160, 90, 0.3, 'square', 0.08);
  setTimeout(() => playTone(160, 90, 0.3, 'square', 0.08), 320);
}

// The survey complete: a short rising sweep.
export function playSurveyDone() {
  playTone(440, 880, 0.35, 'sine', 0.12);
}

// Silence everything. The game never unmutes itself.
export function muteAudio() {
  muted = true;
}

export function unmuteAudio() {
  muted = false;
  ensureContext();
}
