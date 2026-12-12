import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { auth } from '@/auth';
import {
  dashboardWidgetCatalog,
  type DashboardWidgetId,
} from '@/features/dashboardWidgets';
import {
  AnalogClockCard,
  BoardColumnsCard,
  ClockCard,
  CurrentWeatherCard,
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
    'analog-clock': <AnalogClockCard />,
    pomodoro: <PomodoroCard />,
    weather: <WeatherCard />,
    'weather-current': <CurrentWeatherCard />,
    'board-overview': <BoardColumnsCard />,
    'board-overview-half': <BoardColumnsCard compact />,
    'task-progress': <TaskProgressCard />,
    'task-progress-medium': <TaskProgressCard compact />,
    'task-progress-half': <TaskProgressCard compact />,
    'recent-tasks': <RecentActivityCard />,
    'recent-tasks-medium': <RecentActivityCard compact />,
    'recent-messages': <RecentMessagesCard />,
    'recent-messages-medium': <RecentMessagesCard compact />,
  };

  const widgets: DashboardWidgetItem[] = dashboardWidgetCatalog.map(
    ({ id, size }) => ({ id, size, content: widgetContent[id] })
  );

  return <DashboardGrid widgets={widgets} />;
}
