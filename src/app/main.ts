import '../ui/styles.css';
import { FixedStepClock } from '../core/FixedStepClock';
import { createSnowScene, type SnowScene } from '../rendering/createSnowScene';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing application root');

app.innerHTML = `
  <canvas id="game" aria-label="Pine Valley biathlon snow scene"></canvas>
  <main class="menu" id="menu">
    <div class="brand"><span>WORLD CUP</span><strong>PINE VALLEY</strong></div>
    <h1>Biathlon</h1>
    <p>Individual sprint · 5 laps · 4 shooting bouts</p>
    <button id="play" type="button">Start race</button>
    <div class="controls">WASD to ski · W effort · Shift boost · Esc pause</div>
    <div class="version">v0.1.0</div>
  </main>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const menu = document.querySelector<HTMLElement>('#menu');
const play = document.querySelector<HTMLButtonElement>('#play');
if (!canvas || !menu || !play) throw new Error('Bootstrap UI failed');

let scene: SnowScene | null = null;
try {
  scene = createSnowScene(canvas);
} catch (error) {
  menu.innerHTML = `<h1>Unable to start</h1><p>WebGL 2 is required for the 3D game.</p><pre>${String(error)}</pre>`;
}

const clock = new FixedStepClock();
let running = false;
let lastFrame = performance.now();

play.addEventListener('click', () => {
  running = true;
  menu.classList.add('hidden');
});

window.addEventListener('resize', () => {
  if (!scene) return;
  scene.camera.aspect = window.innerWidth / window.innerHeight;
  scene.camera.updateProjectionMatrix();
  scene.renderer.setSize(window.innerWidth, window.innerHeight);
});

function frame(now: number): void {
  const frameSeconds = (now - lastFrame) / 1000;
  lastFrame = now;
  clock.advance(frameSeconds, () => undefined);
  if (scene) {
    if (running) scene.camera.position.x = Math.sin(now * 0.00012) * 2;
    scene.renderer.render(scene.scene, scene.camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
