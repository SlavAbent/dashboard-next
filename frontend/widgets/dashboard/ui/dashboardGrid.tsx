'use client';

import { tw } from '@dashboard/tailwind';
import type { DragEndEvent } from '@dnd-kit/react';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { useEffect, useMemo } from 'react';

import {
  reconcileDashboardLayout,
  useDashboardLayoutStore,
} from '@/features/dashboardWidgets';

import type { DashboardWidgetItem } from '../model/dashboardLayout.types';
import { SortableDashboardWidget } from './sortableDashboardWidget';

type DashboardGridProps = {
  widgets: DashboardWidgetItem[];
};

export const DashboardGrid = ({ widgets }: DashboardGridProps) => {
  const order = useDashboardLayoutStore((state) => state.order);
  const hiddenIds = useDashboardLayoutStore((state) => state.hiddenIds);
  const setOrder = useDashboardLayoutStore((state) => state.setOrder);
  const reconcileLayout = useDashboardLayoutStore(
    (state) => state.reconcileLayout
  );
  const removeWidget = useDashboardLayoutStore((state) => state.removeWidget);
  const isLocked = useDashboardLayoutStore((state) => state.isLocked);

  const availableIds = useMemo(
    () => widgets.map((widget) => widget.id),
    [widgets]
  );
  const visibleOrder = useMemo(
    () => reconcileDashboardLayout(order, hiddenIds, availableIds).order,
    [availableIds, hiddenIds, order]
  );
  const widgetMap = useMemo(
    () =>
      new Map<string, DashboardWidgetItem>(
        widgets.map((widget) => [widget.id, widget])
      ),
    [widgets]
  );

  useEffect(() => {
    void useDashboardLayoutStore.persist.rehydrate().then(() => {
      reconcileLayout(availableIds);
    });
  }, [availableIds, reconcileLayout]);

  const handleDragEnd = (event: DragEndEvent) => {
    if (isLocked || event.canceled) return;

    const { source } = event.operation;
    if (!isSortable(source)) return;

    const { initialIndex, index } = source;
    if (initialIndex === index) return;

    const nextOrder = [...visibleOrder];
    const [movedId] = nextOrder.splice(initialIndex, 1);
    if (!movedId) return;

    nextOrder.splice(index, 0, movedId);
    setOrder(nextOrder);
  };

  return (
    <DragDropProvider onDragEnd={handleDragEnd}>
      <div
        className={tw`
        auto-flow-dense
        grid
        auto-rows-20
        grid-cols-4
        gap-3
        p-3
        sm:auto-rows-24
        sm:grid-cols-8
        sm:gap-4
        sm:p-4
        xl:grid-cols-24
        xl:p-8
      `}>
        {visibleOrder.map((id, index) => {
          const widget = widgetMap.get(id);
          if (!widget) return null;

          return (
            <SortableDashboardWidget
              key={widget.id}
              id={widget.id}
              index={index}
              size={widget.size}
              isLocked={isLocked}
              onRemove={() => removeWidget(widget.id)}>
              {widget.content}
            </SortableDashboardWidget>
          );
        })}
        {visibleOrder.length === 0 && (
          <div
            className={tw`
            col-span-4
            flex
            min-h-40
            items-center
            justify-center
            rounded-2xl
            border
            border-dashed
            p-6
            text-center
            text-sm
            text-muted-foreground
            sm:col-span-8
            xl:col-span-12
          `}>
            No widgets yet. Use Add widgets to restore your dashboard.
          </div>
        )}
      </div>
    </DragDropProvider>
  );
};
