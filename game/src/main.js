// main.js — boots Helios Drift: reads the URL (?shot= / ?seed= / ?auto=),
// wires keyboard + mouse, and runs the frame loop. Exposes the live game
// on window.__helios so automated checks can read its state.
import { Game } from './game.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'helios-drift-7';

const game = new Game(canvas, seed);
window.__helios = game;

const shot = params.get('shot');
if (shot) game.applyShot(shot);
if (params.get('auto') === '1') {
  game.autopilot = true;
  game.autoSpeed = parseInt(params.get('speed') || '1', 10) || 1;
  if (game.mode === 'title') game.launch();
}
if (params.get('mute') === '1') setMuted(true);

// ?report=1 mirrors the live state into the document title so an automated
// check can read it back without a debugger attached.
if (params.get('report') === '1') {
  window.addEventListener('error', (e) => { document.title = 'HELIOS ERROR: ' + e.message; });
  setInterval(() => {
    document.title = 'HELIOS ' + JSON.stringify({
      mode: game.mode, won: !!game.won, frames,
      contracts: game.contractsDone.size, scanned: game.scanned.size,
      fuel: Math.round(game.fuel), hull: Math.round(game.hull),
      he3: game.he3, credits: game.credits,
      x: Math.round(game.ship.x), y: Math.round(game.ship.y),
    });
  }, 500);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  game.onKey(e.code, true);
});
window.addEventListener('keyup', (e) => game.onKey(e.code, false));
canvas.addEventListener('click', (e) => game.onClick(e.clientX, e.clientY));
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = (e.clientX - rect.left) * (1280 / rect.width);
  game.mouse.y = (e.clientY - rect.top) * (720 / rect.height);
});

let last = performance.now();
let frames = 0;
function frame(now) {
  // Under virtual time (headless screenshots / autopilot checks) the clock
  // can report a zero delta; fall back to a fixed step so the loop still
  // advances instead of freezing with dt = 0.
  let dt = (now - last) / 1000;
  if (!(dt > 0)) dt = 1 / 60;
  dt = Math.min(0.05, dt);
  last = now;
  frames++;
  const steps = game.autopilot ? game.autoSpeed : 1;
  for (let i = 0; i < steps; i++) game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
