import { Clock, Scene } from 'three';

export class World {
  protected scenes: Map<number, Scene>;
  protected clock: Clock;

  constructor() {
    this.clock = new Clock();
    this.scenes = new Map();
  }

  getScene(id: number): Scene | undefined {
    return this.scenes.get(id);
  }

  getScenes(): Map<number, Scene> {
    return this.scenes;
  }

  addScene(id: number): void {
    if (!this.scenes.has(id)) {
      this.scenes.set(id, new Scene());
    }
  }

  getClock(): Clock {
    return this.clock;
  }
}

const _World = new World();
export const useWorld = () => {
  return _World;
};
