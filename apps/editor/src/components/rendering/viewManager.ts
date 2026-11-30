import { useSyncExternalStore } from 'react';

import { StatefulService } from '../../platform';
import { View, ViewType, getDefaultView } from './view';

const MAX_VIEW_COUNT = 4;

interface ViewManagerSnapshot {
  views: View[];
}

export class ViewManagerService extends StatefulService<ViewManagerSnapshot> {
  private views!: View[];

  private onViewCreated: ((view: View) => void) | undefined;

  constructor() {
    super();
    this.views = [getDefaultView()];
    this.publish();
  }

  static defaultSnapshot(): ViewManagerSnapshot {
    return { views: [getDefaultView()] };
  }

  override getSnapshot(): ViewManagerSnapshot {
    return this._snapshot;
  }

  override reset(): void {
    this.views = [getDefaultView()];
    this.publish();
  }

  getViewCount(): number {
    return this.views.length;
  }

  getViews(): View[] {
    return this.views;
  }

  addView(type: ViewType): View | undefined {
    if (this.views.length >= MAX_VIEW_COUNT) {
      return undefined;
    }
    const view = new View(type);
    this.views.push(view);
    if (this.onViewCreated) {
      this.onViewCreated(view);
    }
    this.publish();
    return view;
  }

  removeView(index: number): void {
    if (index < 0 || index >= this.views.length || this.views.length <= 1) {
      return;
    }
    this.views.splice(index, 1);
    this.publish();
  }

  splitView(index: number): View | undefined {
    if (this.views.length >= MAX_VIEW_COUNT) {
      return undefined;
    }
    const viewToSplit = this.views[index];
    if (!viewToSplit) {
      return undefined;
    }
    const newView = new View(viewToSplit.getType());
    this.views.splice(index + 1, 0, newView);
    if (this.onViewCreated) {
      this.onViewCreated(newView);
    }
    this.publish();
    return newView;
  }

  private publish(): void {
    this.views = [...this.views];
    this._snapshot = { views: this.views };
    this.notify();
  }
}

const _ViewManager = new ViewManagerService();
export const useViewManager = () => {
  const snapshot = useSyncExternalStore(
    _ViewManager.subscribe,
    () => _ViewManager.getSnapshot(),
    () => _ViewManager.getSnapshot(),
  );
  return { snapshot, viewManager: _ViewManager };
};
