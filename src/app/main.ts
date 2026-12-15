import '../ui/styles.css';
import * as THREE from 'three';
import { FixedStepClock } from '../core/FixedStepClock';
import { safeParseCourseDefinition } from '../config/courseSchema';
import { raceFormatSchema, type RaceFormat } from '../config/raceSchema';
import { tuningSchema, type Tuning } from '../config/tuningSchema';
import { compileCourse, type CompiledCourse } from '../course/CourseCompiler';
import { stepSkiState, type SkiInput } from '../skiing/SkiMovement';
import { completeBout, createAthletes, rankAthletes, startRace } from '../race/RaceController';
import type { AthleteRaceState } from '../race/RaceTypes';
import { applyMouseAim, createShootingState, takeShot, updateSway, type ShootingState } from '../shooting/ShootingState';
import { profileForDifficulty, seededAiHit, type AiDifficulty } from '../ai/AthleteProfiles';
import { loadSettings, saveSettings, saveBest, type GameSettings } from '../persistence/localStore';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing application root');

app.innerHTML = `
  <canvas id="game" aria-label="Pine Valley biathlon race"></canvas>
  <main class="menu" id="menu">
    <div class="brand"><span>WORLD CUP</span><strong>PINE VALLEY</strong></div>
    <h1>Biathlon</h1>
    <p>Arcade Individual · 5 laps · 4 shooting bouts</p>
    <label class="menu-select">Race format <select id="formatSelect"><option value="arcade-individual">Arcade Individual · 20s misses</option><option value="official-individual">Official-style · 60s misses</option></select></label>
    <label class="menu-select">Difficulty <select id="difficultySelect"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select></label>
    <div class="menu-actions"><button id="play" type="button">Start race</button><button id="openSettings" type="button">Settings</button></div>
    <div class="controls">W/↑ effort · S/↓ brake · A/D steer · Shift boost · M next shooting · Esc pause</div>
    <div id="load-error" class="load-error"></div>
    <div class="version">v1.0.0</div>
  </main>
  <section id="hud" class="hud hidden">
    <div class="hud-top"><div id="clock">00:00.0</div><div id="lap">Lap 1 / 5</div><div id="rank">Rank —</div></div>
    <div class="leaderboard" id="leaderboard"></div>
    <div class="meters"><label>Speed <strong id="speed">0.0 m/s</strong></label><div class="bar"><i id="speedBar"></i></div><label>Energy <strong id="energy">100%</strong></label><div class="bar"><i id="energyBar"></i></div><label>Fatigue <strong id="fatigue">0%</strong></label><div class="bar warn"><i id="fatigueBar"></i></div></div>
    <canvas id="minimap" width="180" height="130"></canvas>
  </section>
  <section id="shootingHud" class="shooting-hud hidden">
    <div class="position" id="position">PRONE</div>
    <div class="targets" id="targetStatus"></div>
    <div id="shots">Shots 5</div>
    <div id="shootTime">00:00.0</div>
    <button id="beginShooting" type="button">Begin shooting</button>
  </section>
  <section id="pause" class="pause hidden"><h2>Paused</h2><button id="resume" type="button">Resume</button><button id="pauseRestart" type="button">Restart</button></section>
  <section id="results" class="results hidden"><h2>Final Results</h2><div id="resultTable"></div><button id="restart" type="button">Restart</button><button id="menuButton" type="button">Main menu</button></section>
  <section id="settings" class="settings hidden">
    <h2>Settings</h2>
    <label>Mouse sensitivity <input id="sensitivity" type="range" min="0.0008" max="0.004" step="0.0001" /></label>
    <label><input id="invertedY" type="checkbox" /> Invert vertical mouse</label>
    <label><input id="reducedMotion" type="checkbox" /> Reduced motion</label>
    <label>Graphics <select id="graphicsSelect"><option value="high">High</option><option value="low">Low</option></select></label>
    <button id="closeSettings" type="button">Close</button>
  </section>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const play = document.querySelector<HTMLButtonElement>('#play')!;
const hud = document.querySelector<HTMLElement>('#hud')!;
const shootingHud = document.querySelector<HTMLElement>('#shootingHud')!;
const pauseOverlay = document.querySelector<HTMLElement>('#pause')!;
const resultsOverlay = document.querySelector<HTMLElement>('#results')!;
const loadError = document.querySelector<HTMLElement>('#load-error')!;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc2d5');
scene.fog = new THREE.Fog('#c8dce8', 170, 360);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 500);
camera.up.set(0, 1, 0);
const cameraTarget = new THREE.Vector3();

const hemi = new THREE.HemisphereLight('#edf7ff', '#61717a', 2.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4dc', 3.4);
sun.position.set(-80, 120, 60); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);

let course: CompiledCourse;
let format: RaceFormat;
let tuning: Tuning;
let athletes: AthleteRaceState[] = [];
let shooting: ShootingState | null = null;
let appMode: 'menu' | 'countdown' | 'race' | 'paused' | 'results' = 'menu';
let countdown = 3;
let pointerReady = false;
let ignorePointerClick = false;
let tick = 0;
const clock = new FixedStepClock();
let lastFrame = performance.now();

const keys = new Set<string>();
const skiMeshes = new Map<string, THREE.Group>();
const targetMeshes: THREE.Mesh[] = [];

let settings: GameSettings = loadSettings();
let aiDifficulty: AiDifficulty = settings.difficulty;

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`);
  return response.json();
}

async function loadGameData(): Promise<boolean> {
  try {
    const base = import.meta.env.BASE_URL;
    const courseInput = await fetchJson(`${base}courses/pine-valley.json`);
    const formatSelect = document.querySelector<HTMLSelectElement>('#formatSelect');
    const formatId = formatSelect?.value ?? 'arcade-individual';
    const formatInput = await fetchJson(`${base}race-formats/${formatId}.json`);
    const tuningInput = await fetchJson(`${base}tuning/default.json`);
    const courseParsed = safeParseCourseDefinition(courseInput);
    const formatParsed = raceFormatSchema.safeParse(formatInput);
    const tuningParsed = tuningSchema.safeParse(tuningInput);
    if (!courseParsed.success) throw new Error(courseParsed.error.issues.map((i) => i.message).join('; '));
    if (!formatParsed.success) throw new Error(formatParsed.error.issues.map((i) => i.message).join('; '));
    if (!tuningParsed.success) throw new Error(tuningParsed.error.issues.map((i) => i.message).join('; '));
    course = compileCourse(courseParsed.data);
    format = formatParsed.data;
    tuning = tuningParsed.data;
    buildCourseScene();
    buildAthletes();
    buildTargets();
    return true;
  } catch (error) {
    loadError.textContent = `Unable to load race: ${String(error)}`;
    play.disabled = true;
    return false;
  }
}

function buildCourseScene(): void {
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), new THREE.MeshStandardMaterial({ color: '#eef6f8', roughness: 0.95 }));
  snow.rotation.x = -Math.PI / 2; snow.receiveShadow = true; scene.add(snow);

  const groomed = createGroomedRibbon();
  groomed.receiveShadow = true;
  scene.add(groomed);

  for (const segment of [course.rangeEntry, course.rangeExit, course.finish]) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(segment.table.points), new THREE.LineBasicMaterial({ color: '#b9d9e5', linewidth: 3 }));
    scene.add(line);
  }

  const trunkGeometry = new THREE.CylinderGeometry(0.15, 0.25, 2.8, 5);
  const crownGeometry = new THREE.ConeGeometry(1.5, 4.5, 7);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#4e3a2d' });
  const crownMaterial = new THREE.MeshStandardMaterial({ color: '#245a43' });
  for (let i = 0; i < 52; i++) {
    const angle = i * 2.399963;
    const radius = 145 + (i % 7) * 9;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 75 && z < 10 && z > -70) continue;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    const crown = new THREE.Mesh(crownGeometry, crownMaterial); crown.position.y = 3.2;
    tree.add(trunk, crown); tree.position.set(x, 0, z); tree.traverse((p) => { if (p instanceof THREE.Mesh) p.castShadow = true; }); scene.add(tree);
  }

  const range = new THREE.Mesh(new THREE.BoxGeometry(26, 0.12, 16), new THREE.MeshStandardMaterial({ color: '#f2f5ed' }));
  range.position.set(0, 0.12, -42); range.receiveShadow = true; scene.add(range);
}

function buildAthletes(): void {
  athletes = createAthletes(format, tuning);
  for (const athlete of athletes) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 5, 8), new THREE.MeshStandardMaterial({ color: athlete.color }));
    body.position.y = 1.05; body.castShadow = true; group.add(body);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.08), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    bib.position.set(0, 1.55, -0.32); group.add(bib);
    scene.add(group); skiMeshes.set(athlete.id, group);
  }
}

function buildTargets(): void {
  for (let i = 0; i < 5; i++) {
    const target = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 24), new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.7 }));
    target.rotation.x = Math.PI / 2;
    target.position.set(-2.4 + i * 1.2, 1.1, -88);
    scene.add(target); targetMeshes.push(target);
  }
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = (seconds % 60).toFixed(1).padStart(4, '0');
  return `${minutes.toString().padStart(2, '0')}:${remainder}`;
}

function resetRace(): void {
  const formatSelect = document.querySelector<HTMLSelectElement>('#formatSelect');
  const difficultySelect = document.querySelector<HTMLSelectElement>('#difficultySelect');
  aiDifficulty = (difficultySelect?.value as AiDifficulty) ?? settings.difficulty;
  settings.difficulty = aiDifficulty;
  saveSettings(settings);
  const formatId = formatSelect?.value ?? 'arcade-individual';
  fetch(`${import.meta.env.BASE_URL}race-formats/${formatId}.json`).then((response) => response.json()).then((input) => {
    const parsed = raceFormatSchema.safeParse(input);
    if (parsed.success) format = parsed.data;
    athletes = createAthletes(format, tuning);
    for (const athlete of athletes) athlete.phase = 'WAITING_FOR_START';
    shooting = null; pointerReady = false;
    if (document.pointerLockElement) document.exitPointerLock();
    appMode = 'countdown'; countdown = 3;
    menu.classList.add('hidden'); hud.classList.remove('hidden'); shootingHud.classList.add('hidden'); resultsOverlay.classList.add('hidden'); pauseOverlay.classList.add('hidden');
  }).catch(() => { loadError.textContent = 'Unable to load the selected race format'; });
}

function enterShooting(athlete: AthleteRaceState): void {
  const bout = format.shootingBouts[athlete.lap - 1];
  athlete.phase = 'SHOOTING';
  shooting = createShootingState(bout?.position ?? 'prone');
  athlete.targets = [false, false, false, false, false];
  athlete.shotsRemaining = 5;
  pointerReady = false;
  ignorePointerClick = true;
}

function enterFinish(athlete: AthleteRaceState): void {
  athlete.phase = 'FINISHED';
  athlete.ski.speed = 0;
}

function stepAthlete(athlete: AthleteRaceState, dt: number): void {
  athlete.elapsedSeconds += dt;
  if (athlete.phase === 'SKIING') {
    athlete.skiingSeconds += dt;
    if (!athlete.isPlayer) {
      const effort = 0.58 + (Math.sin((tick + athlete.bib * 19) * 0.013) + 1) * 0.12;
      const profileIndex = athlete.bib - 2;
      const profile = profileForDifficulty(aiDifficulty, profileIndex);
      const steer = Math.sin((tick + athlete.bib * 31) * 0.006) * 0.28;
      stepSkiState(course, { ...tuning, highEffortSpeed: tuning.highEffortSpeed * profile.skiingAbility }, athlete.ski, { effort, brake: false, steer, boost: effort > 0.78 }, dt);
    }
    if (athlete.ski.distanceMeters >= course.skiLoop.table.length) {
      if (athlete.lap <= format.shootingBouts.length) {
        athlete.phase = 'RANGE_APPROACH'; athlete.rangeProgress = 0;
        athlete.ski.distanceMeters = course.skiLoop.table.length;
      } else {
        enterFinish(athlete);
      }
    }
  } else if (athlete.phase === 'RANGE_APPROACH') {
    athlete.rangeSeconds += dt;
    athlete.rangeProgress += dt * (athlete.isPlayer ? 0.75 : 1.05);
    athlete.ski.speed = Math.max(0, athlete.ski.speed - 5 * dt);
    if (athlete.rangeProgress >= 1) {
      if (athlete.isPlayer) enterShooting(athlete);
      else {
        athlete.phase = 'SHOOTING'; athlete.shotsRemaining = 5; athlete.targets = [false, false, false, false, false];
        athlete.rangeProgress = 0;
      }
    }
  } else if (athlete.phase === 'SHOOTING' && !athlete.isPlayer) {
    athlete.rangeSeconds += dt;
    athlete.rangeProgress += dt;
    if (athlete.rangeProgress >= 1.2 && athlete.shotsRemaining > 0) {
      const shot = athlete.shotsRemaining - 1;
      const profile = profileForDifficulty(aiDifficulty, athlete.bib);
      if (seededAiHit(profile, athlete.bib, shot, tick)) {
        const open = athlete.targets.findIndex((hit) => !hit);
        if (open >= 0) athlete.targets[open] = true;
      }
      athlete.shotsRemaining--;
      athlete.rangeProgress = 0;
    }
    if (athlete.shotsRemaining <= 0) {
      const position = format.shootingBouts[athlete.lap - 1]?.position ?? 'standing';
      completeBout(athlete, format, position);
    }
  } else if (athlete.phase === 'RANGE_EXIT') {
    athlete.rangeSeconds += dt;
    athlete.exitProgress += dt * 0.65;
    if (athlete.exitProgress >= 1) {
      athlete.phase = 'SKIING'; athlete.lap++;
      athlete.ski.distanceMeters = 0;
      athlete.ski.speed = 3;
    }
  }
}

function updatePlayerShooting(dt: number): void {
  if (!shooting) return;
  const player = athletes[0];
  player.rangeSeconds += dt;
  updateSway(shooting, player.ski.fatigue, 0.0018, dt);
  if (shooting.shotsRemaining <= 0) {
    const position = shooting.position;
    player.targets = [...shooting.targets];
    completeBout(player, format, position);
    shooting = null;
    if (document.pointerLockElement) document.exitPointerLock();
  }
}

function updateSimulation(dt: number): void {
  tick++;
  if (appMode !== 'race') return;
  for (const athlete of athletes) {
    stepAthlete(athlete, dt);
  }
  updatePlayerShooting(dt);

  const player = athletes[0];
  if (athletes.every((a) => a.phase === 'FINISHED' || a.dnf)) {
    appMode = 'results';
    hud.classList.add('hidden'); shootingHud.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    showResults();
  }
  void player;
}

function showResults(): void {
  const ranked = rankAthletes(athletes);
  const rows = ranked.map((athlete, i) => {
    const hits = athlete.bouts.reduce((sum, bout) => sum + bout.hits, 0);
    const adjusted = athlete.elapsedSeconds + athlete.penaltySeconds;
    return `<div class="result-row ${athlete.isPlayer ? 'player' : ''}"><b>${i + 1}</b><span>${athlete.bib} ${athlete.name}</span><span>${formatTime(adjusted)}</span><span>${hits}/20</span><span>+${athlete.penaltySeconds.toFixed(0)}s</span></div>`;
  }).join('');
  document.querySelector('#resultTable')!.innerHTML = `<div class="result-head"><b>Rank</b><span>Athlete</span><span>Adjusted</span><span>Hits</span><span>Penalty</span></div>${rows}`;
  resultsOverlay.classList.remove('hidden');

  const player = athletes.find((athlete) => athlete.isPlayer);
  if (player) {
    saveBest({ courseId: 'pine-valley', formatId: format.id, difficulty: aiDifficulty, seconds: player.elapsedSeconds + player.penaltySeconds });
  }
}

function renderAthletes(): void {
  for (const athlete of athletes) {
    const mesh = skiMeshes.get(athlete.id);
    if (!mesh) continue;
    let frame;
    if (athlete.phase === 'RANGE_APPROACH' || athlete.phase === 'SHOOTING' || athlete.phase === 'RANGE_EXIT') {
      const branch = athlete.phase === 'RANGE_EXIT' ? course.rangeExit : course.rangeEntry;
      const distance = THREE.MathUtils.clamp(athlete.rangeProgress * branch.table.length, 0, branch.table.length);
      frame = course.worldPosition(branch.id, distance, 0);
    } else {
      frame = course.worldPosition(athlete.ski.segmentId, athlete.ski.distanceMeters, athlete.ski.lateralOffsetMeters);
    }
    mesh.position.copy(frame.position);
    mesh.position.y += 0.05;
    mesh.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
  }
}

function updateCameras(): void {
  const player = athletes[0];
  camera.up.set(0, 1, 0);
  if (shooting || player?.phase === 'SHOOTING') {
    const eye = course.worldPosition('range-entry', course.rangeEntry.table.length * 0.98, 0).position;
    camera.position.set(eye.x, shooting?.position === 'standing' ? 1.65 : 1.05, eye.z);
    camera.lookAt(eye.x, 1.1, eye.z - 50);
  } else if (player) {
    const frame = course.worldPosition(player.ski.segmentId, player.ski.distanceMeters, player.ski.lateralOffsetMeters);
    const forward = frame.tangent.clone();
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, 1);
    forward.normalize();

    const athletePosition = frame.position.clone();
    athletePosition.y += 1.0;
    const desiredPosition = athletePosition.clone()
      .addScaledVector(forward, -tuning.cameraBehind)
      .add(new THREE.Vector3(0, tuning.cameraHeight - 1.0, 0));
    const desiredTarget = athletePosition.clone().addScaledVector(forward, tuning.cameraLookAhead);

    const smoothing = settings.reducedMotion ? 0.04 : 0.18;
    camera.position.lerp(desiredPosition, smoothing);
    cameraTarget.lerp(desiredTarget, smoothing * 1.25);
    camera.lookAt(cameraTarget);
  }
}

function updateHud(): void {
  const player = athletes[0];
  if (!player) return;
  document.querySelector('#clock')!.textContent = formatTime(player.elapsedSeconds);
  document.querySelector('#lap')!.textContent = `Lap ${Math.min(player.lap, format.laps)} / ${format.laps}`;
  const ranked = rankAthletes(athletes);
  const rank = ranked.findIndex((a) => a.isPlayer) + 1;
  document.querySelector('#rank')!.textContent = `Rank ${rank}`;
  document.querySelector('#speed')!.textContent = `${player.ski.speed.toFixed(1)} m/s`;
  document.querySelector('#energy')!.textContent = `${Math.round(player.ski.energy * 100)}%`;
  document.querySelector('#fatigue')!.textContent = `${Math.round(player.ski.fatigue * 100)}%`;
  document.querySelector('#speedBar')!.setAttribute('style', `width:${Math.min(100, player.ski.speed / tuning.maximumDownhillSpeed * 100)}%`);
  document.querySelector('#energyBar')!.setAttribute('style', `width:${player.ski.energy * 100}%`);
  document.querySelector('#fatigueBar')!.setAttribute('style', `width:${player.ski.fatigue * 100}%`);
  document.querySelector('#leaderboard')!.innerHTML = ranked.slice(0, 5).map((a, i) => `<div><b>${i + 1}</b><i style="background:${a.color}"></i><span>${a.name}</span><em>${a.phase === 'FINISHED' ? formatTime(a.elapsedSeconds + a.penaltySeconds) : 'PROV.'}</em></div>`).join('');
  drawMinimap(player);
  if (shooting) {
    shootingHud.classList.remove('hidden'); hud.classList.add('hidden');
    document.querySelector('#position')!.textContent = shooting.position.toUpperCase();
    document.querySelector('#shots')!.textContent = `Shots ${shooting.shotsRemaining}`;
    document.querySelector('#shootTime')!.textContent = formatTime(player.elapsedSeconds);
    document.querySelector('#targetStatus')!.innerHTML = shooting.targets.map((hit) => `<i class="target-dot ${hit ? 'hit' : ''}"></i>`).join('');
  } else {
    shootingHud.classList.add('hidden'); hud.classList.remove('hidden');
  }
}

function drawMinimap(player: AthleteRaceState): void {
  const map = document.querySelector<HTMLCanvasElement>('#minimap')!;
  const context = map.getContext('2d')!;
  context.clearRect(0, 0, map.width, map.height);
  context.strokeStyle = '#dce8eb'; context.lineWidth = 7;
  context.beginPath();
  course.skiLoop.table.points.forEach((point, i) => {
    const x = 90 + point.x * 0.22;
    const y = 65 + point.z * 0.22;
    if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
  });
  context.closePath(); context.stroke();
  athletes.forEach((athlete) => {
    const frame = course.worldPosition(athlete.ski.segmentId, athlete.ski.distanceMeters, athlete.ski.lateralOffsetMeters);
    context.fillStyle = athlete.isPlayer ? '#ffffff' : athlete.color;
    context.beginPath(); context.arc(90 + frame.position.x * 0.22, 65 + frame.position.z * 0.22, athlete.isPlayer ? 5 : 3, 0, Math.PI * 2); context.fill();
  });
  void player;
}

play.addEventListener('click', () => resetRace());
document.querySelector('#resume')!.addEventListener('click', () => { appMode = 'race'; pauseOverlay.classList.add('hidden'); });
document.querySelector('#pauseRestart')!.addEventListener('click', () => resetRace());
document.querySelector('#restart')!.addEventListener('click', () => resetRace());
document.querySelector('#menuButton')!.addEventListener('click', () => { appMode = 'menu'; resultsOverlay.classList.add('hidden'); menu.classList.remove('hidden'); hud.classList.add('hidden'); });

document.querySelector('#beginShooting')!.addEventListener('click', () => {
  if (pointerReady) return;
  ignorePointerClick = true;
  canvas.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  pointerReady = document.pointerLockElement === canvas;
  if (!pointerReady && appMode === 'race' && shooting) {
    appMode = 'paused';
    pauseOverlay.classList.remove('hidden');
  }
});

document.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement === canvas && shooting) {
    applyMouseAim(shooting, event.movementX, event.movementY, settings.sensitivity, settings.invertedY);
  }
});

document.addEventListener('mousedown', (event) => {
  if (event.button !== 0 || document.pointerLockElement !== canvas || !shooting) return;
  if (ignorePointerClick) { ignorePointerClick = false; return; }
  let hit: number | null = null;
  for (let i = 0; i < 5; i++) {
    const targetX = (i - 2) * 0.52;
    if (Math.abs(shooting.aimX - targetX) < 0.14 && Math.abs(shooting.aimY) < 0.15) { hit = i; break; }
  }
  takeShot(shooting, hit);
  targetMeshes.forEach((target, i) => {
    const mat = target.material as THREE.MeshStandardMaterial;
    mat.color.set(shooting?.targets[i] ? '#ffffff' : '#111318');
  });
});

window.addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'KeyM' && !event.repeat) {
    event.preventDefault();
    if (appMode === 'countdown') {
      appMode = 'race';
      startRace(athletes);
    }
    jumpToNextShooting();
  }
  if (event.code === 'Escape' && appMode === 'race') {
    event.preventDefault(); appMode = 'paused'; pauseOverlay.classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => { keys.clear(); if (appMode === 'race') { appMode = 'paused'; pauseOverlay.classList.remove('hidden'); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && appMode === 'race') { appMode = 'paused'; pauseOverlay.classList.remove('hidden'); } });

function playerInput(): SkiInput {
  const effort = keys.has('KeyW') || keys.has('ArrowUp') ? 0.65 : 0;
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let steer = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
  return { effort, brake: keys.has('KeyS') || keys.has('ArrowDown'), steer, boost };
}

function resize(): void {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
}
window.addEventListener('resize', resize); resize();

function frame(now: number): void {
  const dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (appMode === 'countdown') {
    countdown -= dt;
    if (countdown <= 0) { appMode = 'race'; startRace(athletes); }
  }
  clock.advance(dt, (fixedDt) => {
    if (appMode === 'race') {
      const player = athletes[0];
      if (player?.phase === 'SKIING') {
        stepSkiState(course, tuning, player.ski, playerInput(), fixedDt);
      }
      updateSimulation(fixedDt);
    }
  });
  if (appMode === 'race') {
    renderAthletes();
    updateCameras();
    updateHud();
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

const sensitivityInput = document.querySelector<HTMLInputElement>('#sensitivity')!;
const invertedInput = document.querySelector<HTMLInputElement>('#invertedY')!;
const reducedInput = document.querySelector<HTMLInputElement>('#reducedMotion')!;
const graphicsSelect = document.querySelector<HTMLSelectElement>('#graphicsSelect')!;
sensitivityInput.value = String(settings.sensitivity);
invertedInput.checked = settings.invertedY;
reducedInput.checked = settings.reducedMotion;
graphicsSelect.value = settings.graphics;

async function initSettings(): Promise<void> {
  const saved = loadSettings();
  Object.assign(settings, saved);
  renderer.setPixelRatio(saved.graphics === 'low' ? 1 : Math.min(devicePixelRatio, 2));
}

document.querySelector('#openSettings')!.addEventListener('click', () => {
  menu.classList.add('hidden');
  document.querySelector<HTMLElement>('#settings')!.classList.remove('hidden');
});
document.querySelector('#closeSettings')!.addEventListener('click', () => {
  settings = { ...settings, sensitivity: Number(sensitivityInput.value), invertedY: invertedInput.checked, reducedMotion: reducedInput.checked, graphics: graphicsSelect.value as 'low' | 'high' };
  saveSettings(settings);
  renderer.setPixelRatio(settings.graphics === 'low' ? 1 : Math.min(devicePixelRatio, 2));
  appMode = 'menu';
  document.querySelector<HTMLElement>('#settings')!.classList.add('hidden');
  menu.classList.remove('hidden');
});

loadGameData().then(() => { appMode = 'menu'; requestAnimationFrame(frame); initSettings(); });

function createGroomedRibbon(): THREE.Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const halfWidth = course.skiLoop.widthMeters / 2;
  const pointCount = course.skiLoop.table.points.length;

  for (let i = 0; i < pointCount; i++) {
    const distance = course.skiLoop.table.length * (i / (pointCount - 1));
    const frame = course.worldPosition('ski-loop', distance, 0);
    const lateral = frame.normal.clone().multiplyScalar(halfWidth);
    const left = frame.position.clone().add(lateral);
    const right = frame.position.clone().sub(lateral);
    positions.push(left.x, left.y + 0.06, left.z, right.x, right.y + 0.06, right.z);
    if (i < pointCount - 1) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: '#dce8eb', roughness: 1, side: THREE.DoubleSide }),
  );
}

function jumpToNextShooting(): void {
  if (appMode !== 'race') return;
  const player = athletes[0];
  if (!player) return;
  if (player.phase !== 'SKIING') return;

  if (player.lap <= format.shootingBouts.length) {
    player.phase = 'RANGE_APPROACH';
    player.rangeProgress = 0;
    player.ski.speed = 0;
  } else {
    enterFinish(player);
  }
}
