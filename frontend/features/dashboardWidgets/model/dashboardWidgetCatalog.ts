export type DashboardWidgetSize =
  | 'icon'
  | 'half'
  | 'small'
  | 'medium'
  | 'large'
  | 'wide'
  | 'tall'
  | 'extraLarge';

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
    id: 'analog-clock',
    label: 'Analog clock',
    description: 'Time with hands',
    size: 'half',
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
    id: 'weather-current',
    label: 'Current weather',
    description: 'Current conditions',
    size: 'half',
    section: 'weather',
  },
  {
    id: 'board-overview',
    label: 'Board overview',
    description: 'Column progress',
    size: 'medium',
    section: 'board',
  },
  {
    id: 'board-overview-half',
    label: 'Board overview (compact)',
    description: 'Column progress',
    size: 'half',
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
    id: 'task-progress-medium',
    label: 'Task progress (medium)',
    description: 'Done and pending tasks',
    size: 'medium',
    section: 'tasks',
  },
  {
    id: 'task-progress-half',
    label: 'Task progress (compact)',
    description: 'Done and pending tasks',
    size: 'half',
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
    id: 'recent-tasks-medium',
    label: 'Recent tasks (medium)',
    description: 'Latest task updates',
    size: 'medium',
    section: 'tasks',
  },
  {
    id: 'recent-messages',
    label: 'Recent messages',
    description: 'Latest chat messages',
    size: 'large',
    section: 'messages',
  },
  {
    id: 'recent-messages-medium',
    label: 'Recent messages (medium)',
    description: 'Latest chat messages',
    size: 'medium',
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
