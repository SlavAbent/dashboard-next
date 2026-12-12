'use client';

import { create } from 'zustand';

import type { Column } from '@/entities/column';
import { getNextColumn } from '@/entities/column';
import type {
  CreateFolder,
  TaskFolder,
  UpdateFolderPayload,
} from '@/entities/folder';
import {
  createFolderTask,
  deleteFolder,
  updateFolderDetails,
  updateFolders,
} from '@/entities/folder/api/folderApi';
import type { CreateTask, Task } from '@/entities/task';
import {
  createTask,
  deleteTask,
  updateTask,
} from '@/entities/task/api/taskApi';

type BoardStore = {
  tasks: Task[];
  taskFolders: TaskFolder[];
  columns: Column[];

  closedColumns: string[];

  setBoardData: (
    tasks: Task[],
    columns: Column[],
    folders: TaskFolder[]
  ) => void;

  addTask: (task: CreateTask) => Promise<void>;
  editTask: (
    id: string,
    data: Partial<
      Pick<
        Task,
        | 'text'
        | 'taskFolderId'
        | 'completed'
        | 'startDate'
        | 'endDate'
        | 'priority'
      >
    >
  ) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  removeTask: (id: string) => Promise<void>;

  moveFolder: (id: string, currentColumn: string) => void;
  updateFolder: (id: string, data: UpdateFolderPayload) => void;
  reorderFolder: (id: string, data: UpdateFolderPayload) => Promise<void>;
  addFolder: (folder: CreateFolder) => Promise<TaskFolder>;
  removeFolder: (id: string) => Promise<void>;
  toggleColumn: (columnId: string) => void;
};

const reorderQueues = new Map<string, Promise<void>>();
const reorderVersions = new Map<string, number>();
const persistedFolders = new Map<string, TaskFolder>();
let boardEpoch = 0;

export const useBoardStore = create<BoardStore>((set, get) => ({
  tasks: [],
  taskFolders: [],
  columns: [],
  closedColumns: [],

  addTask: async (task) => {
    const epoch = boardEpoch;
    const createdTask = await createTask(task);

    if (epoch !== boardEpoch) return;

    set((state) => ({
      tasks: [...state.tasks, createdTask],
    }));
  },

  editTask: async (id, data) => {
    const epoch = boardEpoch;
    const updatedTask = await updateTask(id, data);

    if (epoch !== boardEpoch) return;

    set((state) => ({
      tasks: state.tasks.map((task) => (task.id === id ? updatedTask : task)),
    }));
  },

  toggleTask: async (id) => {
    const epoch = boardEpoch;
    const task = get().tasks.find((item) => item.id === id);

    if (!task) return;

    try {
      set((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === id ? { ...item, completed: !item.completed } : item
        ),
      }));

      await updateTask(id, {
        completed: !task.completed,
      });
    } catch (error) {
      if (epoch !== boardEpoch) throw error;
      set((state) => ({
        tasks: state.tasks.map((item) => (item.id === id ? task : item)),
      }));
      throw error;
    }
  },

  removeTask: async (id) => {
    const epoch = boardEpoch;
    await deleteTask(id);

    if (epoch !== boardEpoch) return;

    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== id),
    }));
  },

  setBoardData: (tasks, columns, folders) => {
    boardEpoch += 1;
    set({
      tasks,
      columns,
      taskFolders: folders,
    });
  },

  moveFolder: async (id, currentColumn) => {
    const epoch = boardEpoch;
    const nextColumn = getNextColumn(currentColumn);

    const updatedFolder = await updateFolders(id, { columnId: nextColumn });

    if (epoch !== boardEpoch) return;

    set((state) => ({
      taskFolders: state.taskFolders.map((folder) =>
        folder.id === id ? updatedFolder : folder
      ),
    }));
  },

  updateFolder: async (id, data) => {
    const epoch = boardEpoch;
    const currentFolder = get().taskFolders.find((folder) => folder.id === id);
    const { columnId, ...details } = data;
    let updatedFolder = currentFolder;

    if (Object.values(details).some((value) => value !== undefined)) {
      updatedFolder = await updateFolderDetails(id, details);
    }

    if (columnId && currentFolder?.columnId !== columnId) {
      updatedFolder = await updateFolders(id, { columnId });
    }

    if (!updatedFolder || epoch !== boardEpoch) return;

    set((state) => ({
      taskFolders: state.taskFolders.map((folder) =>
        folder.id === id ? updatedFolder : folder
      ),
    }));
  },

  reorderFolder: async (id, data) => {
    const epoch = boardEpoch;
    const previousFolder = get().taskFolders.find((folder) => folder.id === id);

    if (!previousFolder) return;

    const previousRequest = reorderQueues.get(id);
    const version = (reorderVersions.get(id) ?? 0) + 1;

    if (!reorderQueues.has(id)) {
      persistedFolders.set(id, previousFolder);
    }

    reorderVersions.set(id, version);

    set((state) => ({
      taskFolders: state.taskFolders.map((folder) =>
        folder.id === id ? { ...folder, ...data } : folder
      ),
    }));

    const persistReorder = async () => {
      const updatedFolder = await updateFolderDetails(id, data);
      persistedFolders.set(id, updatedFolder);
    };
    const request = previousRequest
      ? previousRequest.catch(() => undefined).then(persistReorder)
      : persistReorder();

    reorderQueues.set(id, request);

    try {
      await request;
    } catch (error) {
      const persistedFolder = persistedFolders.get(id);

      if (
        epoch === boardEpoch &&
        persistedFolder &&
        reorderVersions.get(id) === version
      ) {
        set((state) => ({
          taskFolders: state.taskFolders.map((folder) =>
            folder.id === id ? persistedFolder : folder
          ),
        }));
      }

      throw error;
    } finally {
      if (reorderQueues.get(id) === request) {
        reorderQueues.delete(id);
        reorderVersions.delete(id);
        persistedFolders.delete(id);
      }
    }
  },

  addFolder: async (folder) => {
    const epoch = boardEpoch;
    const createdFolder = await createFolderTask(folder);

    if (epoch !== boardEpoch) return createdFolder;

    set((state) => ({
      taskFolders: [...state.taskFolders, createdFolder],
    }));

    return createdFolder;
  },

  removeFolder: async (id) => {
    const epoch = boardEpoch;
    await deleteFolder(id);

    if (epoch !== boardEpoch) return;

    set((state) => ({
      taskFolders: state.taskFolders.filter((folder) => folder.id !== id),
      tasks: state.tasks.filter((task) => task.taskFolderId !== id),
    }));
  },

  toggleColumn: (columnId) =>
    set((state) => {
      const isClosed = state.closedColumns.includes(columnId);

      return {
        closedColumns: isClosed
          ? state.closedColumns.filter((id) => id !== columnId)
          : [...state.closedColumns, columnId],
      };
    }),
}));
