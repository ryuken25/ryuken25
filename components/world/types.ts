import type { Group, Vector3 } from "three";

// One world in the journey. The engine owns camera, sky and picking;
// a world only builds its meshes and runs its own little loops.
export interface WorldPart {
  root: Group;
  spin: Group; // what a horizontal drag turns
  autoSpin?: boolean;
  update(t: number, dt: number, night: number, near: boolean): void;
  hide?(): void; // called while the world is not drawn
  dispose?(): void;
  setActive?(key: string | null, at?: number): void; // at: 0..1 inside the clip
}

export interface Pose {
  pos: Vector3;
  look: Vector3;
}
