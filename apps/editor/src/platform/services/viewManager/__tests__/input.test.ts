import { describe, expect, it, vi } from 'vitest';

import { ViewInput } from '../input';

function createTarget() {
  const addEventListener = vi.fn();
  const removeEventListener = vi.fn();
  const target = {
    addEventListener,
    removeEventListener,
  } as unknown as HTMLDivElement;
  return { target, addEventListener, removeEventListener };
}

describe('ViewInput', () => {
  it('dispatches wheel events to external handlers', () => {
    const input = new ViewInput();
    const { target, addEventListener } = createTarget();
    const handler = vi.fn();

    input.bind('wheel', handler);
    input.setTarget(target);

    const wheelBinding = addEventListener.mock.calls.find(
      ([eventName]) => eventName === 'wheel',
    );
    expect(wheelBinding).toBeDefined();

    const event = new Event('wheel');
    (wheelBinding?.[1] as EventListener)(event);

    expect(handler).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledWith(event);
  });

  it('attaches and detaches listeners exactly once per target', () => {
    const input = new ViewInput();
    const { target, addEventListener, removeEventListener } = createTarget();

    input.setTarget(target);
    input.setTarget(target);
    expect(addEventListener).toHaveBeenCalled();
    expect(addEventListener.mock.calls.length).toBeGreaterThan(0);
    const addCount = addEventListener.mock.calls.length;

    input.setTarget(null);
    input.setTarget(null);
    expect(removeEventListener).toHaveBeenCalledTimes(addCount);
  });

  it('moves listeners when the target is replaced', () => {
    const input = new ViewInput();
    const oldTarget = createTarget();
    const newTarget = createTarget();

    input.setTarget(oldTarget.target);
    input.setTarget(newTarget.target);

    expect(oldTarget.removeEventListener).toHaveBeenCalledTimes(
      oldTarget.addEventListener.mock.calls.length,
    );
    expect(newTarget.addEventListener).toHaveBeenCalledTimes(
      oldTarget.addEventListener.mock.calls.length,
    );
  });

  it('dispatches mapped DOM events to matching ViewInput methods', () => {
    const input = new ViewInput();
    const { target, addEventListener } = createTarget();
    const mappings: Array<[keyof HTMLElementEventMap, keyof ViewInput]> = [
      ['click', '_onClick'],
      ['dblclick', '_onDoubleClick'],
      ['mousedown', '_onMouseDown'],
      ['mouseup', '_onMouseUp'],
      ['mousemove', '_onMouseMove'],
      ['mouseenter', '_onMouseEnter'],
      ['mouseleave', '_onMouseLeave'],
      ['mouseover', '_onMouseOver'],
      ['mouseout', '_onMouseOut'],
      ['contextmenu', '_onContextMenu'],
      ['pointerdown', '_onPointerDown'],
      ['pointerup', '_onPointerUp'],
      ['pointermove', '_onPointerMove'],
      ['pointerenter', '_onPointerEnter'],
      ['pointerleave', '_onPointerLeave'],
      ['pointerover', '_onPointerOver'],
      ['pointerout', '_onPointerOut'],
      ['pointercancel', '_onPointerCancel'],
      ['wheel', '_onWheel'],
      ['keydown', '_onKeyDown'],
      ['keyup', '_onKeyUp'],
      ['keypress', '_onKeyPress'],
      ['touchstart', '_onTouchStart'],
      ['touchmove', '_onTouchMove'],
      ['touchend', '_onTouchEnd'],
      ['touchcancel', '_onTouchCancel'],
      ['dragstart', '_onDragStart'],
      ['drag', '_onDrag'],
      ['dragend', '_onDragEnd'],
      ['dragenter', '_onDragEnter'],
      ['dragleave', '_onDragLeave'],
      ['dragover', '_onDragOver'],
      ['drop', '_onDrop'],
      ['focus', '_onFocus'],
      ['blur', '_onBlur'],
    ];

    const spies = mappings.map(([, method]) =>
      vi.spyOn(input, method as keyof ViewInput as never),
    );
    input.setTarget(target);

    for (let index = 0; index < mappings.length; index++) {
      const [eventName] = mappings[index];
      const binding = addEventListener.mock.calls.find(
        ([boundEventName]) => boundEventName === eventName,
      );
      expect(binding).toBeDefined();
      (binding?.[1] as EventListener)(new Event(eventName));
      expect(spies[index]).toHaveBeenCalledOnce();
    }
  });
});
