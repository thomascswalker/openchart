import type { Meta, StoryObj } from '@storybook/react-vite';

import { ViewportLayout } from '../ViewportLayout';

const meta = {
  title: 'Editor/Viewport',
  component: ViewportLayout,
} satisfies Meta<typeof ViewportLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};
