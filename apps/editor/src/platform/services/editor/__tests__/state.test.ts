import { describe, expect, it, vi } from 'vitest';

import { EditorStateService } from '../state';

describe('EditorStateService', () => {
  it('publishes dialog and error state changes', () => {
    const service = new EditorStateService();
    const listener = vi.fn();
    const initialSnapshot = service.getSnapshot();
    service.subscribe(listener);

    expect(service.getSnapshot()).toStrictEqual(initialSnapshot);
    service.setProjectVisible(true);
    service.setError('Save failed');

    expect(service.getSnapshot()).not.toStrictEqual(initialSnapshot);
    expect(service.getSnapshot()).toStrictEqual({
      error: 'Save failed',
      projectVisible: true,
      settingsVisible: false,
      aboutVisible: false,
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
