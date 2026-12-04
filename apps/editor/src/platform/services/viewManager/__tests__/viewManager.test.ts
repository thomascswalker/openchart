import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { Component, getComponentCamera } from '../component';
import { Grid, Keyboard } from '../grid/components';
import {
  MIDI_MIN_PITCH,
  MIDI_PITCH_MAX_EXCLUSIVE,
  getKeyboardBounds,
} from '../grid/components/Keyboard/utils';
import { GridPalette } from '../grid/components/palette';
import { KEYBOARD_WIDTH } from '../grid/constants';
import { GridView } from '../grid/view';
import { ViewType } from '../view';
import { makeViewManagerService } from './utils';

class AlternateComponent extends Component {
  static id = 'keyboard';

  protected build(): void {}

  protected createShader(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial();
  }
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
    expect(cloned.getOffset().y).toBe(120.5);
    expect(cloned.getInput()).not.toBe(original.getInput());
    expect(cloned.getId()).not.toBe(original.getId());

    cloned.setOffsetY(-80);
    expect(original.getOffset().y).toBe(120.5);
    expect(cloned.getOffset().y).toBe(120.5);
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
    expect(view.getOffset().y).toBe(120.5);
  });

  it('pans on both axes while the middle pointer is held', () => {
    const view = new GridView();
    view.onResize(800, 600);
    view.setOffsetY(350);
    const addEventListener = vi.fn();
    view.attachTarget({
      addEventListener,
      removeEventListener: vi.fn(),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
      hasPointerCapture: vi.fn().mockReturnValue(true),
    } as unknown as HTMLDivElement);

    const dispatchPointerEvent = (
      type: 'pointerdown' | 'pointermove' | 'pointerup',
      values: Record<string, number>,
    ) => {
      const binding = addEventListener.mock.calls.find(
        ([eventName]) => eventName === type,
      );
      const event = new Event(type, { cancelable: true });
      Object.entries(values).forEach(([name, value]) => {
        Object.defineProperty(event, name, { value });
      });
      (binding?.[1] as EventListener)(event);
      return event;
    };

    const down = dispatchPointerEvent('pointerdown', {
      pointerId: 3,
      button: 1,
      buttons: 4,
      clientX: 100,
      clientY: 100,
    });
    dispatchPointerEvent('pointermove', {
      pointerId: 3,
      button: -1,
      buttons: 4,
      clientX: 140,
      clientY: 70,
    });

    expect(down.defaultPrevented).toBe(true);
    expect(view.getOffset().x).toBe(-40);
    expect(view.getOffset().y).toBe(420);

    dispatchPointerEvent('pointerup', {
      pointerId: 3,
      button: 1,
      buttons: 0,
      clientX: 140,
      clientY: 70,
    });
    dispatchPointerEvent('pointermove', {
      pointerId: 3,
      button: -1,
      buttons: 4,
      clientX: 180,
      clientY: 100,
    });

    expect(view.getOffset().x).toBe(-40);
    expect(view.getOffset().y).toBe(420);
  });

  it('does not pan for a non-middle pointer button', () => {
    const view = new GridView();
    const addEventListener = vi.fn();
    view.attachTarget({
      addEventListener,
      removeEventListener: vi.fn(),
    } as unknown as HTMLDivElement);

    const pointerDown = addEventListener.mock.calls.find(
      ([eventName]) => eventName === 'pointerdown',
    );
    const pointerMove = addEventListener.mock.calls.find(
      ([eventName]) => eventName === 'pointermove',
    );
    const downEvent = new Event('pointerdown');
    Object.defineProperties(downEvent, {
      pointerId: { value: 5 },
      button: { value: 0 },
      buttons: { value: 1 },
      clientX: { value: 10 },
      clientY: { value: 10 },
    });
    const moveEvent = new Event('pointermove');
    Object.defineProperties(moveEvent, {
      pointerId: { value: 5 },
      button: { value: -1 },
      buttons: { value: 1 },
      clientX: { value: 30 },
      clientY: { value: 40 },
    });

    (pointerDown?.[1] as EventListener)(downEvent);
    (pointerMove?.[1] as EventListener)(moveEvent);

    expect(view.getOffset().x).toBe(0);
    expect(view.getOffset().y).toBe(0);
  });

  it('sizes and positions the grid after the keyboard from the camera', () => {
    const view = new GridView();
    view.onResize(800, 600);
    view.setOffset(new THREE.Vector2(100, 120));
    view.onUpdate();

    const grid = (
      view as unknown as { components: Map<string, Component> }
    ).components.get('grid');
    expect(grid).toBeInstanceOf(Grid);
    expect(grid?.group.position.x).toBe(-300 + KEYBOARD_WIDTH);
    expect(grid?.group.position.y).toBe(120);
    expect(grid?.group.scale.x).toBe(800 - KEYBOARD_WIDTH);
    expect(grid?.group.scale.y).toBe(600);

    const mesh = grid?.group.children[0] as THREE.Mesh;
    const material = mesh.material as THREE.ShaderMaterial;
    expect(material.uniforms.uViewport.value.toArray()).toEqual([800, 600]);
    expect(material.uniforms.uKeyboardWidth.value).toBe(KEYBOARD_WIDTH);
    expect(material.uniforms.uRowHeight.value).toBe(10);
    expect(material.uniforms.uPitchMin.value).toBe(MIDI_MIN_PITCH);
    expect(material.uniforms.uPitchMax.value).toBe(MIDI_PITCH_MAX_EXCLUSIVE);
    expect(material.uniforms.uRow.value).toBe(GridPalette.rowColor);
    expect(material.uniforms.uRowAlt.value).toBe(GridPalette.rowAltColor);
  });

  it('keeps the keyboard and grid boundary at 80 pixels while zooming', () => {
    const view = new GridView();
    view.onResize(800, 600);
    const event = new Event('wheel', { cancelable: true });
    Object.defineProperties(event, {
      ctrlKey: { value: true },
      deltaY: { value: -1000 },
    });
    view.onWheel(event as WheelEvent);
    view.onUpdate();

    const components = (
      view as unknown as { components: Map<string, Component> }
    ).components;
    const keyboard = components.get('keyboard');
    const grid = components.get('grid');
    const camera = view.getCamera() as THREE.OrthographicCamera;
    const zoom = camera.zoom;

    expect(KEYBOARD_WIDTH * keyboard!.group.scale.x * zoom).toBeCloseTo(
      KEYBOARD_WIDTH,
    );
    expect(
      (grid!.group.position.x - (camera.position.x + camera.left / zoom)) *
        zoom,
    ).toBeCloseTo(KEYBOARD_WIDTH);
    expect(grid!.group.scale.x * zoom).toBeCloseTo(
      camera.right - camera.left - KEYBOARD_WIDTH,
    );
  });

  it('clamps the camera to the keyboard vertical bounds', () => {
    const view = new GridView();
    view.onResize(800, 600);
    const bounds = getKeyboardBounds(10);

    view.setOffsetY(-1000);
    expect(view.getOffset().y).toBe(bounds.bottom + 300);

    view.setOffsetY(2000);
    expect(view.getOffset().y).toBeCloseTo(bounds.top - 300);
  });

  it('centers an oversized viewport on the keyboard', () => {
    const view = new GridView();
    view.onResize(800, 1400);
    const bounds = getKeyboardBounds(10);

    view.setOffsetY(100);
    expect(view.getOffset().y).toBeCloseTo((bounds.bottom + bounds.top) / 2);
  });

  it('keeps piano keys at the left edge of the camera after zoom and scroll', () => {
    const view = new GridView();
    view.onResize(800, 600);
    view.setOffsetY(120);
    const event = new Event('wheel', { cancelable: true });
    Object.defineProperties(event, {
      ctrlKey: { value: true },
      deltaY: { value: -1000 },
    });
    view.onWheel(event as WheelEvent);
    view.onUpdate();

    const keys = (
      view as unknown as { components: Map<string, Component> }
    ).components.get('keyboard')!;

    expect(view.camera.position.y).toBe(420);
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

    expect(keyGroups).toHaveLength(2);
  });

  it('registers components with their owning view and camera', () => {
    const view = new GridView();
    const components = (
      view as unknown as { components: Map<string, Component> }
    ).components;
    const pianoKeys = components.get('keyboard');

    expect(pianoKeys).toBeInstanceOf(Keyboard);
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
        ComponentConstructor: new (rowHeight: number) => Keyboard,
        rowHeight: number,
      ): Keyboard;
    };
    const existing = registry.components.get('keyboard');
    const duplicate = registry.createComponent(Keyboard, 20);

    expect(duplicate).toBe(existing);
    expect(registry.components.size).toBe(2);
  });

  it('rejects a duplicate name for a different component type', () => {
    const view = new GridView();
    const registry = view as unknown as {
      createComponent<T extends Component>(
        ComponentConstructor: (new () => T) & { readonly id: string },
      ): T;
    };

    expect(() => registry.createComponent(AlternateComponent)).toThrow(
      'Component "keyboard" is already registered with a different type.',
    );
  });

  it('removes and disposes registered components', () => {
    const view = new GridView();
    const registry = view as unknown as {
      components: Map<string, Component>;
      removeComponent(name: string): boolean;
    };
    const pianoKeys = registry.components.get('keyboard')!;
    const dispose = vi.spyOn(pianoKeys, 'dispose');

    expect(registry.removeComponent('keyboard')).toBe(true);
    expect(registry.removeComponent('keyboard')).toBe(false);
    expect(registry.components.has('keyboard')).toBe(false);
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
    const pianoKeys = components.get('keyboard')!;
    const dispose = vi.spyOn(pianoKeys, 'dispose');

    view[Symbol.dispose]();

    expect(dispose).toHaveBeenCalledOnce();
    expect(components.size).toBe(0);
  });

  it('duplicates grid scene background and component groups for cloned viewports', () => {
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

    const originalComponentGroups = originalScene.children.filter(
      (child) => child.type === 'Group',
    );
    const clonedComponentGroups = clonedScene.children.filter(
      (child) => child.type === 'Group',
    );
    expect(originalComponentGroups.map((group) => group.name)).toEqual([
      'keyboard',
      'grid',
    ]);
    expect(clonedComponentGroups.map((group) => group.name)).toEqual([
      'keyboard',
      'grid',
    ]);
    clonedComponentGroups.forEach((group, index) => {
      expect(group).not.toBe(originalComponentGroups[index]);
    });
  });
});
