'use client';

import { Button } from '@dashboard/ui';
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { PlusIcon } from 'lucide-react';

import { useCalendarStore } from '@/entities/calendar';
import type { TaskFolder } from '@/entities/folder';
import type { Task } from '@/entities/task';
import { calendarControlClass } from '@/shared/lib/calendarControlStyles';
import { CalendarFolderItem } from '@/widgets/calendar/ui/calendarFolderItem';
import { CalendarTaskItem } from '@/widgets/calendar/ui/calendarTaskItem';

type CalendarAgendaProps = {
  currentDate: Date;
  selectedDate: Date;
  viewMode: 'month' | 'week' | 'day';
  tasksByDate: Map<string, Task[]>;
  foldersByDate: Map<string, TaskFolder[]>;
  onSelectDate: (date: Date) => void;
  onCreateFolder: (date: string) => void;
  onCreateTask: (date: string, folderId?: string) => void;
  onEditTask: (taskId: string) => void;
  onEditFolder: (folderId: string, columnId: string) => void;
  onMoveTaskToFolder: (taskId: string, folderId: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteFolder: (folderId: string) => void;
};

export const CalendarAgenda = ({
  currentDate,
  selectedDate,
  viewMode,
  tasksByDate,
  foldersByDate,
  onSelectDate,
  onCreateFolder,
  onCreateTask,
  onEditTask,
  onEditFolder,
  onMoveTaskToFolder,
  onToggleTask,
  onDeleteTask,
  onDeleteFolder,
}: CalendarAgendaProps) => {
  const defaultVisibleItems = useCalendarStore(
    (state) => state.defaultVisibleItems
  );
  const days =
    viewMode === 'day'
      ? [currentDate]
      : viewMode === 'week'
        ? Array.from({ length: 7 }, (_, index) =>
            addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), index)
          )
        : eachDayOfInterval({
            start: startOfMonth(currentDate),
            end: endOfMonth(currentDate),
          });
  const visibleDays = days.filter((date) => {
    if (viewMode !== 'month') return true;
    const key = format(date, 'yyyy-MM-dd');
    return (
      (tasksByDate.get(key)?.length ?? 0) > 0 ||
      (foldersByDate.get(key)?.length ?? 0) > 0
    );
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-4 xl:hidden">
      {visibleDays.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
          <div>
            <p className="font-medium">Nothing scheduled</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a {defaultVisibleItems === 'tasks' ? 'task' : 'folder'} to
              start planning this period.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              defaultVisibleItems === 'tasks'
                ? onCreateTask(format(selectedDate, 'yyyy-MM-dd'))
                : onCreateFolder(format(selectedDate, 'yyyy-MM-dd'))
            }
            className="gap-2">
            <PlusIcon className="size-4" aria-hidden="true" />
            Add {defaultVisibleItems === 'tasks' ? 'task' : 'folder'}
          </Button>
        </div>
      ) : (
        visibleDays.map((date) => {
          const dateKey = format(date, 'yyyy-MM-dd');
          const tasks = tasksByDate.get(dateKey) ?? [];
          const folders = foldersByDate.get(dateKey) ?? [];
          const visibleItems = defaultVisibleItems;
          const activeItems = visibleItems === 'tasks' ? tasks : folders;
          const isSelected = format(selectedDate, 'yyyy-MM-dd') === dateKey;

          return (
            <section
              key={dateKey}
              className={`rounded-xl border bg-card p-3 ${isSelected ? 'border-primary/60 ring-1 ring-primary/20' : ''}`}>
              <div className="mb-3 flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectDate(date)}
                  className="min-w-0 flex-1 text-left">
                  <span className="block text-xs font-medium text-muted-foreground uppercase">
                    {format(date, 'EEEE')}
                  </span>
                  <span className="block text-base font-semibold">
                    {format(date, 'd MMMM')}
                  </span>
                </button>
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
              </div>
              {activeItems.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {visibleItems === 'tasks'
                    ? tasks.map((task) => (
                        <CalendarTaskItem
                          key={task.id}
                          task={task}
                          onEdit={onEditTask}
                          onToggle={onToggleTask}
                          onDelete={onDeleteTask}
                          draggable={false}
                        />
                      ))
                    : folders.map((folder) => (
                        <CalendarFolderItem
                          key={folder.id}
                          folder={folder}
                          onEdit={onEditFolder}
                          onDelete={onDeleteFolder}
                          onCreateTask={(folderId) =>
                            onCreateTask(dateKey, folderId)
                          }
                          onMoveTask={onMoveTaskToFolder}
                        />
                      ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    visibleItems === 'tasks'
                      ? onCreateTask(dateKey)
                      : onCreateFolder(dateKey)
                  }
                  className="w-full rounded-lg border border-dashed px-3 py-4 text-left text-sm text-muted-foreground hover:bg-muted/50">
                  No {visibleItems} scheduled. Add one.
                </button>
              )}
            </section>
          );
        })
      )}
    </div>
  );
};
