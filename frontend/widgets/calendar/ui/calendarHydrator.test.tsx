import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { useBoardStore } from '@/entities/board';
import { useCalendarStore } from '@/entities/calendar';
import { CalendarHydrator } from '@/widgets/calendar/ui/calendarHydrator';

jest.mock('@/widgets/calendar/ui/calendarToolbar', () => ({
  CalendarToolbar: ({
    onProjectsChange,
  }: {
    onProjectsChange: (ids: string[]) => void;
  }) => (
    <button onClick={() => onProjectsChange(['p1', 'p2'])}>
      Choose projects
    </button>
  ),
}));
jest.mock('@/widgets/calendar/ui/calendarAgenda', () => ({
  CalendarAgenda: () => null,
}));
jest.mock('@/widgets/calendar/ui/calendarSelectedDayPanel', () => ({
  CalendarSelectedDayPanel: () => null,
}));
jest.mock('@/widgets/calendar/ui/monthCalendarGrid', () => ({
  MonthCalendarGrid: ({
    tasksByDate,
    foldersByDate,
  }: {
    tasksByDate: Map<string, unknown[]>;
    foldersByDate: Map<string, unknown[]>;
  }) => (
    <output>
      {tasksByDate.get('2026-12-12')?.length ?? 0} tasks,{' '}
      {foldersByDate.get('2026-12-12')?.length ?? 0} folders
    </output>
  ),
}));
jest.mock('@/widgets/calendar/ui/calendarTaskItem', () => ({
  CalendarTaskItem: ({ task }: { task: { text: string } }) => (
    <div>{task.text}</div>
  ),
}));
jest.mock('@/widgets/calendar/ui/calendarFolderItem', () => ({
  CalendarFolderItem: ({ folder }: { folder: { title: string } }) => (
    <div>{folder.title}</div>
  ),
}));
jest.mock('@/features/boardModal', () => ({
  BoardModals: () => null,
  useBoardModalStore: (selector: (state: object) => unknown) => selector({}),
}));

it('shows dated tasks and folders from both selected project boards', async () => {
  const base = { tasks: [], folders: [], columns: [] };
  const schedule = {
    startDate: '2026-12-12',
    endDate: '2026-12-12',
    priority: 'none',
  };
  const boards = ['p1', 'p2'].map((id) => ({
    columns: [],
    folders: [
      {
        id: `folder-${id}`,
        columnId: 'planning',
        title: id,
        order: 0,
        ...schedule,
      },
    ],
    tasks: [
      {
        id: `task-${id}`,
        taskFolderId: `folder-${id}`,
        text: id,
        tags: [],
        completed: false,
        order: 0,
        createdAt: '',
        ...schedule,
      },
    ],
  }));
  useBoardStore.getState().setBoardData([], [], []);
  useCalendarStore.getState().resetFilters();
  const previousFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true,
    json: async () =>
      url === '/api/v1/projects'
        ? []
        : url === '/api/v1/board'
          ? base
          : String(url).includes('/p1/')
            ? boards[0]
            : boards[1],
  })) as jest.Mock;
  try {
    render(<CalendarHydrator {...base} allowProjectSelection />);
    fireEvent.click(screen.getByText('Choose projects'));
    await waitFor(() =>
      expect(screen.getByText('2 tasks, 2 folders')).toBeInTheDocument()
    );
  } finally {
    global.fetch = previousFetch;
  }
});

it('hides the three named folders from the common board but retains project folders with the same names', async () => {
  const date = '2026-12-12';
  const folder = (id: string, title: string) => ({
    id,
    title,
    columnId: 'planning',
    order: 0,
    startDate: date,
    endDate: date,
    priority: 'none' as const,
  });
  const base = {
    tasks: [],
    columns: [],
    folders: ['Planning', 'Upcoming', 'Completed'].map((name) =>
      folder(`base-${name}`, name)
    ),
  };
  const board = {
    tasks: [],
    columns: [],
    folders: [folder('project-planning', 'Planning')],
  };
  const previousFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true,
    json: async () =>
      url === '/api/v1/projects'
        ? []
        : url === '/api/v1/board'
          ? base
          : String(url).includes('/p1/')
            ? board
            : { tasks: [], columns: [], folders: [] },
  })) as jest.Mock;
  useCalendarStore.getState().resetFilters();
  try {
    render(<CalendarHydrator {...base} allowProjectSelection />);
    fireEvent.click(screen.getByText('Choose projects'));
    await waitFor(() =>
      expect(screen.getByText('0 tasks, 1 folders')).toBeInTheDocument()
    );
  } finally {
    global.fetch = previousFetch;
  }
});

it('shows project tasks and folders without dates on their creation day', async () => {
  const base = { tasks: [], folders: [], columns: [] };
  const board = {
    columns: [],
    folders: [
      {
        id: 'folder',
        columnId: 'planning',
        title: 'Unscheduled folder',
        order: 0,
        startDate: null,
        endDate: null,
        priority: 'none',
        createdAt: '2026-12-12T12:00:00.000Z',
      },
    ],
    tasks: [
      {
        id: 'task',
        taskFolderId: 'folder',
        text: 'Unscheduled task',
        tags: [],
        completed: false,
        order: 0,
        createdAt: '2026-12-12T12:00:00.000Z',
        startDate: null,
        endDate: null,
        priority: 'none',
      },
    ],
  };
  useBoardStore.getState().setBoardData([], [], []);
  useCalendarStore.getState().resetFilters();
  const previousFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true,
    json: async () =>
      url === '/api/v1/projects'
        ? []
        : url === '/api/v1/board'
          ? base
          : String(url).includes('/p2/')
            ? {
                ...board,
                folders: [{ ...board.folders[0], id: 'folder-2' }],
                tasks: [
                  { ...board.tasks[0], id: 'task-2', taskFolderId: 'folder-2' },
                ],
              }
            : board,
  })) as jest.Mock;
  try {
    render(<CalendarHydrator {...base} allowProjectSelection />);
    fireEvent.click(screen.getByText('Choose projects'));
    await waitFor(() =>
      expect(screen.getByText('2 tasks, 2 folders')).toBeInTheDocument()
    );
  } finally {
    global.fetch = previousFetch;
  }
});
