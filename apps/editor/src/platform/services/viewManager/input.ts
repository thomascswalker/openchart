import * as THREE from 'three';

type InternalHandler = (event: Event) => void;
type ExternalHandler = (event: Event) => void;
type DomHandlerName = keyof GlobalEventHandlersEventMap | string;

export class ViewInput implements Disposable {
  private target: HTMLDivElement | null = null;
  private readonly internalBindings: Record<DomHandlerName, InternalHandler>;
  private readonly listenerBindings: Map<string, EventListener> = new Map();
  private externalBindings: Record<DomHandlerName, ExternalHandler[]>;
  private activePointerId: number | null = null;

  mouseButton: number = -1;
  lastMousePosition: THREE.Vector2 = new THREE.Vector2();
  mouseDelta: THREE.Vector2 = new THREE.Vector2();

  constructor() {
    this.externalBindings = {};
    this.internalBindings = {
      click: (event: Event) => this._onClick(event as MouseEvent),
      dblclick: (event: Event) => this._onDoubleClick(event as MouseEvent),
      mousedown: (event: Event) => this._onMouseDown(event as MouseEvent),
      mouseup: (event: Event) => this._onMouseUp(event as MouseEvent),
      mousemove: (event: Event) => this._onMouseMove(event as MouseEvent),
      mouseenter: (event: Event) => this._onMouseEnter(event as MouseEvent),
      mouseleave: (event: Event) => this._onMouseLeave(event as MouseEvent),
      mouseover: (event: Event) => this._onMouseOver(event as MouseEvent),
      mouseout: (event: Event) => this._onMouseOut(event as MouseEvent),
      contextmenu: (event: Event) => this._onContextMenu(event as MouseEvent),
      pointerdown: (event: Event) => this._onPointerDown(event as PointerEvent),
      pointerup: (event: Event) => this._onPointerUp(event as PointerEvent),
      pointermove: (event: Event) => this._onPointerMove(event as PointerEvent),
      pointerenter: (event: Event) =>
        this._onPointerEnter(event as PointerEvent),
      pointerleave: (event: Event) =>
        this._onPointerLeave(event as PointerEvent),
      pointerover: (event: Event) => this._onPointerOver(event as PointerEvent),
      pointerout: (event: Event) => this._onPointerOut(event as PointerEvent),
      pointercancel: (event: Event) =>
        this._onPointerCancel(event as PointerEvent),
      wheel: (event: Event) => this._onWheel(event as WheelEvent),
      mousewheel: (event: Event) => this._onWheel(event as WheelEvent),
      keydown: (event: Event) => this._onKeyDown(event as KeyboardEvent),
      keyup: (event: Event) => this._onKeyUp(event as KeyboardEvent),
      keypress: (event: Event) => this._onKeyPress(event as KeyboardEvent),
      touchstart: (event: Event) => this._onTouchStart(event as TouchEvent),
      touchmove: (event: Event) => this._onTouchMove(event as TouchEvent),
      touchend: (event: Event) => this._onTouchEnd(event as TouchEvent),
      touchcancel: (event: Event) => this._onTouchCancel(event as TouchEvent),
      dragstart: (event: Event) => this._onDragStart(event as DragEvent),
      drag: (event: Event) => this._onDrag(event as DragEvent),
      dragend: (event: Event) => this._onDragEnd(event as DragEvent),
      dragenter: (event: Event) => this._onDragEnter(event as DragEvent),
      dragleave: (event: Event) => this._onDragLeave(event as DragEvent),
      dragover: (event: Event) => this._onDragOver(event as DragEvent),
      drop: (event: Event) => this._onDrop(event as DragEvent),
      focus: (event: Event) => this._onFocus(event as FocusEvent),
      blur: (event: Event) => this._onBlur(event as FocusEvent),
    };
  }

  [Symbol.dispose](): void {
    this.setTarget(null);
  }

  bind(eventName: DomHandlerName, handler: ExternalHandler) {
    if (!this.externalBindings[eventName]) {
      this.externalBindings[eventName] = [];
    }
    this.externalBindings[eventName].push(handler);
  }

  unbind(eventName: DomHandlerName, handler: ExternalHandler) {
    const handlers = this.externalBindings[eventName];
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  setTarget(target: HTMLDivElement | null): void {
    if (this.target === target) {
      return;
    }
    if (this.target) {
      if (
        this.activePointerId !== null &&
        this.target.hasPointerCapture?.(this.activePointerId)
      ) {
        this.target.releasePointerCapture(this.activePointerId);
      }
      Object.entries(this.internalBindings).forEach(([eventName]) => {
        const listener = this.listenerBindings.get(eventName);
        if (listener) {
          this.target!.removeEventListener(eventName, listener);
        }
      });
      this.listenerBindings.clear();
    }
    this.activePointerId = null;
    this.mouseButton = -1;
    this.mouseDelta.set(0, 0);
    this.target = target;
    if (this.target) {
      Object.entries(this.internalBindings).forEach(([eventName, handler]) => {
        const listener: EventListener = (event) =>
          this.handleInputEvent(event, handler);
        this.listenerBindings.set(eventName, listener);
        this.target!.addEventListener(eventName, listener);
      });
    }
  }

  private handleInputEvent(event: Event, internalHandler: InternalHandler) {
    // Execute the internal handler
    internalHandler(event);

    // Execute any external handlers which are bound to this event
    this.externalBindings[event.type]?.forEach((handler) => handler(event));
  }

  _onMouseDown(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }

  _onClick(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }

  _onMouseMove(event: MouseEvent) {
    this.mouseDelta.set(
      event.clientX - this.lastMousePosition.x,
      event.clientY - this.lastMousePosition.y,
    );
    if (this.mouseButton !== -1) {
      this.lastMousePosition.set(event.clientX, event.clientY);
    }
  }

  _onMouseUp(_event: MouseEvent) {
    this.mouseButton = -1;
  }

  _onDoubleClick(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }

  _onMouseEnter(_event: MouseEvent) {}
  _onMouseLeave(_event: MouseEvent) {}
  _onMouseOver(_event: MouseEvent) {}
  _onMouseOut(_event: MouseEvent) {}
  _onContextMenu(_event: MouseEvent) {}
  _onPointerDown(event: PointerEvent) {
    this.activePointerId = event.pointerId;
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
    this.target?.setPointerCapture?.(event.pointerId);
  }
  _onPointerUp(event: PointerEvent) {
    if (this.activePointerId === event.pointerId) {
      if (this.target?.hasPointerCapture?.(event.pointerId)) {
        this.target.releasePointerCapture(event.pointerId);
      }
      this.activePointerId = null;
      this.mouseButton = -1;
    }
  }
  _onPointerMove(event: PointerEvent) {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    this.mouseDelta.set(
      event.clientX - this.lastMousePosition.x,
      event.clientY - this.lastMousePosition.y,
    );
    this.lastMousePosition.set(event.clientX, event.clientY);
  }
  _onPointerEnter(_event: PointerEvent) {}
  _onPointerLeave(_event: PointerEvent) {}
  _onPointerOver(_event: PointerEvent) {}
  _onPointerOut(_event: PointerEvent) {}
  _onPointerCancel(event: PointerEvent) {
    if (this.activePointerId === event.pointerId) {
      this.activePointerId = null;
      this.mouseButton = -1;
    }
  }
  _onWheel(_event: WheelEvent) {}
  _onKeyDown(_event: KeyboardEvent) {}
  _onKeyUp(_event: KeyboardEvent) {}
  _onKeyPress(_event: KeyboardEvent) {}
  _onTouchStart(_event: TouchEvent) {}
  _onTouchMove(_event: TouchEvent) {}
  _onTouchEnd(_event: TouchEvent) {}
  _onTouchCancel(_event: TouchEvent) {}
  _onDragStart(_event: DragEvent) {}
  _onDrag(_event: DragEvent) {}
  _onDragEnd(_event: DragEvent) {}
  _onDragEnter(_event: DragEvent) {}
  _onDragLeave(_event: DragEvent) {}
  _onDragOver(_event: DragEvent) {}
  _onDragDrop(_event: DragEvent) {}
  _onDrop(_event: DragEvent) {
    this._onDragDrop(_event);
  }
  _onFocus(_event: FocusEvent) {}
  _onBlur(_event: FocusEvent) {}
}
