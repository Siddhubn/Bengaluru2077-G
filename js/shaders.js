import * as THREE from 'three';

export const MODE = {
  GRID: 0,
  HOLOGRAM: 1,
  SIGNAL: 2,
  HEAT: 3,
};

const buildingVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vDensity;
  attribute float localDensity;

  void main() {
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vDensity = localDensity;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const buildingFragment = /* glsl */ `
  uniform float time;
  uniform int mode;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vDensity;

  void main() {
    float roof = abs(vNormal.y);
    float edge = pow(1.0 - abs(dot(vNormal, vec3(0.0, 1.0, 0.0))), 2.0);
    float stripe = pow(1.0 - abs(sin(vPos.y * 0.34)), 16.0);
    float gridY = step(0.92, fract(vPos.y * 0.12));
    float gridX = step(0.94, fract((vPos.x + vPos.z) * 0.05));
    float scan = exp(-abs(mod(vPos.x + vPos.z - time * 380.0 + 7000.0, 2200.0) - 1100.0) * 0.018);
    float pulse = 0.5 + 0.5 * sin(time * 1.6 + vDensity * 6.0);

    vec3 base = mix(vec3(0.02, 0.08, 0.14), vec3(0.05, 0.55, 0.72), roof * 0.55 + stripe * 0.2);
    base += vec3(0.04, 0.18, 0.24) * (gridY * 0.35 + gridX * 0.2);

    if (mode == 1) {
      // Hologram
      base = vec3(0.02, 0.42, 0.68) * (0.2 + stripe * 0.85 + edge * 0.35);
      base += vec3(0.15, 0.7, 1.0) * scan * 0.55;
      float bands = step(0.55, fract(vPos.y * 0.08 - time * 0.35));
      base *= 0.55 + bands * 0.7;
    } else if (mode == 2) {
      // Signal scan — dim city, bright sweep
      base *= 0.22;
      base += vec3(0.2, 0.95, 1.0) * scan;
      base += vec3(0.05, 0.2, 0.28) * stripe;
    } else if (mode == 3) {
      // Heat map by local density
      base = mix(vec3(0.02, 0.12, 0.45), vec3(1.0, 0.18, 0.04), vDensity);
      base = mix(base, vec3(1.0, 0.85, 0.2), pow(vDensity, 2.0) * 0.45);
      base += scan * vec3(0.15, 0.08, 0.02) * pulse;
    } else {
      // Grid / tactical default
      base += scan * vec3(0.08, 0.45, 0.55);
      base += edge * vec3(0.05, 0.2, 0.28);
    }

    float alpha = mode == 1 ? 0.78 : 1.0;
    gl_FragColor = vec4(base, alpha);
  }
`;

export function createBuildingMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      mode: { value: MODE.GRID },
    },
    vertexShader: buildingVertex,
    fragmentShader: buildingFragment,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

const groundVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const groundFragment = /* glsl */ `
  uniform float time;
  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float r = length(uv);
    float ring = exp(-abs(fract(r * 8.0 - time * 0.08) - 0.5) * 18.0);
    float fade = smoothstep(1.15, 0.15, r);
    vec3 c = vec3(0.01, 0.04, 0.07) + vec3(0.04, 0.2, 0.28) * ring * 0.35;
    gl_FragColor = vec4(c, 0.55 * fade);
  }
`;

export function createGroundMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
    transparent: true,
    depthWrite: false,
  });
}
