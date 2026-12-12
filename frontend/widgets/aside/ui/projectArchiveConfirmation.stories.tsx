import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ProjectArchiveConfirmation } from './projectArchiveConfirmation';

const meta = {
  title: 'Widgets/Projects/Archive confirmation',
  component: ProjectArchiveConfirmation,
  parameters: { layout: 'centered' },
  args: {
    name: 'Тестовый',
    onConfirm: () => undefined,
    onCancel: () => undefined,
  },
  render: (args) => (
    <div className="w-80 max-w-[calc(100vw-6rem)] rounded-md border bg-popover p-4 text-popover-foreground shadow-lg">
      <ProjectArchiveConfirmation {...args} />
    </div>
  ),
} satisfies Meta<typeof ProjectArchiveConfirmation>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

export const DeletePermanently: Story = { args: { action: 'delete' } };
