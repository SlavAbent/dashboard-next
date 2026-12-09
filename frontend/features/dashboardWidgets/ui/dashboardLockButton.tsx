'use client';

import { Button } from '@dashboard/ui';
import { PinIcon } from 'lucide-react';

import { useDashboardLayoutStore } from '../model/dashboardLayout.store';

export const DashboardLockButton = () => {
  const isLocked = useDashboardLayoutStore((state) => state.isLocked);
  const toggleLocked = useDashboardLayoutStore((state) => state.toggleLocked);
  const label = isLocked
    ? 'Unlock dashboard widgets'
    : 'Lock dashboard widgets';

  return (
    <Button
      type="button"
      size="icon"
      variant={isLocked ? 'secondary' : 'outline'}
      aria-label={label}
      aria-pressed={isLocked}
      title={label}
      onClick={toggleLocked}>
      <PinIcon
        className={isLocked ? 'size-4 fill-current' : 'size-4'}
        aria-hidden="true"
      />
    </Button>
  );
};
