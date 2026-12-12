import type { BoardTask } from '@/entities/task';
import type { Schedule } from '@/shared/model/schedule';

export type TaskFolder = Schedule & {
  id: string;
  columnId: string;
  title: string;
  order: number;
  createdAt?: string | null;
  createdAtEstimated?: boolean;
};

export type CreateFolder = Omit<
  TaskFolder,
  'id' | 'createdAt' | 'createdAtEstimated'
>;
export type UpdateFolderPayload = {
  title?: string;
  columnId?: string;
  order?: number;
  startDate?: string | null;
  endDate?: string | null;
  priority?: TaskFolder['priority'];
};

export type BoardFolder = TaskFolder & {
  tasks: BoardTask[];
};
