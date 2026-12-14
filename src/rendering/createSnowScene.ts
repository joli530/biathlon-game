import * as THREE from 'three';

export interface SnowScene {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

export function createSnowScene(canvas: HTMLCanvasElement): SnowScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a8c8dc');
  scene.fog = new THREE.Fog('#c8dce8', 70, 180);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(20, 16, 28);
  camera.lookAt(0, 1, 0);

  const hemi = new THREE.HemisphereLight('#edf7ff', '#778899', 2.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4dc', 3.2);
  sun.position.set(-30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const snow = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240, 20, 20),
    new THREE.MeshStandardMaterial({ color: '#eef6f8', roughness: 0.95 }),
  );
  snow.rotation.x = -Math.PI / 2;
  snow.receiveShadow = true;
  scene.add(snow);

  const track = new THREE.Mesh(
    new THREE.RingGeometry(24, 31, 96),
    new THREE.MeshStandardMaterial({ color: '#dfe9ec', roughness: 1 }),
  );
  track.rotation.x = -Math.PI / 2;
  track.position.y = 0.03;
  track.receiveShadow = true;
  scene.add(track);

  const trunkGeometry = new THREE.CylinderGeometry(0.18, 0.25, 3.2, 6);
  const crownGeometry = new THREE.ConeGeometry(1.8, 5, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#4d3528' });
  const crownMaterial = new THREE.MeshStandardMaterial({ color: '#1f5a45', roughness: 1 });
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const radius = 42 + (i % 5) * 4;
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    const crown = new THREE.Mesh(crownGeometry, crownMaterial);
    crown.position.y = 3.6;
    const tree = new THREE.Group();
    tree.add(trunk, crown);
    tree.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    tree.rotation.y = angle;
    tree.traverse((part) => { if (part instanceof THREE.Mesh) part.castShadow = true; });
    scene.add(tree);
  }

  return { renderer, scene, camera };
}
