import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import type { Column } from '@/entities/column';
import type { TaskFolder } from '@/entities/folder';
import type { Task } from '@/entities/task';

export type BoardSnapshot = {
  columns: Column[];
  folders: TaskFolder[];
  tasks: Task[];
};

export const getBoard = cache(
  async (projectId?: string): Promise<BoardSnapshot> => {
    const cookieStore = await cookies();
    const selectedProjectId =
      projectId ?? cookieStore.get('dashboard_project')?.value;
    if (!selectedProjectId) return { columns: [], folders: [], tasks: [] };
    const port = process.env.PORT ?? '3000';
    const origin =
      process.env.BACKEND_INTERNAL_URL ??
      process.env.APP_ORIGIN ??
      `http://localhost:${port}`;
    const endpoint = `/api/v1/projects/${encodeURIComponent(selectedProjectId)}/board`;
    const response = await fetch(`${origin}${endpoint}`, {
      headers: { cookie: cookieStore.toString() },
      cache: 'no-store',
    });

    if (response.status === 404 && !projectId)
      return { columns: [], folders: [], tasks: [] };
    if (response.status === 404) notFound();
    if (!response.ok)
      throw new Error(`Failed to fetch board: ${response.status}`);
    return response.json();
  }
);
