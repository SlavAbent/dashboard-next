import type { ReactNode } from 'react';

import type {
  DashboardWidgetId,
  DashboardWidgetSize,
} from '@/features/dashboardWidgets';

export type DashboardWidgetItem = {
  id: DashboardWidgetId;
  size: DashboardWidgetSize;
  content: ReactNode;
};
