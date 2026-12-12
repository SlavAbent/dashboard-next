'use client';

import {
  AppMultiSelect,
  Button,
  Drawer,
  DrawerCloseButton,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  NativeSelect,
} from '@dashboard/ui';
import { FiltersIcon } from '@dashboard/ui';
import { XIcon } from 'lucide-react';
import { useState } from 'react';

import { useCalendarStore } from '@/entities/calendar';
import type { Column } from '@/entities/column';
import type { TaskFolder } from '@/entities/folder';
import {
  calendarControlClass,
  calendarSegmentButtonClass,
  calendarSegmentGroupClass,
  calendarSelectClass,
} from '@/shared/lib/calendarControlStyles';
import { priorities } from '@/shared/model/schedule';

type CalendarToolbarProps = {
  columns: Column[];
  folders: TaskFolder[];
  projects?: { id: string; name: string }[];
  selectedProjects?: string[];
  onProjectsChange?: (ids: string[]) => void;
  projectError?: string;
};

export const CalendarToolbar = ({
  columns,
  folders,
  projects,
  selectedProjects = [],
  onProjectsChange,
  projectError,
}: CalendarToolbarProps) => {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const defaultVisibleItems = useCalendarStore(
    (state) => state.defaultVisibleItems
  );
  const showItemsForAllDates = useCalendarStore(
    (state) => state.showItemsForAllDates
  );
  const filters = useCalendarStore((state) => state.filters);
  const setFilters = useCalendarStore((state) => state.setFilters);
  const resetFilters = useCalendarStore((state) => state.resetFilters);
  const activeFilters = [
    filters.priority !== 'all' && {
      label: `Priority: ${filters.priority}`,
      clear: () => setFilters({ priority: 'all' }),
    },
    filters.folderId !== 'all' && {
      label: `Folder: ${folders.find((folder) => folder.id === filters.folderId)?.title ?? 'Selected'}`,
      clear: () => setFilters({ folderId: 'all' }),
    },
    filters.columnId !== 'all' && {
      label: `Section: ${columns.find((column) => column.id === filters.columnId)?.title ?? 'Selected'}`,
      clear: () => setFilters({ columnId: 'all' }),
    },
    filters.hideCompleted && {
      label: 'Hide completed',
      clear: () => setFilters({ hideCompleted: false }),
    },
  ].filter(Boolean);

  return (
    <div className="mb-3 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto pb-1">
      <div className={`${calendarSegmentGroupClass} shrink-0`}>
        {(['tasks', 'folders'] as const).map((items) => (
          <button
            key={items}
            type="button"
            aria-pressed={defaultVisibleItems === items}
            onClick={() => showItemsForAllDates(items)}
            className={`${calendarSegmentButtonClass} capitalize`}>
            {items}
          </button>
        ))}
      </div>

      <Drawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        swipeDirection="right">
        <Button
          type="button"
          variant="outline"
          onClick={() => setFiltersOpen(true)}
          className={`${calendarControlClass} shrink-0 gap-2 px-4`}>
          <FiltersIcon className="size-4" aria-hidden="true" />
          Filters
          {activeFilters.length > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
              {activeFilters.length}
            </span>
          )}
        </Button>
        <DrawerContent>
          <DrawerHeader className="relative pr-14">
            <DrawerTitle>Calendar filters</DrawerTitle>
            <DrawerDescription>
              Choose which items appear in the calendar.
            </DrawerDescription>
            <DrawerCloseButton />
          </DrawerHeader>
          <div className="flex flex-col gap-5 overflow-y-auto p-6">
            {projects && (
              <div className="flex flex-col gap-2 text-sm font-medium">
                <span>Projects</span>
                <AppMultiSelect
                  ariaLabel="Projects"
                  value={selectedProjects}
                  onChange={(ids) => onProjectsChange?.(ids)}
                  options={projects.map((project) => ({
                    value: project.id,
                    label: project.name,
                  }))}
                  placeholder="Select projects"
                  clearLabel="Очистить все"
                  className="h-10 rounded-md bg-background pr-2.5 pl-3 text-sm"
                />
                {projectError && (
                  <p role="alert" className="text-destructive">
                    {projectError}
                  </p>
                )}
              </div>
            )}
            <label className="flex flex-col gap-2 text-sm font-medium">
              Priority
              <NativeSelect
                aria-label="Filter by priority"
                value={filters.priority}
                onChange={(event) =>
                  setFilters({
                    priority: event.target.value as typeof filters.priority,
                  })
                }
                className={calendarSelectClass}
                containerClassName="w-full">
                <option value="all">All priorities</option>
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Folder
              <NativeSelect
                aria-label="Filter by folder"
                value={filters.folderId}
                onChange={(event) =>
                  setFilters({ folderId: event.target.value })
                }
                className={calendarSelectClass}
                containerClassName="w-full">
                <option value="all">All folders</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Section
              <NativeSelect
                aria-label="Filter by section"
                value={filters.columnId}
                onChange={(event) =>
                  setFilters({ columnId: event.target.value })
                }
                className={calendarSelectClass}
                containerClassName="w-full">
                <option value="all">All sections</option>
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={filters.hideCompleted}
                onChange={(event) =>
                  setFilters({ hideCompleted: event.target.checked })
                }
                className="size-4 accent-primary"
              />
              Hide completed tasks
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetFilters();
                onProjectsChange?.([]);
              }}
              className={`${calendarControlClass} w-full`}>
              Reset filters
            </Button>
          </div>
        </DrawerContent>
      </Drawer>

      {activeFilters.map(
        (filter) =>
          filter && (
            <button
              key={filter.label}
              type="button"
              onClick={filter.clear}
              className="flex h-10 shrink-0 items-center gap-2 rounded-md border border-input px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              {filter.label}
              <XIcon className="size-3" aria-hidden="true" />
              <span className="sr-only">Clear filter</span>
            </button>
          )
      )}
    </div>
  );
};
