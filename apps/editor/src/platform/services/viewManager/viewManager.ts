import { IProjectService } from '../project';
import { createDecorator } from '../service';
import { StatefulService } from '../statefulService';
import { GridView } from './grid/view';
import { LaneView } from './lane/view';
import { View, ViewType } from './view';

const MAX_VIEW_COUNT = 4;

export interface ViewManagerSnapshot {
  views: View[];
}

export class ViewManagerService extends StatefulService<ViewManagerSnapshot> {
  private views!: View[];

  constructor(@IProjectService private projectService: IProjectService) {
    super();
    this.reset();
  }

  public init(): void {
    this.projectService.data;
  }

  public override getSnapshot(): ViewManagerSnapshot {
    return this._snapshot;
  }

  public override reset(): void {
    for (const view of this.views ?? []) {
      view[Symbol.dispose]();
    }
    const midi = this.projectService.data;
    const firstTrack = midi.tracks.at(0);
    this.views = [new GridView(midi, firstTrack?.name)];
    this.publish();
  }

  public getViewCount(): number {
    return this.views.length;
  }

  public getViews(): View[] {
    return this.views;
  }

  public addView(type: ViewType): View | undefined {
    if (this.views.length >= MAX_VIEW_COUNT) {
      return undefined;
    }
    const midi = this.projectService.data;
    const firstTrack = midi.tracks.at(0);

    let view: View;
    switch (type) {
      case ViewType.Grid: {
        view = new GridView(midi, firstTrack?.name);
        break;
      }
      case ViewType.Lane: {
        view = new LaneView(midi, firstTrack?.name);
        break;
      }
      default:
        throw new Error(`Unsupported view type: ${type}`);
    }
    this.views.push(view);
    this.publish();
    return view;
  }

  public removeView(index: number): void {
    if (index < 0 || index >= this.views.length || this.views.length <= 1) {
      return;
    }
    const [removed] = this.views.splice(index, 1);
    removed?.[Symbol.dispose]();
    this.publish();
  }

  public splitView(index: number): View | undefined {
    if (this.views.length >= MAX_VIEW_COUNT) {
      return undefined;
    }
    const viewToSplit = this.views[index];
    if (!viewToSplit) {
      return undefined;
    }
    const newView = viewToSplit.clone();
    this.views.splice(index + 1, 0, newView);
    this.publish();
    return newView;
  }

  private publish(): void {
    this.views = [...this.views];
    this._snapshot = { views: this.views };
    this.notify();
  }
}

export type IViewManagerService = ViewManagerService;
export const IViewManagerService =
  createDecorator<IViewManagerService>('view-manager');
