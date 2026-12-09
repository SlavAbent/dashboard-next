'use client';

import { tw } from '@dashboard/tailwind';
import { MenuDropdown } from '@dashboard/ui';
import { Index } from '@dashboard/ui';
import { TypographySmall } from '@dashboard/ui';
import { iconSize } from '@dashboard/ui';
import { FiltersIcon } from '@dashboard/ui';
import { PlusIcon } from '@dashboard/ui';
import { SortByIcon } from '@dashboard/ui';
import React from 'react';

import { useFiltersStore } from '@/entities/board/model/filters.store';
import { useBoardStore } from '@/entities/board/model/useData.store';
import { useBoardModalStore } from '@/features/boardModal';
import {
  filterLabels,
  filterOptions,
  sortLabels,
  sortOptions,
} from '@/features/taskFilters/config/filterOptions';

const TaskFilters = () => {
  const {
    activeMenu,
    openMenu,
    closeAll,
    sortBy,
    filterBy,
    setSortBy,
    setFilterBy,
  } = useFiltersStore();

  const taskFolders = useBoardStore((state) => state.taskFolders);
  const openCreateTask = useBoardModalStore((state) => state.openCreateTask);

  const handleAddTask = () => {
    const firstFolder = taskFolders[0];

    if (firstFolder) {
      openCreateTask(firstFolder.id);
    }
  };

  const handleSelect = <T extends string>(
    id: number,
    options: { id: number; value: T }[],
    setter: (value: T) => void
  ) => {
    const selected = options.find((item) => item.id === id);

    if (selected) setter(selected.value);
  };

  const handleOpenChange = (menu: 'sort' | 'filter') => (open: boolean) => {
    if (open) {
      openMenu(menu);
    } else {
      closeAll();
    }
  };

  return (
    <div className="flex items-center gap-4">
      <MenuDropdown
        label={sortLabels[sortBy]}
        icon={<SortByIcon size={iconSize(16)} />}
        open={activeMenu === 'sort'}
        onOpenChange={handleOpenChange('sort')}
        options={sortOptions}
        onSelect={(option) => handleSelect(option.id, sortOptions, setSortBy)}
      />

      <MenuDropdown
        label={filterLabels[filterBy]}
        icon={<FiltersIcon size={iconSize(16)} />}
        open={activeMenu === 'filter'}
        onOpenChange={handleOpenChange('filter')}
        options={filterOptions}
        onSelect={(option) =>
          handleSelect(option.id, filterOptions, setFilterBy)
        }
      />

      <Index orientation="vertical" className="h-[50px] w-px bg-border" />

      <button
        type="button"
        onClick={handleAddTask}
        disabled={taskFolders.length === 0}
        className={tw`
          button
          flex
          h-10
          cursor-pointer
          items-center
          gap-2
          rounded-sm
          border
          border-border
          px-3
          py-1
          disabled:cursor-not-allowed
          disabled:opacity-50
        `}>
        <PlusIcon size={iconSize(16)} />
        <TypographySmall text="Add task" className="!leading-[150%]" />
      </button>
    </div>
  );
};

export default TaskFilters;
