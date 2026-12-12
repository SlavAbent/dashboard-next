'use client';

import { tw } from '@dashboard/tailwind';
import { useSortable } from '@dnd-kit/react/sortable';
import { cn } from '@lib/cn';
import { GripVerticalIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { DashboardWidgetSize } from '@/features/dashboardWidgets';

const widgetSizeClasses: Record<DashboardWidgetSize, string> = {
  icon: 'col-span-2 row-span-1 sm:col-span-2 xl:col-span-4',
  half: 'col-span-2 row-span-2 sm:col-span-2 xl:col-span-3',
  small: 'col-span-2 row-span-2 sm:col-span-4 xl:col-span-6',
  medium: 'col-span-4 row-span-2 sm:col-span-4 xl:col-span-6',
  large: 'col-span-4 row-span-3 sm:col-span-8 xl:col-span-12',
  wide: 'col-span-4 row-span-2 sm:col-span-8 xl:col-span-12',
  tall: 'col-span-4 row-span-3 sm:col-span-4 xl:col-span-6',
  extraLarge:
    'col-span-4 row-span-4 sm:col-span-8 sm:row-span-3 xl:col-span-12',
};

type SortableDashboardWidgetProps = {
  id: string;
  index: number;
  size: DashboardWidgetSize;
  isLocked: boolean;
  onRemove: () => void;
  children: ReactNode;
};

export const SortableDashboardWidget = ({
  id,
  index,
  size,
  isLocked,
  onRemove,
  children,
}: SortableDashboardWidgetProps) => {
  const { ref, handleRef, isDragging } = useSortable({
    id,
    index,
    disabled: isLocked,
  });

  return (
    <section
      ref={ref}
      data-widget-id={id}
      data-dragging={isDragging}
      className={cn(
        tw`
          group/widget
          relative
          min-h-0
          min-w-0
          transition-[opacity,transform]
          duration-150
        `,
        widgetSizeClasses[size],
        isDragging && 'z-20 opacity-60'
      )}>
      {!isLocked && (
        <div
          role="toolbar"
          aria-label={`${id} widget actions`}
          className={tw`
            absolute
            top-1/2
            right-0
            z-10
            flex
            translate-x-[30%]
            -translate-y-1/2
            flex-col
            gap-0.5
            rounded-full
            border
            border-border
            bg-background
            p-0.5
            shadow-sm
          `}>
          <button
            type="button"
            aria-label={`Remove ${id} widget`}
            onClick={onRemove}
            className={tw`
              flex
              size-6
              cursor-pointer
              items-center
              justify-center
              rounded-full
              text-muted-foreground
              transition-colors
              outline-none
              hover:bg-destructive
              hover:text-destructive-foreground
              focus-visible:ring-2
              focus-visible:ring-ring
            `}>
            <XIcon className="size-3" aria-hidden="true" />
          </button>
          <button
            ref={handleRef}
            type="button"
            aria-label={`Move ${id} widget`}
            className={tw`
              flex
              size-6
              cursor-grab
              touch-none
              items-center
              justify-center
              rounded-full
              text-muted-foreground
              transition-colors
              outline-none
              hover:bg-muted
              hover:text-foreground
              focus-visible:ring-2
              focus-visible:ring-ring
              active:cursor-grabbing
            `}>
            <GripVerticalIcon className="size-3 rotate-90" aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="h-full min-h-0 min-w-0">{children}</div>
    </section>
  );
};
