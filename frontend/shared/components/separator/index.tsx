'use client';

import { Separator as SeparatorPrimitive } from '@base-ui/react/separator';
import { tw } from '@dashboard/tailwind';
import cn from 'clsx';

export const Index = ({
  className,
  orientation = 'horizontal',
  ...props
}: SeparatorPrimitive.Props) => {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        tw`
          shrink-0
          bg-border
          data-horizontal:h-px
          data-horizontal:w-full
          data-vertical:w-px
          data-vertical:self-stretch
        `,
        className
      )}
      {...props}
    />
  );
};
