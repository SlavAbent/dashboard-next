import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { DashboardWidgetItem } from '../model/dashboardLayout.types';
import { DashboardCard } from './dashboardCard';
import { DashboardGrid } from './dashboardGrid';

const PreviewCard = ({ title, detail }: { title: string; detail: string }) => (
  <DashboardCard title={title} contentClassName="justify-end">
    <p className="text-muted-foreground text-sm">{detail}</p>
  </DashboardCard>
);

const widgets: DashboardWidgetItem[] = [
  {
    id: 'clock',
    size: 'medium',
    content: <PreviewCard title="09:41" detail="Monday, December 8" />,
  },
  {
    id: 'pomodoro',
    size: 'small',
    content: <PreviewCard title="Focus" detail="25 minutes" />,
  },
  {
    id: 'weather',
    size: 'medium',
    content: <PreviewCard title="−8°" detail="Clear in Yekaterinburg" />,
  },
  {
    id: 'board-overview',
    size: 'tall',
    content: <PreviewCard title="Tasks" detail="6 of 12 completed" />,
  },
  {
    id: 'task-progress',
    size: 'extraLarge',
    content: <PreviewCard title="Weekly progress" detail="68% completed" />,
  },
  {
    id: 'recent-tasks',
    size: 'wide',
    content: (
      <PreviewCard title="Recent activity" detail="Three updates today" />
    ),
  },
];

const meta = {
  title: 'Widgets/DashboardGrid',
  component: DashboardGrid,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof DashboardGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WidgetLayout: Story = {
  args: { widgets },
};
