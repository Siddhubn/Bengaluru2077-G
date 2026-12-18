import * as THREE from 'three';

export interface CitySceneBundle {
  scene: THREE.Scene;
  ambient: THREE.AmbientLight;
  key: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
}

const DAY_BG = 0x87a0b4;
const NIGHT_BG = 0x05080c;

export function createCityScene(): CitySceneBundle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT_BG);
  scene.fog = new THREE.FogExp2(NIGHT_BG, 0.00008);

  const ambient = new THREE.AmbientLight(0x6a90a4, 0.55);
  const key = new THREE.DirectionalLight(0xb7dceb, 0.9);
  key.position.set(4000, 6000, 2000);
  const fill = new THREE.HemisphereLight(0x9ec9d8, 0x1a1410, 0.35);
  scene.add(ambient, key, fill);

  return { scene, ambient, key, fill };
}

/** uDayNight: 0 = day, 1 = night. */
export function applyDayNight(
  bundle: CitySceneBundle,
  dayNight: number,
): void {
  const t = Math.min(1, Math.max(0, dayNight));
  const bg = new THREE.Color(DAY_BG).lerp(new THREE.Color(NIGHT_BG), t);
  bundle.scene.background = bg;
  bundle.scene.fog = new THREE.FogExp2(bg.getHex(), 0.00006 + t * 0.00004);
  bundle.ambient.intensity = 0.75 - t * 0.28;
  bundle.key.intensity = 1.05 - t * 0.35;
  bundle.fill.intensity = 0.45 - t * 0.18;
  const sunY = 1800 + (1 - t) * 5200;
  bundle.key.position.set(4000, sunY, 2000);
}
