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
  float ripple =
    sin(vWorld.x * 0.08 + uTime * 1.4) *
    cos(vWorld.z * 0.07 - uTime * 1.1) * 0.5 + 0.5;
  float fres = pow(1.0 - abs(normalize(uCameraPos - vWorld).y), 2.0);

  vec3 deep = vec3(0.02, 0.12, 0.28);
  vec3 lite = vec3(0.1, 0.45, 0.65);
  if (uMode == 7) {
    deep = vec3(0.02, 0.25, 0.28);
    lite = vec3(0.15, 0.7, 0.55);
  } else if (uMode == 9) {
    deep = vec3(0.08, 0.22, 0.35);
    lite = vec3(0.25, 0.45, 0.55);
  } else if (uMode == 8) {
    deep = vec3(0.02, 0.08, 0.2);
    lite = vec3(0.3, 0.55, 0.95);
  }

  vec3 col = mix(deep, lite, ripple * 0.55 + fres * 0.35);
  col += uPalette * fres * 0.15 * uDayNight;
  gl_FragColor = vec4(col * uIntensity, 0.72);
}
`;

export function createWaterMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}
