'use client';

import { AnalogClock, DigitalClock } from '@dashboard/clock';

import { DashboardCard } from './dashboardCard';

export const AnalogClockCard = () => (
  <DashboardCard contentClassName="items-center justify-center">
    <div className="aspect-square w-full">
      <AnalogClock size="100%" className="size-full" />
    </div>
  </DashboardCard>
);

export const ClockCard = () => {
  return (
    <DashboardCard contentClassName="items-center justify-center">
      <DigitalClock />
    </DashboardCard>
  );
};
