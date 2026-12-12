'use client';

import { CreateRoomDropdown } from '@dashboard/chat';
import { tw } from '@dashboard/tailwind';
import { Button, TypographyH3 } from '@dashboard/ui';
import cn from 'clsx';
import { Plus } from 'lucide-react';
import { usePathname } from 'next/navigation';
import React from 'react';

import { useAsideStore } from '@/entities/aside/model/aside.store';
import type { BoardViewMode } from '@/entities/board';
import { useViewStore } from '@/entities/board/model/list.store';
import type { NavigationMenuItem } from '@/entities/navigation';
import {
  CalendarNavigationControls,
  CalendarPeriodLabel,
} from '@/features/calendarNavigation';
import {
  AddWidgetsButton,
  DashboardLockButton,
} from '@/features/dashboardWidgets';
import { TaskFilters } from '@/features/taskFilters';
import { formatedTitle } from '@/shared/config/formattedTitle';
import { RouteKey, routeToKeyMap } from '@/shared/config/routeMapping';
import {
  FilterType,
  SubHeaderCreateType,
} from '@/widgets/subHeader/types/subHeader.types';
import View from '@/widgets/subHeader/ui/view';

const SubHeaderCreate = ({ navigation }: SubHeaderCreateType) => {
  const pathname = usePathname();
  const toggleNavigation = useAsideStore((state) => state.toggle);

  const setView = useViewStore((state) => state.setView);
  const activeFilterId = useViewStore((state) => state.activeFilterId);
  const setActiveFilterId = useViewStore((state) => state.setActiveFilterId);

  const projectPage = pathname.match(
    /^\/projects\/[^/]+\/(tasks|calendar|chat)$/
  )?.[1];
  const pageKey =
    projectPage === 'tasks' ||
    projectPage === 'calendar' ||
    projectPage === 'chat'
      ? projectPage
      : routeToKeyMap[pathname];
  const currentPage = navigation.menu.find((item: NavigationMenuItem) => {
    return item.slug === pageKey;
  });

  const hasFilters = currentPage?.subheader?.filters;
  const hasGrid = currentPage?.subheader?.grid;
  const views = currentPage?.subheader?.view ?? [];

  const title = currentPage?.name?.trim() || formatedTitle(pageKey ?? '');
  const showProfileDropdown =
    pageKey === RouteKey.HOME || pageKey === RouteKey.DASHBOARD;
  const showCalendarNavigation = pageKey === RouteKey.CALENDAR;
  const showAddWidgets = pageKey === RouteKey.DASHBOARD;
  const showChatRoomCreate = pageKey === RouteKey.CHAT && !projectPage;

  const handleFilterClick = (id: string, name: BoardViewMode) => {
    setActiveFilterId(id);
    setView(name);
  };

  return (
    <div
      className={tw`
      border-bottom
      flex
      min-h-14
      min-w-0
      flex-wrap
      items-center
      gap-2
      px-3
      py-2
      sm:px-4
      md:min-h-[69px]
      md:flex-nowrap
      md:px-8
      md:py-0
    `}>
      {pageKey !== RouteKey.CHAT && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle navigation"
          onClick={toggleNavigation}
          className="size-11 shrink-0 lg:hidden">
          <span className="flex flex-col gap-1" aria-hidden="true">
            <span className="h-0.5 w-5 rounded-full bg-foreground" />
            <span className="h-0.5 w-5 rounded-full bg-foreground" />
            <span className="h-0.5 w-5 rounded-full bg-foreground" />
          </span>
        </Button>
      )}
      {showCalendarNavigation ? (
        <div className="flex w-full min-w-0 flex-col gap-2 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex min-w-0 items-baseline gap-3">
            <TypographyH3 text={title} className="flex shrink-0" />
            <CalendarPeriodLabel className="min-w-0 flex-1 text-base md:text-lg" />
          </div>
          <div className="min-w-0 flex-1">
            <CalendarNavigationControls />
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 grow items-center gap-2 sm:gap-4 md:gap-6">
          <TypographyH3
            text={title}
            className={cn('flex shrink-0', showProfileDropdown && 'grow')}
          />

          <div
            className={cn(
              '',
              hasGrid ? 'flex items-center overflow-x-auto' : 'hidden'
            )}>
            {hasGrid &&
              views.map((filter: FilterType) => {
                const { id, name } = filter;
                return (
                  <View
                    key={id}
                    filter={filter}
                    isActive={activeFilterId === id}
                    handleFilterClick={() =>
                      handleFilterClick(id, name as BoardViewMode)
                    }
                  />
                );
              })}
          </div>
        </div>
      )}
      {hasFilters && pageKey !== RouteKey.CHAT && (
        <div className="w-full overflow-x-auto md:w-auto">
          <TaskFilters />
        </div>
      )}
      {showChatRoomCreate && <CreateRoomDropdown />}
      {projectPage === 'chat' && (
        <button
          type="button"
          aria-label="Create room"
          className="button inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm border border-border px-3 text-sm font-medium hover:bg-muted"
          onClick={() =>
            window.dispatchEvent(new Event('project-chat:create-room'))
          }>
          <Plus size={16} aria-hidden="true" /> Create room
        </button>
      )}
      {showAddWidgets && (
        <div className="flex shrink-0 items-center gap-2">
          <DashboardLockButton />
          <AddWidgetsButton />
        </div>
      )}
    </div>
  );
};

export default SubHeaderCreate;
