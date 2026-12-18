import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { QualityPreset } from '@/data/types';

export interface RendererBundle {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  supportsWebGL2: boolean;
}

export function createRenderer(canvas: HTMLCanvasElement): RendererBundle | null {
  const gl =
    canvas.getContext('webgl2', {
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      failIfMajorPerformanceCaveat: false,
    }) || null;

  if (!gl) return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.3);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    console.warn('[blr2077] WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    console.info('[blr2077] WebGL context restored');
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  return { renderer, composer, bloom, supportsWebGL2: true };
}

export function attachPasses(
  bundle: RendererBundle,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  bundle.composer.passes = [];
  bundle.composer.addPass(new RenderPass(scene, camera));
  bundle.composer.addPass(bundle.bloom);
}

export function applyQualityToRenderer(
  bundle: RendererBundle,
  quality: QualityPreset,
  bloomStrength: number,
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
  bundle.renderer.setPixelRatio(dpr);
  bundle.bloom.strength = quality.bloom ? bloomStrength : 0;
}

export function resizeRenderer(bundle: RendererBundle, w: number, h: number): void {
  bundle.renderer.setSize(w, h, false);
  bundle.composer.setSize(w, h);
  bundle.bloom.setSize(w, h);
}
