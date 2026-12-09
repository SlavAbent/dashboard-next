import { Input as InputPrimitive } from '@base-ui/react/input';
import { tw } from '@dashboard/tailwind';
import { cn } from '@lib/cn';
import * as React from 'react';

import { InputProps } from '@/shared/components/input/input.types';

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      className,
      classNameContainer,
      type,
      leftIcon,
      rightIcon,
      onChange,
      ...props
    },
    ref
  ) {
    return (
      <div className={cn('relative w-full', classNameContainer)}>
        {leftIcon && (
          <div
            className={tw`
            pointer-events-none
            absolute
            top-1/2
            left-3
            -translate-y-1/2
            text-muted-foreground
          `}>
            {leftIcon}
          </div>
        )}

        <InputPrimitive
          ref={ref}
          type={type}
          onChange={onChange}
          data-slot="input"
          className={cn(
            tw`
              w-full
              rounded-sm
              border
              border-input
              bg-transparent
              py-[7px]
              text-[14px]
              transition-colors
              outline-none
            `,
            leftIcon ? 'pl-10' : 'pl-3',
            rightIcon ? 'pr-18' : 'pr-3',
            'focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50',
            className
          )}
          {...props}
        />

        {rightIcon && (
          <div className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">
            {rightIcon}
          </div>
        )}
      </div>
    );
  }
);
