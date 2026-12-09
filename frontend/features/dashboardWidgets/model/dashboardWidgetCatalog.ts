export type DashboardWidgetSize =
  'icon' | 'small' | 'medium' | 'large' | 'wide' | 'tall' | 'extraLarge';

export const dashboardWidgetSections = [
  { id: 'clock', label: 'Clock' },
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'weather', label: 'Weather' },
  { id: 'board', label: 'Board' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'messages', label: 'Messages' },
  { id: 'other', label: 'Other activities' },
] as const;

export type DashboardWidgetSectionId =
  (typeof dashboardWidgetSections)[number]['id'];

export const dashboardWidgetCatalog = [
  {
    id: 'clock',
    label: 'Clock',
    description: 'Current time',
    size: 'medium',
    section: 'clock',
  },
  {
    id: 'pomodoro',
    label: 'Pomodoro',
    description: 'Focus timer',
    size: 'medium',
    section: 'pomodoro',
  },
  {
    id: 'weather',
    label: 'Weather',
    description: 'City forecast',
    size: 'medium',
    section: 'weather',
  },
  {
    id: 'board-overview',
    label: 'Board overview',
    description: 'Column progress',
    size: 'tall',
    section: 'board',
  },
  {
    id: 'task-progress',
    label: 'Task progress',
    description: 'Done and pending tasks',
    size: 'extraLarge',
    section: 'tasks',
  },
  {
    id: 'recent-tasks',
    label: 'Recent tasks',
    description: 'Latest task updates',
    size: 'large',
    section: 'tasks',
  },
  {
    id: 'recent-messages',
    label: 'Recent messages',
    description: 'Latest chat messages',
    size: 'large',
    section: 'messages',
  },
] as const satisfies ReadonlyArray<{
  id: string;
  label: string;
  description: string;
  size: DashboardWidgetSize;
  section: DashboardWidgetSectionId;
}>;

export type DashboardWidgetId = (typeof dashboardWidgetCatalog)[number]['id'];
