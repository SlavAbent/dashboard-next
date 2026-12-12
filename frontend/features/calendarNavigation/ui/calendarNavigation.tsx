'use client';

import { Button } from '@dashboard/ui';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { format, startOfMonth } from 'date-fns';

import { useCalendarStore } from '@/entities/calendar';
import {
  calendarControlClass,
  calendarSegmentButtonClass,
  calendarSegmentGroupClass,
} from '@/shared/lib/calendarControlStyles';

export const CalendarNavigation = () => {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
      <CalendarPeriodLabel />
      <CalendarNavigationControls />
    </div>
  );
};

export const CalendarPeriodLabel = ({ className }: { className?: string }) => {
  const currentMonth = useCalendarStore((state) => state.currentMonth);
  const viewMode = useCalendarStore((state) => state.viewMode);
  const periodDate =
    viewMode === 'month' ? startOfMonth(currentMonth) : currentMonth;

  return (
    <p
      className={`min-w-0 truncate text-sm font-semibold capitalize md:text-base ${className ?? ''}`}>
      {viewMode === 'day'
        ? format(periodDate, 'EEEE, d MMMM yyyy')
        : viewMode === 'week'
          ? `Week of ${format(periodDate, 'd MMMM yyyy')}`
          : format(periodDate, 'MMMM yyyy')}
    </p>
  );
};

export const CalendarNavigationControls = () => {
  const viewMode = useCalendarStore((state) => state.viewMode);
  const setViewMode = useCalendarStore((state) => state.setViewMode);
  const showCurrentMonth = useCalendarStore((state) => state.showCurrentMonth);
  const showPreviousMonth = useCalendarStore(
    (state) => state.showPreviousMonth
  );
  const showNextMonth = useCalendarStore((state) => state.showNextMonth);

  return (
    <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-1 sm:gap-3">
      <div className="flex shrink-0 items-center gap-1.5">
        <div className={calendarSegmentGroupClass}>
          {(['month', 'week', 'day'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={viewMode === mode}
              onClick={() => setViewMode(mode)}
              className={`${calendarSegmentButtonClass} capitalize`}>
              {mode}
            </button>
          ))}
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={showCurrentMonth}
        className={`${calendarControlClass} shrink-0 px-4`}>
        Today
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Previous period"
        onClick={showPreviousMonth}
        className="size-10 shrink-0 rounded-md">
        <CaretLeftIcon />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Next period"
        onClick={showNextMonth}
        className="size-10 shrink-0 rounded-md">
        <CaretRightIcon />
      </Button>
    </div>
  );
};
