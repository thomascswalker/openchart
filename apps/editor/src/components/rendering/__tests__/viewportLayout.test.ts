import { describe, expect, it, vi } from 'vitest';

import { getViewportBorders, getViewportGridStyle } from '../ViewportLayout';

vi.mock('../../platform', () => ({
  useService: () => ({
    getViewCount: () => 1,
    splitView: vi.fn(),
    removeView: vi.fn(),
  }),
  useSnapshot: () => ({ views: [] }),
}));

describe('ViewportLayout grid', () => {
  it('uses one column for one viewport', () => {
    expect(getViewportGridStyle(1)).toEqual({
      gridTemplateColumns: 'repeat(1, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(1, minmax(0, 1fr))',
    });
  });

  it('uses two columns for two viewports', () => {
    expect(getViewportGridStyle(2)).toEqual({
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(1, minmax(0, 1fr))',
    });
  });

  it('uses two rows for three viewports', () => {
    expect(getViewportGridStyle(3)).toEqual({
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
    });
  });

  it('uses a two-by-two grid for four viewports', () => {
    expect(getViewportGridStyle(4)).toEqual({
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
    });
  });

  it('owns only one border for adjacent viewports', () => {
    expect(getViewportBorders(2, 0).right).toBe(true);
    expect(getViewportBorders(2, 1).left).toBe(false);
    expect(getViewportBorders(3, 1).left).toBe(false);
    expect(getViewportBorders(3, 2).top).toBe(false);
    expect(getViewportBorders(4, 2).top).toBe(false);
    expect(getViewportBorders(4, 3).left).toBe(false);
  });
});
