'use client';

import { tw } from '@dashboard/tailwind';
import { useEffect, useRef, useState } from 'react';

import { useClockStore } from './store';
import { useClock } from './useClock';

const joinClasses = (...classes: Array<string | undefined | false>) =>
  classes.filter(Boolean).join(' ');

const Skeleton = ({ className }: { className?: string }) => (
  <div
    className={joinClasses(
      tw`
        relative
        w-full
        overflow-hidden
        rounded-md
        bg-muted/60
        before:absolute
        before:inset-0
        before:-translate-x-full
        before:skew-x-12
        before:animate-shimmer
        before:bg-linear-to-r
        before:from-transparent
        before:via-white/10
        before:to-transparent
      `,
      className
    )}
  />
);

type ClockProps = {
  className?: string;
};

export const Clock = ({ className }: ClockProps) => {
  const { hours, minutes } = useClock();
  const isLoading = useClockStore((state) => state.loading);

  return (
    <div className={joinClasses('flex h-6 w-9 items-center', className)}>
      {!isLoading ? (
        <>
          <span className="text-sm leading-5! font-medium">{hours}</span>
          <span className="animate-blink">:</span>
          <span className="text-sm leading-5! font-medium">{minutes}</span>
        </>
      ) : (
        <Skeleton className="h-6 w-9" />
      )}
    </div>
  );
};

export const DigitalClock = ({ className }: ClockProps) => {
  const { hours, minutes } = useClock();
  const isLoading = useClockStore((state) => state.loading);

  if (isLoading) {
    return <Skeleton className={joinClasses('h-16 w-48', className)} />;
  }

  return (
    <div
      className={joinClasses(
        tw`
          flex
          max-w-full
          items-center
          gap-[clamp(0.25rem,1vw,0.5rem)]
          font-mono
          text-[length:clamp(2.25rem,9vw,4.375rem)]
          leading-none
          font-bold
          tracking-tight
          text-foreground
          tabular-nums
        `,
        className
      )}>
      <FlipGroup value={hours} />
      <span
        className="mx-[0.02em] flex h-[1.08em] flex-col justify-center gap-[0.18em]"
        aria-hidden="true">
        <span
          className={tw`
          size-[0.1em]
          rounded-full
          bg-foreground
          opacity-20
          motion-safe:animate-flip-clock-dot
          motion-reduce:animate-none
          motion-reduce:opacity-100
        `}
        />
        <span
          className={tw`
            size-[0.1em]
            rounded-full
            bg-foreground
            opacity-20
            motion-safe:animate-flip-clock-dot
            motion-reduce:animate-none
            motion-reduce:opacity-100
          `}
          style={{ animationDelay: '500ms' }}
        />
      </span>
      <FlipGroup value={minutes} />
    </div>
  );
};

type AnalogClockProps = ClockProps & { size?: number | `${number}%` };

export const AnalogClock = ({ className, size = 56 }: AnalogClockProps) => {
  const { hours, minutes, seconds } = useClock();
  const isLoading = useClockStore((state) => state.loading);
  const hourAngle = ((Number(hours) % 12) + Number(minutes) / 60) * 30;
  const minuteAngle = Number(minutes) * 6 + Number(seconds) / 10;
  const secondAngle = Number(seconds) * 6;

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className={joinClasses(
          'max-w-full rounded-full bg-muted/60',
          className
        )}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg
      role="img"
      aria-label={`Current time ${hours}:${minutes}`}
      viewBox="0 0 100 100"
      className={joinClasses('max-w-full text-foreground', className)}
      style={{ width: size, height: size }}>
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="var(--card)"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="2"
      />
      {Array.from({ length: 12 }, (_, index) => (
        <line
          key={index}
          x1="50"
          y1={index % 3 === 0 ? '8' : '10'}
          x2="50"
          y2={index % 3 === 0 ? '16' : '14'}
          stroke="currentColor"
          strokeOpacity={index % 3 === 0 ? '0.85' : '0.45'}
          strokeWidth={index % 3 === 0 ? '2' : '1.5'}
          transform={`rotate(${index * 30} 50 50)`}
        />
      ))}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="32"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 50 50)`}
      />
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="20"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 50 50)`}
      />
      <line
        x1="50"
        y1="54"
        x2="50"
        y2="15"
        stroke="var(--primary)"
        strokeWidth="1"
        strokeLinecap="round"
        transform={`rotate(${secondAngle} 50 50)`}
      />
      <circle cx="50" cy="50" r="3" fill="currentColor" />
    </svg>
  );
};

const FlipGroup = ({ value }: { value: string }) => (
  <div className="flex gap-1">
    {value.split('').map((digit, index) => (
      <FlipDigit key={index} value={digit} />
    ))}
  </div>
);

const FlipDigit = ({ value }: { value: string }) => {
  const [displayed, setDisplayed] = useState(value);
  const [previous, setPrevious] = useState(value);
  const [flipping, setFlipping] = useState(false);
  const displayedRef = useRef(value);

  useEffect(() => {
    if (value === displayedRef.current) return;

    setPrevious(displayedRef.current);
    setFlipping(true);

    const topTimer = window.setTimeout(() => {
      displayedRef.current = value;
      setDisplayed(value);
    }, 500);
    const finishTimer = window.setTimeout(() => setFlipping(false), 1000);

    return () => {
      window.clearTimeout(topTimer);
      window.clearTimeout(finishTimer);
    };
  }, [value]);

  return (
    <span
      className={tw`
      relative
      inline-block
      h-[1.08em]
      w-[0.72em]
      overflow-hidden
      rounded-[0.12em]
      bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]
      perspective-[12em]
      after:absolute
      after:inset-x-0
      after:top-1/2
      after:z-5
      after:h-px
      after:bg-[rgb(255_255_255/15%)]
      after:shadow-[0_1px_0_color-mix(in_srgb,var(--foreground)_12%,transparent)]
      after:content-['']
    `}>
      <span
        className={tw`
        absolute
        inset-x-0
        top-0
        box-border
        flex
        h-1/2
        items-start
        justify-center
        overflow-hidden
        bg-[color-mix(in_srgb,var(--foreground)_8%,var(--background))]
        leading-[1.08]
        backface-hidden
      `}>
        {displayed}
      </span>
      {flipping && (
        <span
          className={tw`
          absolute
          inset-x-0
          top-0
          z-5
          box-border
          flex
          h-1/2
          origin-[50%_100%]
          items-start
          justify-center
          overflow-hidden
          bg-[color-mix(in_srgb,var(--foreground)_14%,var(--background))]
          leading-[1.08]
          backface-hidden
          motion-safe:animate-flip-top-fall
          motion-reduce:hidden
        `}>
          {previous}
        </span>
      )}
      <span
        className={joinClasses(
          tw`
            absolute
            inset-x-0
            bottom-0
            box-border
            flex
            h-1/2
            items-end
            justify-center
            overflow-hidden
            bg-[color-mix(in_srgb,var(--foreground)_8%,var(--background))]
            leading-[1.08]
            backface-hidden
          `,
          flipping &&
            'z-3 origin-[50%_0] motion-safe:animate-flip-fold motion-reduce:animate-none'
        )}>
        {flipping ? previous : displayed}
      </span>
      {flipping && (
        <span
          className={tw`
            absolute
            inset-x-0
            bottom-0
            z-4
            box-border
            flex
            h-1/2
            origin-[50%_0]
            transform-[rotateX(-90deg)]
            items-end
            justify-center
            overflow-hidden
            bg-[color-mix(in_srgb,var(--foreground)_14%,var(--background))]
            leading-[1.08]
            backface-hidden
            motion-safe:animate-flip-unfold
            motion-reduce:animate-none
          `}
          style={{ animationDelay: '500ms' }}>
          {value}
        </span>
      )}
    </span>
  );
};
