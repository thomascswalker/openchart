import { type CSSProperties, useEffect, useRef } from 'react';

import { Button, Section, Text } from '@openchart/core';
import { RemoveIcon, SplitIcon } from '@openchart/core';

import { View, ViewType } from '../../platform';

const BUTTON_SIZE = '20px';

interface ViewportProps {
  view: View;
  style?: CSSProperties;
  borders: {
    top: boolean;
    right: boolean;
    bottom: boolean;
    left: boolean;
  };
  canSplit: boolean;
  canClose: boolean;
  onSplit: () => void;
  onClose: () => void;
}

interface ViewportHeaderProps {
  title: string;
  onSplit: () => void;
  onClose: () => void;
  canSplit: boolean;
  canClose: boolean;
}

const ViewportHeader = ({
  title,
  onSplit,
  onClose,
  canSplit,
  canClose,
}: ViewportHeaderProps) => {
  return (
    <Section
      flexDirection="row"
      flex="0 0 auto"
      justifyContent="space-between"
      minHeight={0}
      backgroundColor="var(--primary-darker)"
      padding="4px"
      gap="4px"
    >
      <Text textAlign="left" flex="1 1 auto">
        {title}
      </Text>
      <Button
        onClick={onSplit}
        icon={<SplitIcon />}
        disabled={!canSplit}
        flat
        padding="2px"
        minWidth={BUTTON_SIZE}
        minHeight={BUTTON_SIZE}
        maxWidth={BUTTON_SIZE}
        maxHeight={BUTTON_SIZE}
      />
      <Button
        onClick={onClose}
        icon={<RemoveIcon />}
        disabled={!canClose}
        flat
        padding="2px"
        minWidth={BUTTON_SIZE}
        minHeight={BUTTON_SIZE}
        maxWidth={BUTTON_SIZE}
        maxHeight={BUTTON_SIZE}
      />
    </Section>
  );
};

/**
 * Renders a single viewport for the given view.
 */
export const Viewport = ({
  view,
  style,
  borders,
  canSplit,
  canClose,
  onSplit,
  onClose,
}: ViewportProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportName =
    view.getType() === ViewType.Lane ? 'Lane Viewport' : 'Grid Viewport';
  const borderSide = (enabled: boolean) =>
    enabled ? 'var(--border-primary)' : '0';

  useEffect(() => {
    // Get the current container ref
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const renderer = view.getRenderer();

    // Append the renderer's DOM element to the container and set its size
    container.appendChild(renderer.domElement);
    renderer.setSize(container.clientWidth, container.clientHeight);
    view.attachTarget(container);

    // Animation loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      view.onRender();
    };
    animate();

    // Resize
    const handleResize = () =>
      view.onResize(container.clientWidth, container.clientHeight);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      view.detachTarget();
      container.removeChild(renderer.domElement);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [view]);

  return (
    <div
      style={{
        ...style,
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        borderTop: borderSide(borders.top),
        borderRight: borderSide(borders.right),
        borderBottom: borderSide(borders.bottom),
        borderLeft: borderSide(borders.left),
        boxSizing: 'border-box',
      }}
    >
      <Section padding="0" gap="0" width="100%" height="100%">
        <ViewportHeader
          title={viewportName}
          onSplit={onSplit}
          onClose={onClose}
          canSplit={canSplit}
          canClose={canClose}
        />
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            display: 'flex',
            flex: '1 1 0',
            minWidth: 0,
            minHeight: 0,
            width: '100%',
            height: '100%',
          }}
        />
      </Section>
    </div>
  );
};
