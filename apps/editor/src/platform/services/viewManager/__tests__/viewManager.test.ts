import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { Component, getComponentCamera } from '../component';
import { PianoKeys } from '../grid/components';
import { GridView } from '../grid/view';
import { ViewType } from '../view';
import { makeViewManagerService } from './utils';

class AlternateComponent extends Component {
  protected build(): void {}
}

describe('ViewManagerService', () => {
  it('publishes add, split, remove, and reset changes', () => {
    const service = makeViewManagerService();
    const listener = vi.fn();
    service.subscribe(listener);

    service.addView(ViewType.Grid);
    expect(service.getSnapshot().views).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(1);

    service.splitView(0);
    expect(service.getSnapshot().views).toHaveLength(3);
    expect(listener).toHaveBeenCalledTimes(2);

    service.removeView(0);
    expect(service.getSnapshot().views).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(3);

    service.reset();
    expect(service.getSnapshot().views).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('does not exceed four viewports', () => {
    const service = makeViewManagerService();

    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);

    expect(service.getSnapshot().views).toHaveLength(4);
    expect(service.addView(ViewType.Grid)).toBeUndefined();
    expect(service.splitView(0)).toBeUndefined();
  });

  it('keeps independent vertical pan state for cloned grid views', () => {
    const service = makeViewManagerService();
    const original = service.getViews()[0] as GridView;
    original.setOffsetY(120);

    const cloned = service.splitView(0) as GridView;
    expect(cloned.getOffset().y).toBe(120);
    expect(cloned.getInput()).not.toBe(original.getInput());
    expect(cloned.getId()).not.toBe(original.getId());

    cloned.setOffsetY(-80);
    expect(original.getOffset().y).toBe(120);
    expect(cloned.getOffset().y).toBe(-80);
  });

  it('dispatches wheel events from a grid canvas to GridView', () => {
    const view = new GridView();
    const addEventListener = vi.fn();
    view.attachTarget({
      addEventListener,
      removeEventListener: vi.fn(),
    } as unknown as HTMLDivElement);

    const wheelBinding = addEventListener.mock.calls.find(
      ([eventName]) => eventName === 'wheel',
    );
    expect(wheelBinding).toBeDefined();

    const event = new Event('wheel', { cancelable: true });
    Object.defineProperty(event, 'deltaY', { value: 25 });
    (wheelBinding?.[1] as EventListener)(event);

    expect(event.defaultPrevented).toBe(true);
    expect(view.getOffset().y).toBe(25);
  });

  it('keeps piano keys at the left edge of the camera after zoom and scroll', () => {
    const view = new GridView();
    view.onResize(800, 600);
    view.setOffsetY(120);
    (view as unknown as { zoom: number }).zoom = 2;
    view.onUpdate();

    const keys = (
      view as unknown as { components: Map<string, Component> }
    ).components.get('pianoKeys')!;

    expect(view.camera.position.y).toBe(120);
    expect(keys.group.position.x).toBe(
      view.camera.position.x + view.camera.left / 2,
    );
    expect(keys.group.position.y).toBe(0);
  });

  it('does not add duplicate key groups on repeated grid resize', () => {
    const view = new GridView();
    view.onResize(640, 480);
    view.onResize(640, 480);

    const scene = (view as unknown as { scene: THREE.Scene }).scene;
    const keyGroups = scene.children.filter((child) => child.type === 'Group');

    expect(keyGroups).toHaveLength(1);
  });

  it('registers components with their owning view and camera', () => {
    const view = new GridView();
    const components = (
      view as unknown as { components: Map<string, Component> }
    ).components;
    const pianoKeys = components.get('pianoKeys');

    expect(pianoKeys).toBeInstanceOf(PianoKeys);
    expect(pianoKeys?.group.parent).toBe(
      (view as unknown as { scene: THREE.Scene }).scene,
    );
    expect(getComponentCamera(pianoKeys!)).toBe(view.camera);
  });

  it('returns an existing component for duplicate names', () => {
    const view = new GridView();
    const registry = view as unknown as {
      components: Map<string, Component>;
      createComponent(
        name: string,
        ComponentConstructor: new (rowHeight: number) => PianoKeys,
        rowHeight: number,
      ): PianoKeys;
    };
    const existing = registry.components.get('pianoKeys');
    const duplicate = registry.createComponent('pianoKeys', PianoKeys, 20);

    expect(duplicate).toBe(existing);
    expect(registry.components.size).toBe(1);
  });

  it('rejects a duplicate name for a different component type', () => {
    const view = new GridView();
    const registry = view as unknown as {
      createComponent<T extends Component>(
        name: string,
        ComponentConstructor: new () => T,
      ): T;
    };

    expect(() =>
      registry.createComponent('pianoKeys', AlternateComponent),
    ).toThrow(
      'Component "pianoKeys" is already registered with a different type.',
    );
  });

  it('removes and disposes registered components', () => {
    const view = new GridView();
    const registry = view as unknown as {
      components: Map<string, Component>;
      removeComponent(name: string): boolean;
    };
    const pianoKeys = registry.components.get('pianoKeys')!;
    const dispose = vi.spyOn(pianoKeys, 'dispose');

    expect(registry.removeComponent('pianoKeys')).toBe(true);
    expect(registry.removeComponent('pianoKeys')).toBe(false);
    expect(registry.components.has('pianoKeys')).toBe(false);
    expect(pianoKeys.group.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(() => getComponentCamera(pianoKeys)).toThrow(
      'Component is not owned by a view.',
    );
  });

  it('disposes registered components with the view', () => {
    const view = new GridView();
    const components = (
      view as unknown as { components: Map<string, Component> }
    ).components;
    const pianoKeys = components.get('pianoKeys')!;
    const dispose = vi.spyOn(pianoKeys, 'dispose');

    view[Symbol.dispose]();

    expect(dispose).toHaveBeenCalledOnce();
    expect(components.size).toBe(0);
  });

  it('duplicates grid scene background and key groups for cloned viewports', () => {
    const service = makeViewManagerService();
    const original = service.getViews()[0] as GridView;
    const cloned = service.splitView(0) as GridView;

    const originalScene = (original as unknown as { scene: THREE.Scene }).scene;
    const clonedScene = (cloned as unknown as { scene: THREE.Scene }).scene;

    expect(originalScene.background).toBeInstanceOf(THREE.Color);
    expect(clonedScene.background).toBeInstanceOf(THREE.Color);
    expect(originalScene.background).not.toBe(clonedScene.background);
    expect((originalScene.background as THREE.Color).getHexString()).toBe(
      '1c1c1c',
    );
    expect((clonedScene.background as THREE.Color).getHexString()).toBe(
      '1c1c1c',
    );

    const originalKeyGroups = originalScene.children.filter(
      (child) => child.type === 'Group',
    );
    const clonedKeyGroups = clonedScene.children.filter(
      (child) => child.type === 'Group',
    );
    expect(originalKeyGroups).toHaveLength(1);
    expect(clonedKeyGroups).toHaveLength(1);
    expect(clonedKeyGroups[0]).not.toBe(originalKeyGroups[0]);
  });
});
