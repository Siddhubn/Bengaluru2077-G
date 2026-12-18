import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { loadCityData } from './osm.js';
import { buildCity, setLayerVisible, project } from './city.js';
import { createHud, SECTORS } from './hud.js';
import { MODE } from './shaders.js';

const canvas = document.getElementById('c');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x010204);
scene.fog = new THREE.FogExp2(0x010204, 0.00009);

const camera = new THREE.PerspectiveCamera(48, 1, 4, 42000);
camera.position.set(3200, 2100, 3400);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    failIfMajorPerformanceCaveat: false,
  });
} catch (err) {
  document.getElementById('status').textContent =
    `WEBGL UNAVAILABLE · ${err.message}`;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 80;
controls.maxDistance = 18000;
controls.target.set(0, 0, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.62, 0.55, 0.28);
composer.addPass(bloom);

scene.add(new THREE.AmbientLight(0x6a90a4, 0.55));
const key = new THREE.DirectionalLight(0xb7dceb, 0.85);
key.position.set(4000, 6000, 2000);
scene.add(key);

let city = null;
let fly = false;
let flyT = 0;
let sectorTween = null;
let objectCount = 0;
let visible = true;

const hud = createHud({
  setMode(mode) {
    if (city?.buildingMat) city.buildingMat.uniforms.mode.value = mode;
    if (city?.layers?.roads) {
      city.layers.roads.traverse((o) => {
        if (o.material) o.material.opacity = mode === MODE.SIGNAL ? 0.2 : 0.72;
      });
    }
    if (city?.layers?.metro) {
      city.layers.metro.traverse((o) => {
        if (o.material?.color) {
          const base = o.material.userData?.baseColor ?? 0xd16cff;
          o.material.color.set(mode === MODE.SIGNAL ? 0xff66ff : base);
        }
      });
    }
  },
  getFly: () => fly,
  setFly(v) {
    fly = v;
    if (v) sectorTween = null;
  },
  setLayer(name, on) {
    if (city) setLayerVisible(city.layers, name, on);
  },
  flyToSector(sector) {
    fly = false;
    document.getElementById('flyBtn')?.classList.remove('active');
    document.getElementById('flyBtn')?.setAttribute('aria-pressed', 'false');
    const [tx, tz] = project(sector.lat, sector.lon);
    const offsets = {
      S1: [700, 1050, 1500],
      S2: [-400, 1150, 1600],
      S3: [900, 1250, 1600],
      S4: [1200, 1600, 2200],
    };
    const [ox, oy, oz] = offsets[sector.id] || [900, 1200, 1600];
    sectorTween = {
      t0: performance.now(),
      dur: 2200,
      fromCam: camera.position.clone(),
      toCam: new THREE.Vector3(tx + ox, oy, tz + oz),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(tx, 0, tz),
    };
  },
});

function resize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.setSize(w, h);
}

window.addEventListener('resize', resize);
resize();

document.addEventListener('visibilitychange', () => {
  visible = document.visibilityState === 'visible';
});

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function countObjects(root) {
  let n = 0;
  root.traverse(() => {
    n += 1;
  });
  return n;
}

async function boot() {
  try {
    const { dataset, status } = await loadCityData({
      onStatus: (msg) => hud.setStatus(msg),
    });
    hud.setStatus('MERGING CITY GEOMETRY…');
    // Yield so the veil can paint
    await new Promise((r) => requestAnimationFrame(r));

    city = buildCity(dataset);
    scene.add(city.root);
    objectCount = countObjects(city.root);

    const srcLabel =
      status === 'live' ? 'LIVE' : status === 'cache' ? 'CACHE' : 'BAKED';
    hud.setOsmStatus(srcLabel);
    hud.setStatus(
      `${city.stats.buildings.toLocaleString()} BUILDINGS · ${city.stats.roads.toLocaleString()} ROADS · ${city.stats.metro} METRO · ${city.stats.landmarks} LANDMARKS`,
    );

    // Soft settle on S1
    const s1 = SECTORS.S1;
    const [tx, tz] = project(s1.lat, s1.lon);
    controls.target.set(tx, 0, tz);
    camera.position.set(tx + 700, 1050, tz + 1500);
    controls.update();

    setTimeout(() => hud.hideLoader(), 420);
  } catch (err) {
    console.error(err);
    hud.setStatus(`FAILED · ${err.message}`);
  }
}

const clock = new THREE.Clock();

function frame() {
  const dt = clock.getDelta();
  const t = clock.elapsedTime;

  if (city?.buildingMat) city.buildingMat.uniforms.time.value = t;
  if (city?.groundMat) city.groundMat.uniforms.time.value = t;

  if (sectorTween) {
    const u = Math.min(1, (performance.now() - sectorTween.t0) / sectorTween.dur);
    const e = easeInOutCubic(u);
    camera.position.lerpVectors(sectorTween.fromCam, sectorTween.toCam, e);
    controls.target.lerpVectors(sectorTween.fromTarget, sectorTween.toTarget, e);
    if (u >= 1) sectorTween = null;
  } else if (fly) {
    flyT += dt;
    const r = 3600 + Math.sin(flyT * 0.11) * 400;
    const y = 1200 + Math.sin(flyT * 0.19) * 520;
    camera.position.set(Math.cos(flyT * 0.07) * r, y, Math.sin(flyT * 0.07) * r);
    controls.target.set(0, 40, 0);
  }

  controls.update();
  if (visible) {
    composer.render();
    hud.updateFrame(camera, controls, objectCount);
  }

  requestAnimationFrame(frame);
}

boot();
requestAnimationFrame(frame);
