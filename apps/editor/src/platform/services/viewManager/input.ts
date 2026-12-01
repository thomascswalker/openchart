import * as THREE from 'three';

export class ViewInput implements Disposable {
  private target: HTMLDivElement;

  mouseButton: number = -1;
  lastMousePosition: THREE.Vector2 = new THREE.Vector2();
  mouseDelta: THREE.Vector2 = new THREE.Vector2();

  constructor(target: HTMLDivElement) {
    this.target = target;
    this.bindEvents();
  }

  [Symbol.dispose](): void {
    this.target.removeEventListener('mousedown', this.onMouseDown.bind(this));
    this.target.removeEventListener('mouseup', this.onMouseUp.bind(this));
    this.target.removeEventListener('dblclick', this.onDoubleClick.bind(this));
    this.target.removeEventListener('mousemove', this.onMouseMove.bind(this));
    this.target.removeEventListener('click', this.onClick.bind(this));
  }

  private bindEvents(): void {
    this.target.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.target.addEventListener('mouseup', this.onMouseUp.bind(this));
    this.target.addEventListener('dblclick', this.onDoubleClick.bind(this));
    this.target.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.target.addEventListener('click', this.onClick.bind(this));
  }

  onMouseDown(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }

  onClick(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }

  onMouseMove(event: MouseEvent) {
    this.mouseDelta.set(
      event.clientX - this.lastMousePosition.x,
      event.clientY - this.lastMousePosition.y,
    );
    if (this.mouseButton !== -1) {
      this.lastMousePosition.set(event.clientX, event.clientY);
    }
  }

  onMouseUp(event: MouseEvent) {
    this.mouseButton = -1;
  }

  onDoubleClick(event: MouseEvent) {
    this.mouseButton = event.button;
    this.lastMousePosition.set(event.clientX, event.clientY);
  }
}
