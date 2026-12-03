import { Section } from '@openchart/core';

import {
  type IViewManagerService,
  type ViewManagerSnapshot,
  useService,
  useSnapshot,
} from '../../platform';
import { Timeline } from '../editor/Timeline';
import { Viewport } from './Viewport';

export const getViewportGridStyle = (viewCount: number) => ({
  gridTemplateColumns: `repeat(${viewCount === 1 ? 1 : 2}, minmax(0, 1fr))`,
  gridTemplateRows: `repeat(${viewCount > 2 ? 2 : 1}, minmax(0, 1fr))`,
});

export const getViewportBorders = (viewCount: number, index: number) => {
  if (viewCount <= 1) {
    return { top: true, right: true, bottom: true, left: true };
  }
  if (viewCount === 2) {
    return index === 0
      ? { top: true, right: true, bottom: true, left: true }
      : { top: true, right: true, bottom: true, left: false };
  }
  if (viewCount === 3) {
    if (index === 0) {
      return { top: true, right: true, bottom: true, left: true };
    }
    if (index === 1) {
      return { top: true, right: true, bottom: true, left: false };
    }
    return { top: false, right: true, bottom: true, left: true };
  }
  if (index === 0) {
    return { top: true, right: true, bottom: true, left: true };
  }
  if (index === 1) {
    return { top: true, right: true, bottom: true, left: false };
  }
  if (index === 2) {
    return { top: false, right: true, bottom: true, left: true };
  }
  return { top: false, right: true, bottom: true, left: false };
};

/**
 * Root container for viewports within the editor.
 */
export const ViewportLayout = () => {
  const viewManager = useService<IViewManagerService>('view-manager');
  const { views } = useSnapshot<ViewManagerSnapshot>('view-manager');
  const viewCount = views.length;
  const gridStyle = getViewportGridStyle(viewCount);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        minHeight: 0,
      }}
    >
      <Section flex="1 1 0" minHeight={0} minWidth={0}>
        <div
          style={{
            display: 'grid',
            flex: '1 1 0',
            minHeight: 0,
            ...gridStyle,
          }}
        >
          {views.map((view, index) => (
            <Viewport
              key={view.getId()}
              view={view}
              borders={getViewportBorders(viewCount, index)}
              style={
                views.length === 3 && index === 2
                  ? { gridColumn: '1 / -1' }
                  : undefined
              }
              canSplit={viewManager.getViewCount() < 4}
              canClose={viewManager.getViewCount() > 1}
              onSplit={() => viewManager.splitView(index)}
              onClose={() => viewManager.removeView(index)}
            />
          ))}
        </div>
      </Section>
      <Timeline chartViews={[]} />
    </div>
  );
};
