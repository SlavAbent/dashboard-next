import { useBoardStore } from '@/entities/board';
import type { Task } from '@/entities/task';
import { useBoardModalStore } from '@/features/boardModal';
import { notifications } from '@/shared/lib/notifications';
import { moveTaskScheduleToDate } from '@/widgets/calendar/lib/calendarTasks';

type UseCalendarTaskActionsOptions = {
  tasks: Task[];
};

export const useCalendarTaskActions = ({
  tasks,
}: UseCalendarTaskActionsOptions) => {
  const editTask = useBoardStore((state) => state.editTask);
  const toggleTask = useBoardStore((state) => state.toggleTask);
  const removeTask = useBoardStore((state) => state.removeTask);
  const removeFolder = useBoardStore((state) => state.removeFolder);
  const openCreateFolder = useBoardModalStore(
    (state) => state.openCreateFolder
  );
  const openCreateTask = useBoardModalStore((state) => state.openCreateTask);
  const openEditTask = useBoardModalStore((state) => state.openEditTask);
  const openEditFolder = useBoardModalStore((state) => state.openEditFolder);

  const moveTaskToDate = async (taskId: string, date: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    try {
      await notifications.task.run('move', () =>
        editTask(task.id, moveTaskScheduleToDate(task, date))
      );
    } catch {
      // The error notification is handled by the notification factory.
    }
  };

  const moveTaskToFolder = async (taskId: string, folderId: string) => {
    try {
      await notifications.task.run('move', () =>
        editTask(taskId, { taskFolderId: folderId })
      );
    } catch {
      // The error notification is handled by the notification factory.
    }
  };

  const toggleCalendarTask = async (taskId: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    try {
      await notifications.task.run(task.completed ? 'reopen' : 'complete', () =>
        toggleTask(taskId)
      );
    } catch {
      // The store has already restored the previous task state.
    }
  };

  const deleteCalendarTask = async (taskId: string) => {
    try {
      await notifications.task.run('delete', () => removeTask(taskId));
    } catch {
      // The error notification is handled by the notification factory.
    }
  };

  const deleteCalendarFolder = async (folderId: string) => {
    try {
      await notifications.folder.run('delete', () => removeFolder(folderId));
    } catch {
      // The error notification is handled by the notification factory.
    }
  };

  return {
    openCreateFolder,
    openCreateTask,
    openEditTask,
    openEditFolder,
    moveTaskToDate,
    moveTaskToFolder,
    toggleCalendarTask,
    deleteCalendarTask,
    deleteCalendarFolder,
  };
};
