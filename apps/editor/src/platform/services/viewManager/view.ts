import { Midi, MidiTrack } from '@openchart/midi';
import {
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';

import { ViewInput } from './input';
import { World, useWorld } from './world';

export enum ViewType {
  Lane,
  Grid,
}

export abstract class View implements Disposable {
  private static nextId = 1;

  private readonly id: number;
  protected world: World;
  protected renderer: WebGLRenderer | null;
  protected scene: Scene;
  protected viewType: ViewType;
  protected isPerspective: boolean;
  protected perspectiveCamera: PerspectiveCamera;
  protected orthoCamera: OrthographicCamera;

  protected midi: Midi | null;
  protected trackId: string | null;

  private target: HTMLDivElement;
  protected input: ViewInput;

  constructor(
    target: HTMLDivElement,
    viewType: ViewType = ViewType.Lane,
    midi?: Midi,
    trackId?: string,
  ) {
    this.id = View.nextId++;
    this.world = useWorld();
    this.scene = this.world.addScene(this.id);

    this.viewType = viewType;
    this.isPerspective = viewType === ViewType.Lane;
    const viewportWidth =
      typeof window === 'undefined' ? 800 : window.innerWidth;
    const viewportHeight =
      typeof window === 'undefined' ? 600 : window.innerHeight;
    this.perspectiveCamera = new PerspectiveCamera(
      75,
      viewportWidth / viewportHeight,
      0.1,
      1000,
    );
    this.orthoCamera = new OrthographicCamera(
      -viewportWidth / 2,
      viewportWidth / 2,
      viewportHeight / 2,
      -viewportHeight / 2,
      0,
      10,
    );
    this.renderer =
      typeof document === 'undefined' ? null : new WebGLRenderer();

    this.midi = midi ?? null;
    this.trackId = trackId ?? null;

    this.target = target;
    this.input = new ViewInput(this.target);
  }

  [Symbol.dispose]() {
    const scene = this.world.getScene(this.id);
    if (scene) {
      this.world.getScenes().delete(this.id);
    }
    this.renderer?.dispose();
  }

  clone(): View {
    const clonedView = Object.create(
      Object.getPrototypeOf(this),
      Object.getOwnPropertyDescriptors(this),
    ) as View;
    const clonedIdentity = clonedView as unknown as { id: number };
    clonedIdentity.id = View.nextId++;
    clonedView.isPerspective = this.isPerspective;
    clonedView.perspectiveCamera = this.perspectiveCamera.clone();
    clonedView.orthoCamera = this.orthoCamera.clone();
    clonedView.scene = clonedView.world.addScene(clonedIdentity.id);
    clonedView.renderer =
      typeof document === 'undefined' ? null : new WebGLRenderer();
    return clonedView;
  }

  abstract onUpdate(): void;

  onRender() {
    if (this.renderer) {
      this.renderer.render(
        this.scene,
        this.isPerspective ? this.perspectiveCamera : this.orthoCamera,
      );
    }
  }

  onResize(width: number, height: number) {
    if (this.isPerspective) {
      this.perspectiveCamera.aspect = width / height;
      this.perspectiveCamera.updateProjectionMatrix();
    } else {
      this.orthoCamera.left = width / -2;
      this.orthoCamera.right = width / 2;
      this.orthoCamera.top = height / 2;
      this.orthoCamera.bottom = height / -2;
      this.orthoCamera.updateProjectionMatrix();
    }
    this.renderer?.setSize(width, height);
  }

  getType(): ViewType {
    return this.viewType;
  }

  getId(): number {
    return this.id;
  }

  getRenderer(): WebGLRenderer {
    if (!this.renderer) {
      throw new Error('Renderer is unavailable outside a browser environment.');
    }
    return this.renderer;
  }

  getCamera(): PerspectiveCamera | OrthographicCamera {
    return this.isPerspective ? this.perspectiveCamera : this.orthoCamera;
  }

  setPerspective(isPerspective: boolean) {
    this.isPerspective = isPerspective;
  }

  togglePerspective() {
    this.isPerspective = !this.isPerspective;
  }

  getTrack(): MidiTrack | undefined {
    if (!this.midi || !this.trackId) {
      return undefined;
    }
    return this.midi.getTrack(this.trackId);
  }

  getTrackId(): string | null {
    return this.trackId;
  }

  setMidi(midi: Midi | null) {
    this.midi = midi ?? null;
  }

  setTrackId(trackId: string | null) {
    this.trackId = trackId ?? null;
  }

  setTarget(newTarget: HTMLDivElement) {
    this.target = newTarget;
    this.input = new ViewInput(this.target);
  }

  abstract getInput(): ViewInput;
}
