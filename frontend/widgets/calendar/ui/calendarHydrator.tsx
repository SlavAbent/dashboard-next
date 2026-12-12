'use client';

import { format } from 'date-fns';
import { useEffect, useState } from 'react';

import { useCalendarStore } from '@/entities/calendar';
import type { Column } from '@/entities/column';
import type { TaskFolder } from '@/entities/folder';
import type { Task } from '@/entities/task';
import { BoardModals } from '@/features/boardModal';
import { setCalendarProjectItems } from '@/shared/api/request';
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
  allowProjectSelection?: boolean;
};

const hiddenDefaultFolders = (folders: TaskFolder[]) =>
  new Set(
    folders
      .filter((folder) =>
        ['Planning', 'Upcoming', 'Completed'].includes(folder.title)
      )
      .map((folder) => folder.id)
  );

export const CalendarHydrator = ({
  tasks,
  columns,
  folders,
  allowProjectSelection = false,
}: CalendarHydratorProps) => {
  const [projects, setProjects] = useState<
    { id: string; name: string; archivedAt: string | null; isOwner: boolean }[]
  >([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [projectError, setProjectError] = useState('');
  const [snapshot, setSnapshot] = useState({ tasks, columns, folders });
  const [hiddenFolderIds, setHiddenFolderIds] = useState(() =>
    allowProjectSelection ? hiddenDefaultFolders(folders) : new Set<string>()
  );
  useEffect(() => {
    if (!allowProjectSelection) return;
    let active = true;
    fetch('/api/v1/projects', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        if (active)
          setProjects(
            data.filter(
              (project: { archivedAt: string | null; isOwner: boolean }) =>
                !project.archivedAt && project.isOwner
            )
          );
      })
      .catch(() => {
        if (active) setProjectError('Не удалось загрузить проекты');
      });
    return () => {
      active = false;
      setCalendarProjectItems([]);
    };
  }, [allowProjectSelection]);

  useEffect(() => {
    if (!allowProjectSelection) return;
    const controller = new AbortController();
    const urls = [
      '/api/v1/board',
      ...selectedProjects.map(
        (id) => `/api/v1/projects/${encodeURIComponent(id)}/board`
      ),
    ];
    Promise.all(
      urls.map(async (url) => {
        const response = await fetch(url, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        return response.json() as Promise<{
          tasks: Task[];
          folders: TaskFolder[];
          columns: Column[];
        }>;
      })
    )
      .then(([base, ...boards]) => {
        if (controller.signal.aborted) return;
        const items: Array<[string, string]> = [];
        boards.forEach((board, index) => {
          [...board.tasks, ...board.folders].forEach((item) =>
            items.push([item.id, selectedProjects[index]])
          );
        });
        setCalendarProjectItems(items);
        setHiddenFolderIds(hiddenDefaultFolders(base.folders));
        setSnapshot({
          tasks: [...base.tasks, ...boards.flatMap((board) => board.tasks)],
          folders: [
            ...base.folders,
            ...boards.flatMap((board) => board.folders),
          ],
          columns: base.columns,
        });
        setProjectError('');
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setProjectError('Не удалось загрузить данные проектов');
      });
    return () => controller.abort();
  }, [allowProjectSelection, selectedProjects]);
  const {
    currentMonth,
    selectedDate,
    viewMode,
    storeTasks,
    storeFolders,
    storeColumns,
    tasksByDate,
    foldersByDate,
  } = useCalendarBoardData({ ...snapshot, hiddenFolderIds });
  const setSelectedDate = useCalendarStore((state) => state.setSelectedDate);
  const actions = useCalendarTaskActions({
    tasks: storeTasks,
  });

  return (
    <div className="flex h-full min-h-0 flex-col p-3 sm:p-4 md:p-6">
      <CalendarToolbar
        columns={storeColumns}
        folders={storeFolders}
        projects={allowProjectSelection ? projects : undefined}
        selectedProjects={selectedProjects}
        onProjectsChange={setSelectedProjects}
        projectError={projectError}
      />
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
        onDeleteFolder={(folderId) =>
          void actions.deleteCalendarFolder(folderId)
        }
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
              onDeleteFolder={(folderId) =>
                void actions.deleteCalendarFolder(folderId)
              }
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
            onDeleteFolder={(folderId) =>
              void actions.deleteCalendarFolder(folderId)
            }
          />
        )}
      </div>
      <BoardModals defaultNewFolderColumnId="planning" />
    </div>
  );
};
