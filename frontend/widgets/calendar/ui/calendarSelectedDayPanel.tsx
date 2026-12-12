'use client';

import { Button } from '@dashboard/ui';
import { format } from 'date-fns';
import { PlusIcon } from 'lucide-react';

import { useCalendarStore } from '@/entities/calendar';
import type { TaskFolder } from '@/entities/folder';
import type { Task } from '@/entities/task';
import { calendarControlClass } from '@/shared/lib/calendarControlStyles';
import { CalendarFolderItem } from '@/widgets/calendar/ui/calendarFolderItem';
import { CalendarTaskItem } from '@/widgets/calendar/ui/calendarTaskItem';

type CalendarSelectedDayPanelProps = {
  date: Date;
  tasks: Task[];
  folders: TaskFolder[];
  onCreateFolder: (date: string) => void;
  onCreateTask: (date: string, folderId?: string) => void;
  onEditTask: (taskId: string) => void;
  onEditFolder: (folderId: string, columnId: string) => void;
  onMoveTaskToFolder: (taskId: string, folderId: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteFolder: (folderId: string) => void;
};

export const CalendarSelectedDayPanel = ({
  date,
  tasks,
  folders,
  onCreateFolder,
  onCreateTask,
  onEditTask,
  onEditFolder,
  onMoveTaskToFolder,
  onToggleTask,
  onDeleteTask,
  onDeleteFolder,
}: CalendarSelectedDayPanelProps) => {
  const dateKey = format(date, 'yyyy-MM-dd');
  const defaultVisibleItems = useCalendarStore(
    (state) => state.defaultVisibleItems
  );
  const visibleItems = defaultVisibleItems;
  const visibleCount = visibleItems === 'tasks' ? tasks.length : folders.length;

  return (
    <aside className="hidden min-h-0 flex-col overflow-hidden rounded-xl border bg-card xl:flex">
      <header className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            {format(date, 'EEEE')}
          </p>
          <h2 className="mt-1 truncate text-lg font-semibold">
            {format(date, 'd MMMM yyyy')}
          </h2>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Add ${visibleItems === 'tasks' ? 'task' : 'folder'} for ${dateKey}`}
          onClick={() =>
            visibleItems === 'tasks'
              ? onCreateTask(dateKey)
              : onCreateFolder(dateKey)
          }
          className={`${calendarControlClass} size-10 bg-background`}>
          <PlusIcon aria-hidden="true" />
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {visibleCount > 0 ? (
          visibleItems === 'tasks' ? (
            tasks.map((task) => (
              <CalendarTaskItem
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggle={onToggleTask}
                onDelete={onDeleteTask}
              />
            ))
          ) : (
            folders.map((folder) => (
              <CalendarFolderItem
                key={folder.id}
                folder={folder}
                onEdit={onEditFolder}
                onDelete={onDeleteFolder}
                onCreateTask={(folderId) => onCreateTask(dateKey, folderId)}
                onMoveTask={onMoveTaskToFolder}
              />
            ))
          )
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <p className="font-medium">Nothing planned for this day</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {visibleItems === 'tasks'
                ? 'Add a task or move one here.'
                : 'Add a folder to the calendar.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                visibleItems === 'tasks'
                  ? onCreateTask(dateKey)
                  : onCreateFolder(dateKey)
              }
              className="mt-4 gap-2">
              <PlusIcon className="size-4" aria-hidden="true" />
              Add {visibleItems === 'tasks' ? 'task' : 'folder'}
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
};
