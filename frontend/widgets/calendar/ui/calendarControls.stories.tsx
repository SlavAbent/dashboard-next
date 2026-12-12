import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CalendarNavigation } from '@/features/calendarNavigation';

import { CalendarToolbar } from './calendarToolbar';

const meta = {
  title: 'Calendar/Controls',
  render: () => (
    <div className="w-full max-w-6xl bg-background p-4 text-foreground">
      <div className="mb-6 border-b pb-4">
        <CalendarNavigation />
      </div>
      <CalendarToolbar
        columns={[
          { id: 'planning', title: 'Planning', order: 1, color: '#64748b' },
          {
            id: 'in-progress',
            title: 'In progress',
            order: 2,
            color: '#3b82f6',
          },
        ]}
        folders={[
          {
            id: 'folder-release',
            columnId: 'planning',
            title: 'Release',
            order: 1,
            startDate: '2026-11-15',
            endDate: '2026-11-20',
            priority: 'high',
          },
        ]}
      />
    </div>
  ),
  tags: ['autodocs'],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
