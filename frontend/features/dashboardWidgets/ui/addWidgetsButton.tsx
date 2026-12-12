'use client';

import { tw } from '@dashboard/tailwind';
import {
  Button,
  Drawer,
  DrawerCloseButton,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  PlusIcon,
  TypographySmall,
} from '@dashboard/ui';
import { CheckIcon } from 'lucide-react';
import { useState } from 'react';

import { useDashboardLayoutStore } from '../model/dashboardLayout.store';
import {
  dashboardWidgetCatalog,
  dashboardWidgetSections,
  type DashboardWidgetSize,
} from '../model/dashboardWidgetCatalog';
import { WidgetPreview } from './widgetPreview';

const previewSizeClasses: Record<DashboardWidgetSize, string> = {
  icon: 'aspect-square w-20',
  half: 'aspect-square w-20',
  small: 'aspect-[4/3] w-24',
  medium: 'aspect-[4/3] w-full',
  large: 'aspect-square w-full',
  wide: 'aspect-[2/1] w-full',
  tall: 'aspect-[3/4] w-28',
  extraLarge: 'aspect-[5/4] w-full',
};

export const AddWidgetsButton = () => {
  const [open, setOpen] = useState(false);
  const hiddenIds = useDashboardLayoutStore((state) => state.hiddenIds);
  const addWidget = useDashboardLayoutStore((state) => state.addWidget);
  const isLocked = useDashboardLayoutStore((state) => state.isLocked);
  const hiddenIdSet = new Set(hiddenIds);

  return (
    <Drawer open={open} swipeDirection="right" onOpenChange={setOpen}>
      <Button
        type="button"
        size="icon"
        variant="outline"
        disabled={isLocked}
        onClick={() => setOpen(true)}
        aria-label="Add widgets"
        aria-haspopup="dialog"
        title={isLocked ? 'Unlock dashboard to add widgets' : 'Add widgets'}>
        <PlusIcon aria-hidden="true" />
      </Button>

      <DrawerContent className="min-h-0 w-[min(100%,34rem)]">
        <DrawerHeader className="relative pr-14">
          <DrawerTitle>Add widgets</DrawerTitle>
          <DrawerDescription>
            Add available widgets back to your dashboard.
          </DrawerDescription>
          <DrawerCloseButton />
        </DrawerHeader>

        <div
          data-base-ui-swipe-ignore
          className="h-0 min-h-0 flex-1 touch-pan-y overflow-x-hidden overflow-y-scroll overscroll-y-contain p-6 [-webkit-overflow-scrolling:touch]">
          <div className="flex flex-col gap-6">
            {dashboardWidgetSections.map((section) => {
              const sectionWidgets = dashboardWidgetCatalog.filter(
                (widget) => widget.section === section.id
              );

              return (
                <section
                  key={section.id}
                  aria-labelledby={`widget-section-${section.id}`}
                  className="flex flex-col gap-3">
                  <h3
                    id={`widget-section-${section.id}`}
                    className="text-sm font-semibold">
                    {section.label}
                  </h3>
                  {sectionWidgets.length > 0 && (
                    <TypographySmall
                      text={sectionWidgets
                        .map((widget) =>
                          sectionWidgets.length > 1
                            ? `${widget.label}: ${widget.description}`
                            : widget.description
                        )
                        .join(' · ')}
                      className="-mt-2 font-normal text-muted-foreground"
                    />
                  )}

                  {sectionWidgets.length > 0 ? (
                    <div className="grid grid-cols-1 items-start gap-5 min-[480px]:grid-cols-2 min-[480px]:gap-4">
                      {sectionWidgets.map((widget) => {
                        const isAdded = !hiddenIdSet.has(widget.id);

                        return (
                          <div key={widget.id} className="min-w-0">
                            <div
                              className={tw`
                                ${previewSizeClasses[widget.size]}
                                relative
                                max-w-full
                                self-center
                                overflow-hidden
                                rounded-2xl
                                border
                                bg-card
                                shadow-sm
                              `}>
                              <WidgetPreview widgetId={widget.id} />
                              <Button
                                type="button"
                                size="icon"
                                variant={isAdded ? 'secondary' : 'default'}
                                disabled={isAdded}
                                aria-label={
                                  isAdded
                                    ? `${widget.label} already added`
                                    : `Add ${widget.label}`
                                }
                                className="absolute top-2 right-2 z-10 size-7! rounded-full shadow-sm"
                                title={
                                  isAdded
                                    ? `${widget.label} already added`
                                    : `Add ${widget.label}`
                                }
                                onClick={() => addWidget(widget.id)}>
                                {isAdded ? (
                                  <CheckIcon aria-hidden="true" />
                                ) : (
                                  <PlusIcon aria-hidden="true" />
                                )}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <TypographySmall
                      text="No widgets available yet"
                      className="font-normal text-muted-foreground"
                    />
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
