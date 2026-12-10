import type { BoardTemplate } from './board.types.ts';

export const boardTemplate: BoardTemplate = {
  columns: [
    { id: 'planning', title: 'Planning', order: 1, color: '#B1AB1D' },
    { id: 'upcoming', title: 'Upcoming', order: 2, color: '#6884FD' },
    { id: 'completed', title: 'Completed', order: 3, color: '#39C682' },
  ],
  folders: [
    {
      templateId: 'folder-planning-1',
      title: 'Planning',
      columnId: 'upcoming',
      order: 1,
      startDate: null,
      endDate: null,
      priority: 'none',
    },
    {
      templateId: 'folder-upcoming-1',
      title: 'Upcoming',
      columnId: 'upcoming',
      order: 2,
      startDate: null,
      endDate: null,
      priority: 'none',
    },
    {
      templateId: 'folder-completed-1',
      title: 'Completed',
      columnId: 'completed',
      order: 3,
      startDate: null,
      endDate: null,
      priority: 'none',
    },
  ],
  tasks: [],
};
