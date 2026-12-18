import type { BuildingFeature } from '@/data/types';
import type { ExtrudeRequest, ExtrudeResponse, WorkerBuilding } from './geometry.worker';

export interface GeometryWorkerClient {
  extrudeBuildings(
    buildings: BuildingFeature[],
    center?: [number, number],
  ): Promise<ExtrudeResponse>;
  dispose(): void;
}

function toWorkerBuilding(b: BuildingFeature, index: number): WorkerBuilding {
  return {
    id: typeof b.id === 'number' ? b.id : index + 1,
    g: b.g,
    height: b.height,
    buildingType: b.buildingType || b.building,
  };
}

export function createGeometryWorker(): GeometryWorkerClient | null {
  if (typeof Worker === 'undefined') return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./geometry.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }

  let seq = 1;
  const pending = new Map<
    number,
    { resolve: (v: ExtrudeResponse) => void; reject: (e: Error) => void }
  >();

  worker.onmessage = (ev: MessageEvent<ExtrudeResponse>) => {
    const job = pending.get(ev.data.id);
    if (!job) return;
    pending.delete(ev.data.id);
    job.resolve(ev.data);
  };
  worker.onerror = () => {
    for (const job of pending.values()) job.reject(new Error('Geometry worker failed'));
    pending.clear();
  };

  return {
    extrudeBuildings(buildings, center) {
      const id = seq++;
      const payload: ExtrudeRequest = {
        id,
        type: 'extrude-buildings',
        buildings: buildings.map(toWorkerBuilding),
        center,
      };
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage(payload);
      });
    },
    dispose() {
      worker.terminate();
      pending.clear();
    },
  };
}
