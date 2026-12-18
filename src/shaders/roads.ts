import * as THREE from 'three';
import { SHARED_UNIFORM_GLSL, type CityShaderUniforms } from './uniforms';

const vertex = /* glsl */ `
${SHARED_UNIFORM_GLSL}
attribute float aClass;
varying float vClass;
varying vec3 vWorld;
varying float vTravel;

void main() {
  vClass = aClass;
  vTravel = position.y; // repurposed: encode distance along road in y before flatten
  vec3 p = vec3(position.x, 1.6 + aClass * 0.15, position.z);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${SHARED_UNIFORM_GLSL}
varying float vClass;
varying vec3 vWorld;
varying float vTravel;

void main() {
  float night = smoothstep(0.35, 0.85, uDayNight);
  float flow = 0.5 + 0.5 * sin(vTravel * 0.02 - uTime * 3.0 + vClass);
  vec3 hierarchy = mix(vec3(0.15, 0.35, 0.45), uPalette, clamp(vClass / 5.0, 0.0, 1.0));

  vec3 col;
  if (uMode == 0 || uMode == 9) {
    col = mix(vec3(0.25, 0.25, 0.27), vec3(0.4, 0.38, 0.35), vClass / 6.0);
  } else if (uMode == 5) {
    col = mix(hierarchy, vec3(1.0, 0.7, 0.15), flow * 0.65);
  } else if (uMode == 8) {
    col = vec3(0.4, 0.65, 1.0) * (0.35 + flow * 0.3);
  } else {
    col = hierarchy * (0.35 + night * 0.65) * (0.55 + flow * 0.45);
  }

  if (uPulseRadius >= 0.0) {
    float d = distance(vWorld.xz, uPulseOrigin.xz);
    col += uPalette * exp(-abs(d - uPulseRadius) * 0.004);
  }

  float alpha = uMode == 4 ? 0.15 : 0.78;
  gl_FragColor = vec4(col * uIntensity, alpha);
}
`;

export function createRoadMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
  });
}
