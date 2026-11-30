import { Clock, Scene } from 'three';

export class World {
  protected scene: Scene;
  protected clock: Clock;

  constructor() {
    this.scene = new Scene();
    this.clock = new Clock();
  }

  getScene(): Scene {
    return this.scene;
  }

  getClock(): Clock {
    return this.clock;
  }
}

const _World = new World();
export const useWorld = () => {
  return _World;
};
