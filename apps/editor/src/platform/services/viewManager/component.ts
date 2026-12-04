import * as THREE from 'three';

import type { View } from './view';

const componentOwners = new WeakMap<Component, View>();

export function setComponentOwner(component: Component, view: View): void {
  const owner = componentOwners.get(component);
  if (owner && owner !== view) {
    throw new Error('Component is already owned by another view.');
  }
  componentOwners.set(component, view);
}

export function clearComponentOwner(component: Component): void {
  componentOwners.delete(component);
}

export function getComponentView(component: Component): View {
  const view = componentOwners.get(component);
  if (!view) {
    throw new Error('Component is not owned by a view.');
  }
  return view;
}

export function getComponentCamera(component: Component): THREE.Camera {
  return getComponentView(component).getCamera();
}

export abstract class Component implements Disposable {
  readonly group: THREE.Group;
  protected needsRebuild: boolean = true;

  constructor(group: THREE.Group = new THREE.Group()) {
    this.group = group;
  }

  [Symbol.dispose](): void {
    this.dispose();
  }

  dispose(): void {
    this.group.clear();
  }

  protected abstract build(): void;

  update(): void {
    if (this.needsRebuild) {
      this.build();
      this.needsRebuild = false;
    }
  }

  protected abstract createShader(
    fill?: THREE.ColorRepresentation,
    border?: THREE.ColorRepresentation,
  ): THREE.ShaderMaterial;
}
