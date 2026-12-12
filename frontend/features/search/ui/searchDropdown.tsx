import { tw } from '@dashboard/tailwind';
import { TypographySmall } from '@dashboard/ui';
import cn from 'clsx';
import { usePathname } from 'next/navigation';
import React, { useMemo } from 'react';

import { useBoardStore } from '@/entities/board';
import { SearchFolder } from '@/features/search/ui/searchFolder';

type SearchDropdownProps = {
  search: string;
};

export const SearchDropdown = ({ search }: SearchDropdownProps) => {
  const tasks = useBoardStore((state) => state.tasks);
  const folders = useBoardStore((state) => state.taskFolders);
  const pathname = usePathname();
  const projectId = pathname.match(/^\/projects\/([^/]+)\//)?.[1];
  const tasksPath = projectId ? `/projects/${projectId}/tasks` : '/tasks';

  const resultDataSearch = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return {
        tasks: [],
        folders: [],
      };
    }

    return {
      folders: folders.filter((folder) =>
        folder.title.toLowerCase().includes(query)
      ),
      tasks: tasks.filter((task) => task.text.toLowerCase().includes(query)),
    };
  }, [search, tasks, folders]);

  return (
    <div
      className={cn(
        tw`
          absolute
          top-full
          z-50
          mt-2
          flex
          w-full
          max-w-[420px]
          flex-col
          gap-4
          rounded-md
          border
          bg-background
          p-4
          shadow-lg
          transition-all
          duration-200
        `
      )}>
      <SearchFolder
        title="Folders"
        highlight="folder"
        resultData={resultDataSearch.folders}
        getId={(folder) => folder.id}
        getLabel={(folder) => folder.title}
        getHref={(id) => `${tasksPath}?folderId=${encodeURIComponent(id)}`}
      />
      <SearchFolder
        title="Tasks"
        highlight="task"
        resultData={resultDataSearch.tasks}
        getId={(task) => task.id}
        getLabel={(task) => task.text}
        getHref={(id) => `${tasksPath}?taskId=${encodeURIComponent(id)}`}
      />

      {resultDataSearch.folders.length === 0 &&
        resultDataSearch.tasks.length === 0 && (
          <TypographySmall text="Nothing found" />
        )}
    </div>
  );
};
