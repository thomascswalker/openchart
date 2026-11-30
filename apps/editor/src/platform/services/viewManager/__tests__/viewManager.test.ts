import { describe, expect, it, vi } from 'vitest';

import { ViewType } from '../view';
import { makeViewManagerService } from './utils';

describe('ViewManagerService', () => {
  it('publishes add, split, remove, and reset changes', () => {
    const service = makeViewManagerService();
    const listener = vi.fn();
    service.subscribe(listener);

    service.addView(ViewType.Grid);
    expect(service.getSnapshot().views).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(1);

    service.splitView(0);
    expect(service.getSnapshot().views).toHaveLength(3);
    expect(listener).toHaveBeenCalledTimes(2);

    service.removeView(0);
    expect(service.getSnapshot().views).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(3);

    service.reset();
    expect(service.getSnapshot().views).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('does not exceed four viewports', () => {
    const service = makeViewManagerService();

    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);
    service.addView(ViewType.Grid);

    expect(service.getSnapshot().views).toHaveLength(4);
    expect(service.addView(ViewType.Grid)).toBeUndefined();
    expect(service.splitView(0)).toBeUndefined();
  });
});
