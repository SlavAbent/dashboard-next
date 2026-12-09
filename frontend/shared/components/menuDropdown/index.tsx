import { tw } from '@dashboard/tailwind';
import cn from 'clsx';
import React from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown/ui/dropdownMenu';
import { MenuProps } from '@/shared/components/menuDropdown/menuDropdown.types';
import { TypographySmall } from '@/shared/components/typography/typographySmall';

export const MenuDropdown = ({
  label,
  open,
  icon,
  onOpenChange,
  options,
  onSelect,
  className,
  classNameItem,
  classNameText,
}: MenuProps) => {
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        className={cn(
          tw`
            flex
            h-10
            cursor-pointer
            items-center
            gap-2
            rounded-sm
            border
            border-border
            px-3
            py-1
          `,
          className
        )}>
        {icon}
        <TypographySmall
          text={label}
          className={cn('text-sm font-medium', classNameText)}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuGroup>
          {options.map((option) => (
            <DropdownMenuItem
              className={classNameItem}
              key={option.id}
              onClick={() => onSelect?.(option)}>
              {option.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
