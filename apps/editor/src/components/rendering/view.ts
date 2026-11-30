import { OrthographicCamera, PerspectiveCamera, WebGLRenderer } from 'three';

import { World, useWorld } from './world';

export enum ViewType {
  Lane,
  Grid,
}

export class View implements Disposable {
  private static nextId = 1;

  private readonly id: number;
  protected world: World;
  protected renderer: WebGLRenderer;
  protected viewType: ViewType;
  protected isPerspective: boolean;
  protected perspectiveCamera: PerspectiveCamera;
  protected orthoCamera: OrthographicCamera;

  constructor(viewType: ViewType = ViewType.Lane) {
    this.id = View.nextId++;
    this.world = useWorld();
    this.world.addScene(this.id);
    this.viewType = viewType;
    this.isPerspective = viewType === ViewType.Lane;
    this.perspectiveCamera = new PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    );
    this.orthoCamera = new OrthographicCamera(
      window.innerWidth / -2,
      window.innerWidth / 2,
      window.innerHeight / 2,
      window.innerHeight / -2,
      0.1,
      1000,
    );
    this.renderer = new WebGLRenderer();
  }

  [Symbol.dispose]() {
    const scene = this.world.getScene(this.id);
    if (scene) {
      this.world.getScenes().delete(this.id);
    }
    this.renderer.dispose();
  }

  clone(): View {
    const clonedView = new View(this.viewType);
    clonedView.isPerspective = this.isPerspective;
    clonedView.perspectiveCamera = this.perspectiveCamera.clone();
    clonedView.orthoCamera = this.orthoCamera.clone();
    clonedView.renderer = new WebGLRenderer();
    return clonedView;
  }

  render() {
    const scene = this.world.getScene(this.id);
    if (!scene) {
      return;
    }
    this.renderer.render(
      scene,
      this.isPerspective ? this.perspectiveCamera : this.orthoCamera,
    );
  }

  resize(width: number, height: number) {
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
    this.renderer.setSize(width, height);
  }

  getType(): ViewType {
    return this.viewType;
  }

  getId(): number {
    return this.id;
  }

  getRenderer(): WebGLRenderer {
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
}

export const getDefaultView = () => new View(ViewType.Grid);
