'use client';

import { tw } from '@dashboard/tailwind';
import { TypographySmall } from '@dashboard/ui';
import { iconSize } from '@dashboard/ui';
import { PlusIcon } from '@dashboard/ui';
import React from 'react';

import type { Task } from '@/entities/task';
import { useBoardModalStore } from '@/features/boardModal';
import FolderTaskItem from '@/features/folderTask/ui/folderTaskItem';

type FolderTaskListProps = {
  folderId: string;
  tasks: Task[];
};

const FolderTaskList = ({ folderId, tasks }: FolderTaskListProps) => {
  const onAddTask = useBoardModalStore((state) => state.openCreateTask);
  const onEditTask = useBoardModalStore((state) => state.openEditTask);

  return (
    <div className="flex flex-col gap-1 border-t border-border px-5 pt-3 pb-4">
      <div className="flex flex-col gap-1">
        {tasks.length === 0 ? (
          <TypographySmall text="No tasks found." />
        ) : (
          tasks.map((task) => (
            <FolderTaskItem
              key={String(task.id)}
              task={task}
              onEdit={() => onEditTask(task.id)}
            />
          ))
        )}
      </div>
      <button
        type="button"
        onClick={() => onAddTask(folderId)}
        className={tw`
          mt-2
          flex
          !h-[32px]
          w-full
          cursor-pointer
          items-center
          justify-center
          gap-2
          rounded-sm
          bg-secondary
          text-secondary-foreground
        `}>
        <PlusIcon size={iconSize(14)} className="text-muted-foreground" />
        <TypographySmall text="Add task" className="text-muted-foreground" />
      </button>
    </div>
  );
};

export default FolderTaskList;
