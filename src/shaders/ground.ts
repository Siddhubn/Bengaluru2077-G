import * as THREE from 'three';
import { SHARED_UNIFORM_GLSL, type CityShaderUniforms } from './uniforms';

const vertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${SHARED_UNIFORM_GLSL}
varying vec2 vUv;
varying vec3 vWorld;

void main() {
  vec2 uv = (vUv - 0.5) * 2.0;
  float r = length(uv);
  float grid = max(
    step(0.96, fract(vWorld.x * 0.01)),
    step(0.96, fract(vWorld.z * 0.01))
  );
  float ring = exp(-abs(fract(r * 8.0 - uTime * 0.08) - 0.5) * 18.0);
  float fade = smoothstep(1.2, 0.1, r);
  float night = smoothstep(0.35, 0.85, uDayNight);

  vec3 base;
  if (uMode == 9) {
    base = mix(vec3(0.18, 0.28, 0.14), vec3(0.32, 0.3, 0.22), grid * 0.3);
  } else if (uMode == 8) {
    base = vec3(0.01, 0.03, 0.08) + vec3(0.3, 0.55, 0.9) * grid * 0.45;
  } else if (uMode == 7) {
    base = mix(vec3(0.05, 0.12, 0.06), vec3(0.1, 0.22, 0.1), 1.0 - r);
  } else {
    base = vec3(0.01, 0.03, 0.05) + uPalette * grid * 0.2 * night;
    base += uPalette * ring * 0.25 * night;
  }

  float pulse = 0.0;
  if (uPulseRadius >= 0.0) {
    float d = distance(vWorld.xz, uPulseOrigin.xz);
    pulse = exp(-abs(d - uPulseRadius) * 0.003);
  }
  base += uPalette * pulse * 0.45;

  gl_FragColor = vec4(base, 0.65 * fade);
}
`;

export function createGroundMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
  });
}
