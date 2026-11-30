import { describe, expect, it, vi } from 'vitest';

import { ViewManagerService } from './viewManager';
import { ViewType } from './view';

vi.mock('./view', () => ({
  ViewType: { Lane: 0, Grid: 1 },
  View: class {
    constructor(private readonly type: number) {}
    getType(): number {
      return this.type;
    }
  },
}));

describe('ViewManagerService', () => {
  it('publishes add, split, remove, and reset changes', () => {
    const service = new ViewManagerService();
    const listener = vi.fn();
    service.subscribe(listener);

    service.addView(ViewType.Grid);
    expect(service.getSnapshot().views).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);

    service.splitView(0);
    expect(service.getSnapshot().views).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(2);

    service.removeView(0);
    expect(service.getSnapshot().views).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(3);

    service.reset();
    expect(service.getSnapshot().views).toHaveLength(0);
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('does not exceed four viewports', () => {
    const service = new ViewManagerService();

    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);

    expect(service.getSnapshot().views).toHaveLength(4);
    expect(service.addView(ViewType.Grid)).toBeUndefined();
    expect(service.splitView(0)).toBeUndefined();
  });
});
