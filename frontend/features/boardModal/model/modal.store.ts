'use client';

import { create } from 'zustand';

import { ModalStore } from '@/features/boardModal/types/modal.types';

const initialState = {
  isOpen: false,
  mode: null as ModalStore['mode'],
  selectedColumnId: null,
  initialTaskDate: null,
  initialFolderDate: null,
  editingFolderId: null,
  editingTaskId: null,
};

export const useBoardModalStore = create<ModalStore>((set) => ({
  ...initialState,

  openCreateFolder: (columnId, initialDate) =>
    set({
      isOpen: true,
      mode: 'create-folder',
      selectedColumnId: columnId,
      initialTaskDate: null,
      initialFolderDate: initialDate ?? null,
      editingFolderId: null,
      editingTaskId: null,
    }),

  openEditFolder: (folderId, columnId) =>
    set({
      isOpen: true,
      mode: 'edit-folder',
      selectedColumnId: columnId,
      initialTaskDate: null,
      initialFolderDate: null,
      editingFolderId: folderId,
      editingTaskId: null,
    }),

  openCreateTask: (folderId, initialDate) =>
    set({
      isOpen: true,
      mode: 'create-task',
      editingFolderId: folderId ?? null,
      editingTaskId: null,
      selectedColumnId: null,
      initialTaskDate: initialDate ?? null,
      initialFolderDate: null,
    }),

  openEditTask: (taskId) =>
    set({
      isOpen: true,
      mode: 'edit-task',
      editingTaskId: taskId,
      editingFolderId: null,
      selectedColumnId: null,
      initialTaskDate: null,
      initialFolderDate: null,
    }),

  closeModal: () => set((state) => ({ ...initialState, mode: state.mode })),
}));
