import * as THREE from 'three';

export abstract class Component implements Disposable {
  readonly group: THREE.Group;

  constructor(group: THREE.Group = new THREE.Group()) {
    this.group = group;
  }

  [Symbol.dispose](): void {
    this.dispose();
  }

  dispose(): void {
    this.group.clear();
  }
}
