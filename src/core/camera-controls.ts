import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { project, unproject } from '@/data/projection';
import { CITY_CENTER } from '@/data/types';

export interface FocusTarget {
  lat: number;
  lon: number;
  altitude?: number;
  durationMs?: number;
}

const PAN_LIMIT_M = 32000;

export class CityCamera {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private keys = new Set<string>();
  private streetLevel = false;
  private tween: {
    t0: number;
    dur: number;
    fromCam: THREE.Vector3;
    toCam: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(48, 1, 2, 160000);
    this.camera.position.set(3200, 2100, 3400);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 40;
    this.controls.maxDistance = 58000;
    this.controls.target.set(0, 0, 0);

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  setStreetLevel(on: boolean): void {
    this.streetLevel = on;
    this.controls.maxPolarAngle = on ? Math.PI * 0.52 : Math.PI * 0.49;
    this.controls.minDistance = on ? 8 : 40;
    if (on) {
      this.camera.position.y = Math.min(this.camera.position.y, 28);
      this.controls.target.y = 8;
    }
  }

  isStreetLevel(): boolean {
    return this.streetLevel;
  }

  focusOn(target: FocusTarget): void {
    const [tx, tz] = project(target.lat, target.lon);
    const alt = target.altitude ?? 1100;
    const offset = new THREE.Vector3(alt * 0.55, alt, alt * 0.75);
    this.tween = {
      t0: performance.now(),
      dur: target.durationMs ?? 2000,
      fromCam: this.camera.position.clone(),
      toCam: new THREE.Vector3(tx + offset.x, offset.y, tz + offset.z),
      fromTarget: this.controls.target.clone(),
      toTarget: new THREE.Vector3(tx, 0, tz),
    };
  }

  reset(): void {
    this.focusOn({ lat: CITY_CENTER[0], lon: CITY_CENTER[1], altitude: 1200 });
  }

  getViewLatLon(): { lat: number; lon: number; alt: number; hdg: number; pitch: number } {
    const [lat, lon] = unproject(this.controls.target.x, this.controls.target.z);
    const dx = this.controls.target.x - this.camera.position.x;
    const dz = this.controls.target.z - this.camera.position.z;
    let hdg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    if (hdg < 0) hdg += 360;
    const dist = Math.max(1, this.camera.position.distanceTo(this.controls.target));
    const pitch = (Math.asin(Math.min(1, Math.max(-1, (this.camera.position.y - this.controls.target.y) / dist))) * 180) / Math.PI;
    return { lat, lon, alt: this.camera.position.y, hdg, pitch };
  }

  applyHeadingPitch(hdg: number, pitch: number, alt: number, lat: number, lon: number): void {
    const [tx, tz] = project(lat, lon);
    this.controls.target.set(tx, 0, tz);
    const radH = (hdg * Math.PI) / 180;
    const radP = (pitch * Math.PI) / 180;
    const r = alt / Math.sin(Math.max(0.1, radP));
    this.camera.position.set(
      tx + Math.sin(radH) * r * Math.cos(radP),
      alt,
      tz + Math.cos(radH) * r * Math.cos(radP),
    );
    this.controls.update();
  }

  update(dt: number): void {
    if (this.tween) {
      const u = Math.min(1, (performance.now() - this.tween.t0) / this.tween.dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
      this.camera.position.lerpVectors(this.tween.fromCam, this.tween.toCam, e);
      this.controls.target.lerpVectors(this.tween.fromTarget, this.tween.toTarget, e);
      if (u >= 1) this.tween = null;
    } else {
      this.applyKeyboard(dt);
    }
    this.controls.target.x = Math.max(-PAN_LIMIT_M, Math.min(PAN_LIMIT_M, this.controls.target.x));
    this.controls.target.z = Math.max(-PAN_LIMIT_M, Math.min(PAN_LIMIT_M, this.controls.target.z));
    this.controls.update();
  }

  private applyKeyboard(dt: number): void {
    const baseSpeed = Math.max(380, Math.min(4800, this.camera.position.y * 0.65));
    const speed = (this.keys.has('ShiftLeft') ? baseSpeed * 2.4 : baseSpeed) * dt;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = (v: THREE.Vector3) => {
      this.camera.position.add(v);
      this.controls.target.add(v);
    };

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move(forward.clone().multiplyScalar(speed));
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move(forward.clone().multiplyScalar(-speed));
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move(right.clone().multiplyScalar(-speed));
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move(right.clone().multiplyScalar(speed));
    if (this.keys.has('KeyQ')) this.camera.position.y += speed * 0.7;
    if (this.keys.has('KeyE')) this.camera.position.y = Math.max(12, this.camera.position.y - speed * 0.7);
    if (this.keys.has('KeyR')) this.controls.target.y += speed * 0.3;
    if (this.keys.has('KeyF')) this.controls.target.y -= speed * 0.3;
  }
}
