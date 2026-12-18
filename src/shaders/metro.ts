import * as THREE from 'three';
import { SHARED_UNIFORM_GLSL, type CityShaderUniforms } from './uniforms';

const vertex = /* glsl */ `
attribute float aStatus;
attribute float aDist;
varying float vStatus;
varying float vDist;
varying vec3 vWorld;

void main() {
  vStatus = aStatus;
  vDist = aDist;
  vec3 p = vec3(position.x, 10.0 + aStatus, position.z);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${SHARED_UNIFORM_GLSL}
varying float vStatus;
varying float vDist;
varying vec3 vWorld;

void main() {
  // 0 operational, 1 under_construction, 2 proposed
  vec3 opCol = vec3(0.7, 0.25, 0.95);
  vec3 ucCol = vec3(0.95, 0.65, 0.15);
  vec3 prCol = vec3(0.35, 0.75, 1.0);
  vec3 col = vStatus < 0.5 ? opCol : (vStatus < 1.5 ? ucCol : prCol);

  float pulse = 0.55 + 0.45 * sin(vDist * 0.03 - uTime * 4.0);
  if (vStatus > 0.5) {
    // dashed feel for non-operational
    float dash = step(0.45, fract(vDist * 0.02 - uTime * 0.5));
    col *= 0.35 + dash * 0.8;
  } else {
    col *= pulse;
  }

  float boost = uMode == 4 ? 1.4 : (uMode == 1 || uMode == 10 ? 1.1 : 0.75);
  gl_FragColor = vec4(col * boost * uIntensity, uMode == 4 ? 0.95 : 0.8);
}
`;

export function createMetroMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
  });
}
