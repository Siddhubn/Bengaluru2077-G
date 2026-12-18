import * as THREE from 'three';

/** Shared GLSL uniform bag — mode switches mutate values only (no recompile). */
export interface CityShaderUniforms {
  uTime: { value: number };
  uCameraPos: { value: THREE.Vector3 };
  uMode: { value: number };
  uPalette: { value: THREE.Vector3 };
  uIntensity: { value: number };
  uDayNight: { value: number };
  uPulseOrigin: { value: THREE.Vector3 };
  uPulseRadius: { value: number };
  uXRayPlane: { value: THREE.Vector4 };
  uSelectedId: { value: number };
  uHoverId: { value: number };
  [key: string]: { value: unknown };
}

export function createSharedUniforms(): CityShaderUniforms {
  return {
    uTime: { value: 0 },
    uCameraPos: { value: new THREE.Vector3() },
    uMode: { value: 1 },
    uPalette: { value: new THREE.Vector3(0.05, 0.85, 0.95) },
    uIntensity: { value: 1 },
    uDayNight: { value: 0.72 },
    uPulseOrigin: { value: new THREE.Vector3(0, 0, 0) },
    uPulseRadius: { value: -1 },
    uXRayPlane: { value: new THREE.Vector4(0, 1, 0, 1e6) },
    uSelectedId: { value: -1 },
    uHoverId: { value: -1 },
  };
}

export const SHARED_UNIFORM_GLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uCameraPos;
uniform int uMode;
uniform vec3 uPalette;
uniform float uIntensity;
uniform float uDayNight;
uniform vec3 uPulseOrigin;
uniform float uPulseRadius;
uniform vec4 uXRayPlane;
uniform float uSelectedId;
uniform float uHoverId;
`;
