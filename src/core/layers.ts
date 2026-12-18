import type * as THREE from 'three';

export type LayerId =
  | 'buildings'
  | 'roads'
  | 'metro'
  | 'water'
  | 'parks'
  | 'landmarks'
  | 'traffic'
  | 'density'
  | 'ground';

export type XRayLayer =
  | 'off'
  | 'buildings'
  | 'transport'
  | 'water'
  | 'vegetation'
  | 'metro';

const XRAY_KEEP: Record<Exclude<XRayLayer, 'off'>, LayerId[]> = {
  buildings: ['buildings', 'ground', 'landmarks'],
  transport: ['roads', 'metro', 'ground', 'traffic'],
  water: ['water', 'ground'],
  vegetation: ['parks', 'ground'],
  metro: ['metro', 'ground', 'landmarks'],
};

export class LayerController {
  private visibility = new Map<LayerId, boolean>();
  private xray: XRayLayer = 'off';

  constructor(private readonly layers: Partial<Record<LayerId, THREE.Object3D>>) {
    for (const id of Object.keys(layers) as LayerId[]) {
      this.visibility.set(id, layers[id]?.visible ?? true);
    }
  }

  register(id: LayerId, object: THREE.Object3D): void {
    this.layers[id] = object;
    this.visibility.set(id, object.visible);
  }

  setVisible(id: LayerId, visible: boolean): void {
    this.visibility.set(id, visible);
    this.apply();
  }

  isVisible(id: LayerId): boolean {
    return this.visibility.get(id) ?? true;
  }

  snapshot(): Record<LayerId, boolean> {
    const ids: LayerId[] = [
      'buildings',
      'roads',
      'metro',
      'water',
      'parks',
      'landmarks',
      'traffic',
      'density',
      'ground',
    ];
    const out = {} as Record<LayerId, boolean>;
    for (const id of ids) out[id] = this.isVisible(id);
    return out;
  }

  setXRay(layer: XRayLayer): void {
    this.xray = layer;
    this.apply();
  }

  getXRay(): XRayLayer {
    return this.xray;
  }

  private apply(): void {
    for (const [id, object] of Object.entries(this.layers) as Array<
      [LayerId, THREE.Object3D | undefined]
    >) {
      if (!object) continue;
      const wanted = this.visibility.get(id) ?? true;
      if (this.xray === 'off') {
        object.visible = wanted;
        continue;
      }
      const keep = XRAY_KEEP[this.xray];
      object.visible = wanted && keep.includes(id);
    }
  }
}
