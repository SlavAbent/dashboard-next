'use client';

import { useLayoutEffect } from 'react';

import { useBoardStore } from '@/entities/board';
import type { BoardSnapshot } from '@/entities/board/api/getBoard';

export const DashboardBoardSync = ({
  tasks,
  columns,
  folders,
}: BoardSnapshot) => {
  const setBoardData = useBoardStore((state) => state.setBoardData);
  useLayoutEffect(() => {
    setBoardData(tasks, columns, folders);
  }, [tasks, columns, folders, setBoardData]);
  return null;
};
