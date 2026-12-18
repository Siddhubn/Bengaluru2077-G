import * as THREE from 'three';
import { SHARED_UNIFORM_GLSL, type CityShaderUniforms } from './uniforms';

const vertex = /* glsl */ `
${SHARED_UNIFORM_GLSL}
attribute float aId;
attribute float aDensity;
attribute float aCategory;
varying vec3 vPos;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vId;
varying float vDensity;
varying float vCategory;
varying float vHeight;

void main() {
  vPos = position;
  vId = aId;
  vDensity = aDensity;
  vCategory = aCategory;
  vHeight = position.y;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${SHARED_UNIFORM_GLSL}
varying vec3 vPos;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vId;
varying float vDensity;
varying float vCategory;
varying float vHeight;

float pulseField() {
  if (uPulseRadius < 0.0) return 0.0;
  float d = distance(vWorld.xz, uPulseOrigin.xz);
  return exp(-abs(d - uPulseRadius) * 0.004) * 0.9;
}

float xrayClip() {
  float side = dot(vec4(vWorld, 1.0), uXRayPlane);
  return side;
}

vec3 modeColour() {
  float roof = abs(vNormal.y);
  float edge = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 1.0, 0.0))), 2.0);
  float stripe = pow(1.0 - abs(sin(vHeight * 0.35)), 14.0);
  float gridY = step(0.92, fract(vHeight * 0.12));
  float night = smoothstep(0.35, 0.85, uDayNight);
  float scan = exp(-abs(mod(vWorld.x + vWorld.z - uTime * 380.0 + 7000.0, 2200.0) - 1100.0) * 0.018);
  float hNorm = clamp(vHeight / 80.0, 0.0, 1.0);
  vec3 base;

  if (uMode == 0) {
    // Reality
    base = mix(vec3(0.28, 0.27, 0.25), vec3(0.55, 0.52, 0.48), roof);
    base = mix(base, vec3(0.62, 0.58, 0.5), hNorm * 0.25);
    base *= mix(0.55, 1.0, 1.0 - night * 0.45);
  } else if (uMode == 1) {
    // Cyberpunk
    base = mix(vec3(0.02, 0.06, 0.1), uPalette, roof * 0.45 + stripe * 0.35);
    base += vec3(0.05, 0.35, 0.45) * (gridY * 0.5);
    base += scan * uPalette * 0.35;
    base *= 0.55 + night * 0.7;
  } else if (uMode == 2) {
    // Holographic
    base = uPalette * (0.15 + stripe * 0.7 + edge * 0.4 + scan * 0.5);
    float bands = step(0.55, fract(vHeight * 0.08 - uTime * 0.35));
    base *= 0.5 + bands * 0.75;
  } else if (uMode == 3) {
    // Urban intelligence — category + height
    vec3 cat = mix(vec3(0.1, 0.35, 0.7), vec3(0.95, 0.45, 0.1), clamp(vCategory / 6.0, 0.0, 1.0));
    base = mix(cat * 0.35, cat, hNorm);
    base += edge * 0.2;
  } else if (uMode == 4) {
    // Metro — dim buildings
    base = vec3(0.04, 0.05, 0.07) + stripe * 0.05;
  } else if (uMode == 5) {
    // Traffic — muted structures
    base = vec3(0.08, 0.08, 0.1) + hNorm * vec3(0.12, 0.1, 0.08);
  } else if (uMode == 6) {
    // Density heatmap
    base = mix(vec3(0.02, 0.12, 0.45), vec3(1.0, 0.18, 0.04), vDensity);
    base = mix(base, vec3(1.0, 0.85, 0.2), pow(vDensity, 2.0) * 0.45);
  } else if (uMode == 7) {
    // Green — subdued built form
    base = mix(vec3(0.12, 0.16, 0.12), vec3(0.22, 0.28, 0.2), roof);
  } else if (uMode == 8) {
    // Blueprint
    float line = max(gridY, step(0.94, fract((vPos.x + vPos.z) * 0.04)));
    base = vec3(0.02, 0.05, 0.12) + vec3(0.45, 0.7, 1.0) * (edge * 0.7 + line * 0.55 + stripe * 0.2);
  } else if (uMode == 9) {
    // Satellite-inspired
    base = mix(vec3(0.35, 0.34, 0.3), vec3(0.55, 0.5, 0.42), roof);
    base *= mix(0.85, 0.55, night);
  } else {
    // Cinematic
    base = mix(vec3(0.03, 0.07, 0.12), uPalette * 0.8, stripe * 0.4 + roof * 0.3);
    base += scan * 0.25 * uPalette;
    base *= 0.6 + night * 0.55;
  }

  base += pulseField() * uPalette;
  return base * uIntensity;
}

void main() {
  if (xrayClip() < 0.0 && uXRayPlane.w < 1e5) discard;

  vec3 colour = modeColour();
  float highlight = 0.0;
  if (abs(vId - uHoverId) < 0.5) highlight = 0.35;
  if (abs(vId - uSelectedId) < 0.5) highlight = 0.55;
  colour = mix(colour, vec3(1.0, 0.92, 0.55), highlight);

  float alpha = uMode == 2 ? 0.72 : (uMode == 8 ? 0.9 : 1.0);
  gl_FragColor = vec4(colour, alpha);
}
`;

export function createBuildingMaterial(uniforms: CityShaderUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    side: THREE.DoubleSide,
  });
}
