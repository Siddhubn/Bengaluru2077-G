import type { CityShaderUniforms } from './uniforms';
import { createBuildingMaterial } from './building';
import { createGroundMaterial } from './ground';
import { createRoadMaterial } from './roads';
import { createWaterMaterial } from './water';
import { createMetroMaterial } from './metro';
import * as THREE from 'three';

export interface CityMaterials {
  uniforms: CityShaderUniforms;
  buildings: THREE.ShaderMaterial;
  ground: THREE.ShaderMaterial;
  roads: THREE.ShaderMaterial;
  water: THREE.ShaderMaterial;
  metro: THREE.ShaderMaterial;
  parks: THREE.MeshBasicMaterial;
}

export function createCityMaterials(uniforms: CityShaderUniforms): CityMaterials {
  return {
    uniforms,
    buildings: createBuildingMaterial(uniforms),
    ground: createGroundMaterial(uniforms),
    roads: createRoadMaterial(uniforms),
    water: createWaterMaterial(uniforms),
    metro: createMetroMaterial(uniforms),
    parks: new THREE.MeshBasicMaterial({
      color: 0x1fa86a,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

export function setModeUniforms(
  uniforms: CityShaderUniforms,
  modeIndex: number,
  palette: [number, number, number],
  intensity = 1,
): void {
  uniforms.uMode.value = modeIndex;
  uniforms.uPalette.value.set(palette[0], palette[1], palette[2]);
  uniforms.uIntensity.value = intensity;
}
