import * as THREE from 'three';
import { SHARED_UNIFORM_GLSL, type CityShaderUniforms } from './uniforms';

const vertex = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${SHARED_UNIFORM_GLSL}
varying vec3 vWorld;
varying vec2 vUv;

void main() {
  // GPU heatmap proxy: radial falloff + animated scan. Building meshes still
  // carry aDensity for the primary density mode colouring.
  float r = length(vWorld.xz) / 9000.0;
  float heat = clamp(1.0 - r, 0.0, 1.0);
  heat = pow(heat, 1.35);
  vec3 col = mix(vec3(0.02, 0.12, 0.45), vec3(1.0, 0.18, 0.04), heat);
  col = mix(col, vec3(1.0, 0.85, 0.2), pow(heat, 2.0) * 0.5);
  float scan = 0.5 + 0.5 * sin(uTime * 1.4 + r * 12.0);
  col += uPalette * scan * 0.08;
  float alpha = uMode == 6 ? 0.42 : 0.0;
  gl_FragColor = vec4(col * uIntensity, alpha);
}
`;

export function createDensityMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
