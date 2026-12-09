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
  TypographyP,
  TypographySmall,
} from '@dashboard/ui';
import { useState } from 'react';

import { useDashboardLayoutStore } from '../model/dashboardLayout.store';
import {
  dashboardWidgetCatalog,
  dashboardWidgetSections,
  type DashboardWidgetSize,
} from '../model/dashboardWidgetCatalog';

const previewSizeClasses: Record<DashboardWidgetSize, string> = {
  icon: 'aspect-square w-16',
  small: 'aspect-[4/3] w-24',
  medium: 'aspect-[3/2] w-full',
  large: 'aspect-square w-full',
  wide: 'aspect-[2/1] w-full',
  tall: 'aspect-[3/4] w-28',
  extraLarge: 'aspect-[4/3] w-full',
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

      <DrawerContent className="w-[min(100%,34rem)]">
        <DrawerHeader className="relative pr-14">
          <DrawerTitle>Add widgets</DrawerTitle>
          <DrawerDescription>
            Add available widgets back to your dashboard.
          </DrawerDescription>
          <DrawerCloseButton />
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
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

                  {sectionWidgets.length > 0 ? (
                    <div className="grid grid-cols-2 items-start gap-4">
                      {sectionWidgets.map((widget) => {
                        const isAdded = !hiddenIdSet.has(widget.id);

                        return (
                          <div
                            key={widget.id}
                            className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-muted/25 p-3">
                            <div
                              className={tw`
                                ${previewSizeClasses[widget.size]}
                                relative
                                max-w-full
                                self-center
                                overflow-hidden
                                rounded-2xl
                                border
                                bg-muted/70
                                shadow-sm
                              `}>
                              <div className="absolute inset-3 rounded-xl border border-dashed border-foreground/15" />
                            </div>
                            <div className="flex min-w-0 items-center justify-between gap-2">
                              <div className="min-w-0">
                                <TypographyP
                                  text={widget.label}
                                  className="truncate text-sm leading-5!"
                                />
                                <TypographySmall
                                  text={widget.description}
                                  className="block truncate text-xs! font-normal text-muted-foreground"
                                />
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant={isAdded ? 'secondary' : 'default'}
                                disabled={isAdded}
                                onClick={() => addWidget(widget.id)}>
                                {isAdded ? 'Added' : 'Add'}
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
