'use client';

import { cn } from '@lib/cn';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/popover/popover';

type AppMultiSelectProps = {
  value: string[];
  onChange: (value: string[]) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  ariaLabel?: string;
  clearLabel?: string;
  className?: string;
};

export const AppMultiSelect = ({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  clearLabel = 'Clear all',
  className,
}: AppMultiSelectProps) => {
  const labels = options
    .filter((option) => value.includes(option.value))
    .map((option) => option.label);
  return (
    <Popover>
      <PopoverTrigger
        aria-label={ariaLabel}
        className={cn(
          'flex h-8 w-full items-center justify-between gap-2 rounded-none border border-input bg-transparent px-2.5 text-left text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring',
          className
        )}>
        <span className="truncate">
          {labels.length ? labels.join(', ') : placeholder}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className="size-4 shrink-0 text-muted-foreground">
          <path
            d="m4 6 4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-64 w-(--anchor-width) overflow-y-auto p-3 text-sm">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, option.value]
                    : value.filter((id) => id !== option.value)
                )
              }
              className="size-4 accent-primary"
            />
            {option.label}
          </label>
        ))}
        <button
          type="button"
          className="self-start text-muted-foreground underline"
          onClick={() => onChange([])}>
          {clearLabel}
        </button>
      </PopoverContent>
    </Popover>
  );
};
