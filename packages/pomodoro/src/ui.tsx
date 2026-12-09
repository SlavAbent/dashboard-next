'use client';

import { tw } from '@dashboard/tailwind';
import { RotateCcw, SkipForward } from 'lucide-react';
import { useState } from 'react';

import { usePomodoroStore } from './store';
import type { DurationType } from './types';

const format = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

type PomodoroPanelProps = {
  compact?: boolean;
};

export function PomodoroPanel({ compact = false }: PomodoroPanelProps = {}) {
  const { remaining, running, selectedMin, setMode, startPause, reset } =
    usePomodoroStore();
  const options: DurationType[] = [5, 10, 25];

  return (
    <div
      className={tw`
        flex
        min-h-0
        flex-col
        items-center
        justify-center
        rounded-2xl
        ${compact ? 'gap-2 p-0' : 'gap-3 px-3 py-4'}
      `}>
      <div
        className={tw`
          font-mono
          leading-none
          font-bold
          text-foreground
          ${compact ? 'text-[length:clamp(1.75rem,8vw,2.5rem)]' : 'text-[length:clamp(2rem,10vw,3rem)]'}
        `}>
        {format(remaining)}
      </div>
      <div className="flex items-center gap-2">
        {options.map((minutes) => (
          <button
            key={minutes}
            type="button"
            aria-pressed={selectedMin === minutes}
            onClick={() => setMode(minutes)}
            className={tw`
              rounded-sm
              bg-pomodoro-button
              font-mono
              text-pomodoro-button-foreground
              transition-colors
              hover:bg-pomodoro-button-hover
              hover:text-pomodoro-button-hover-foreground
              aria-pressed:ring-2
              aria-pressed:ring-ring
              ${compact ? 'min-h-8 px-2 py-1 text-xs' : 'min-h-11 px-3 py-2.5 text-sm sm:px-4'}
            `}>
            {String(minutes).padStart(2, '0')}:00
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          aria-label="Reset"
          className={tw`
            flex
            items-center
            justify-center
            gap-2
            rounded-sm
            bg-pomodoro-button
            text-pomodoro-button-foreground
            transition-colors
            hover:bg-pomodoro-button-hover
            hover:text-pomodoro-button-hover-foreground
            ${compact ? 'size-8 p-0' : 'px-3 py-2'}
          `}>
          <RotateCcw size={compact ? 16 : 18} />
          <span className={compact ? 'sr-only' : undefined}>Reset</span>
        </button>
        <button
          type="button"
          onClick={startPause}
          aria-label={running ? 'Pause' : remaining === 0 ? 'Ready' : 'Start'}
          className={tw`
            flex
            items-center
            justify-center
            gap-2
            rounded-sm
            bg-pomodoro-button
            text-pomodoro-button-foreground
            transition-colors
            hover:bg-pomodoro-button-hover
            hover:text-pomodoro-button-hover-foreground
            ${compact ? 'size-8 p-0' : 'px-3 py-2'}
          `}>
          <SkipForward size={compact ? 16 : 18} />
          <span className={compact ? 'sr-only' : undefined}>
            {running ? 'Pause' : remaining === 0 ? 'Ready' : 'Start'}
          </span>
        </button>
      </div>
    </div>
  );
}

type PomodoroTimerProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function PomodoroTimer({
  open: controlledOpen,
  onOpenChange,
}: PomodoroTimerProps = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const remaining = usePomodoroStore((state) => state.remaining);
  const totalSeconds = usePomodoroStore((state) => state.totalSeconds);

  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="interactive-hover rounded-xs px-1 py-2">
        {remaining === 0 ? 'Done! Rest & chill' : `${format(remaining)} ◔`}
      </button>
      {open && (
        <div
          className={tw`
            fixed
            inset-x-3
            top-20
            z-50
            rounded-sm
            border
            bg-popover
            p-2
            shadow-md
            sm:absolute
            sm:inset-x-auto
            sm:top-full
            sm:right-0
            sm:w-[min(90vw,24rem)]
          `}
          style={{ minWidth: Math.min(220, Math.max(0, totalSeconds / 2)) }}>
          <PomodoroPanel />
        </div>
      )}
    </div>
  );
}
