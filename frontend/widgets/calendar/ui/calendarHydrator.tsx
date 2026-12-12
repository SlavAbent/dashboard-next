'use client';

import { format } from 'date-fns';

import { useCalendarStore } from '@/entities/calendar';
import type { Column } from '@/entities/column';
import type { TaskFolder } from '@/entities/folder';
import type { Task } from '@/entities/task';
import { BoardModals } from '@/features/boardModal';
import { useCalendarBoardData } from '@/widgets/calendar/model/useCalendarBoardData';
import { useCalendarTaskActions } from '@/widgets/calendar/model/useCalendarTaskActions';
import { CalendarAgenda } from '@/widgets/calendar/ui/calendarAgenda';
import { CalendarSelectedDayPanel } from '@/widgets/calendar/ui/calendarSelectedDayPanel';
import { CalendarToolbar } from '@/widgets/calendar/ui/calendarToolbar';
import { MonthCalendarGrid } from '@/widgets/calendar/ui/monthCalendarGrid';

type CalendarHydratorProps = {
  tasks: Task[];
  columns: Column[];
  folders: TaskFolder[];
};

export const CalendarHydrator = ({
  tasks,
  columns,
  folders,
}: CalendarHydratorProps) => {
  const {
    currentMonth,
    selectedDate,
    viewMode,
    storeTasks,
    storeFolders,
    storeColumns,
    tasksByDate,
    foldersByDate,
  } = useCalendarBoardData({ tasks, columns, folders });
  const setSelectedDate = useCalendarStore((state) => state.setSelectedDate);
  const actions = useCalendarTaskActions({
    tasks: storeTasks,
  });

  return (
    <div className="flex h-full min-h-0 flex-col p-3 sm:p-4 md:p-6">
      <CalendarToolbar columns={storeColumns} folders={storeFolders} />
      <CalendarAgenda
        currentDate={currentMonth}
        selectedDate={selectedDate}
        viewMode={viewMode}
        tasksByDate={tasksByDate}
        foldersByDate={foldersByDate}
        onSelectDate={setSelectedDate}
        onCreateFolder={(date) => actions.openCreateFolder('planning', date)}
        onCreateTask={(date, folderId) =>
          actions.openCreateTask(folderId, date)
        }
        onEditTask={actions.openEditTask}
        onEditFolder={actions.openEditFolder}
        onMoveTaskToFolder={(taskId, folderId) =>
          void actions.moveTaskToFolder(taskId, folderId)
        }
        onToggleTask={(taskId) => void actions.toggleCalendarTask(taskId)}
        onDeleteTask={(taskId) => void actions.deleteCalendarTask(taskId)}
      />
      <div
        className={`hidden min-h-0 flex-1 gap-4 xl:grid ${
          viewMode === 'month'
            ? 'xl:grid-cols-[minmax(0,1fr)_20rem]'
            : 'xl:grid-cols-1'
        }`}>
        <div className="min-h-0 min-w-0 overflow-auto">
          <div className="flex min-h-full min-w-[56rem]">
            <MonthCalendarGrid
              currentMonth={currentMonth}
              viewMode={viewMode}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              tasksByDate={tasksByDate}
              foldersByDate={foldersByDate}
              onCreateTask={(date, folderId) =>
                actions.openCreateTask(folderId, date)
              }
              onEditTask={actions.openEditTask}
              onEditFolder={(folderId, columnId) =>
                actions.openEditFolder(folderId, columnId)
              }
              onMoveTaskToDate={(taskId, date) =>
                void actions.moveTaskToDate(taskId, date)
              }
              onMoveTaskToFolder={(taskId, folderId) =>
                void actions.moveTaskToFolder(taskId, folderId)
              }
              onToggleTask={(taskId) => void actions.toggleCalendarTask(taskId)}
              onDeleteTask={(taskId) => void actions.deleteCalendarTask(taskId)}
            />
          </div>
        </div>
        {viewMode === 'month' && (
          <CalendarSelectedDayPanel
            date={selectedDate}
            tasks={tasksByDate.get(format(selectedDate, 'yyyy-MM-dd')) ?? []}
            folders={
              foldersByDate.get(format(selectedDate, 'yyyy-MM-dd')) ?? []
            }
            onCreateFolder={(date) =>
              actions.openCreateFolder('planning', date)
            }
            onCreateTask={(date, folderId) =>
              actions.openCreateTask(folderId, date)
            }
            onEditTask={actions.openEditTask}
            onEditFolder={actions.openEditFolder}
            onMoveTaskToFolder={(taskId, folderId) =>
              void actions.moveTaskToFolder(taskId, folderId)
            }
            onToggleTask={(taskId) => void actions.toggleCalendarTask(taskId)}
            onDeleteTask={(taskId) => void actions.deleteCalendarTask(taskId)}
          />
        )}
      </div>
      <BoardModals defaultNewFolderColumnId="planning" />
    </div>
  );
};
