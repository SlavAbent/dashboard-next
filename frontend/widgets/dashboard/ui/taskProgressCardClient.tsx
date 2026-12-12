'use client';

import { iconSize } from '@dashboard/ui';
import { CircleProgress } from '@dashboard/ui';
import { useEffect, useState } from 'react';

import { DashboardCard } from './dashboardCard';

const RING_SIZE = 112;
const RING_STROKE_WIDTH = 10;

type AnimatedRingProps = {
  percent: number;
  className?: string;
  compact?: boolean;
};

const AnimatedRing = ({
  percent,
  className,
  compact = false,
}: AnimatedRingProps) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setProgress(percent / 100));

    return () => cancelAnimationFrame(raf);
  }, [percent]);

  return (
    <CircleProgress
      progress={progress}
      size={iconSize(compact ? 56 : RING_SIZE)}
      strokeWidth={compact ? 5 : RING_STROKE_WIDTH}
      className={className}
    />
  );
};

const formatTaskCount = (count: number) =>
  `${count} task${count === 1 ? '' : 's'}`;

type TaskProgressRingProps = {
  label: string;
  count: number;
  percent: number;
  className?: string;
  compact?: boolean;
};

const TaskProgressRing = ({
  label,
  count,
  percent,
  className,
  compact = false,
}: TaskProgressRingProps) => (
  <div
    className={`flex min-w-0 flex-col items-center ${compact ? 'gap-1' : 'gap-2'}`}>
    <div
      className={`relative flex shrink-0 items-center justify-center ${compact ? 'size-14' : 'size-28'}`}>
      <AnimatedRing percent={percent} className={className} compact={compact} />
      <span
        className={`absolute font-semibold tabular-nums ${compact ? 'text-[9px]' : 'text-sm'}`}>
        {formatTaskCount(count)}
      </span>
    </div>
    <span
      className={`text-muted-foreground ${compact ? 'text-[10px]' : 'text-xs'}`}>
      {label}
    </span>
  </div>
);

type TaskProgressCardClientProps = {
  doneCount: number;
  undoneCount: number;
  donePercent: number;
  undonePercent: number;
  compact?: boolean;
};

export const TaskProgressCardClient = ({
  doneCount,
  undoneCount,
  donePercent,
  undonePercent,
  compact = false,
}: TaskProgressCardClientProps) => {
  return (
    <DashboardCard
      title="Tasks progress"
      contentClassName="items-center justify-center">
      <div
        className={`flex min-w-0 items-center justify-center ${compact ? 'gap-1.5' : 'gap-3 sm:gap-6'}`}>
        <TaskProgressRing
          label="Done"
          count={doneCount}
          percent={donePercent}
          className="text-emerald-500"
          compact={compact}
        />
        <TaskProgressRing
          label="Undone"
          count={undoneCount}
          percent={undonePercent}
          className="text-amber-500"
          compact={compact}
        />
      </div>
    </DashboardCard>
  );
};
