import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { auth } from '@/auth';
import {
  dashboardWidgetCatalog,
  type DashboardWidgetId,
} from '@/features/dashboardWidgets';
import {
  BoardColumnsCard,
  ClockCard,
  DashboardGrid,
  type DashboardWidgetItem,
  PomodoroCard,
  RecentActivityCard,
  RecentMessagesCard,
  TaskProgressCard,
  WeatherCard,
} from '@/widgets/dashboard';

export default async function Dashboard() {
  const session = await auth();

  if (!session) {
    redirect('/login');
  }

  const widgetContent: Record<DashboardWidgetId, ReactNode> = {
    clock: <ClockCard />,
    pomodoro: <PomodoroCard />,
    weather: <WeatherCard />,
    'board-overview': <BoardColumnsCard />,
    'task-progress': <TaskProgressCard />,
    'recent-tasks': <RecentActivityCard />,
    'recent-messages': <RecentMessagesCard />,
  };

  const widgets: DashboardWidgetItem[] = dashboardWidgetCatalog.map(
    ({ id, size }) => ({ id, size, content: widgetContent[id] })
  );

  return <DashboardGrid widgets={widgets} />;
}
