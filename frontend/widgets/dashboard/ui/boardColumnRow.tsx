'use client';

import { Ellipse } from '@dashboard/ui';
import { TypographyP } from '@dashboard/ui';
import { TypographySmall } from '@dashboard/ui';

import type { BoardColumn } from '@/entities/column';
import { useCountHook } from '@/shared/hooks/useCountHook';

type BoardColumnRowProps = {
  column: BoardColumn;
};

export const BoardColumnRow = ({ column }: BoardColumnRowProps) => {
  const { completed, incomplete } = useCountHook(column);

  const total = completed + incomplete;
  const completedPercent = total ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Ellipse size={8} color={column.color} />
          <TypographyP
            text={column.title}
            className="truncate text-sm leading-5!"
          />
        </div>
        <TypographySmall
          text={`${completed}/${total}`}
          className="text-muted-foreground font-normal"
        />
      </div>
      <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
        <div
          className="h-full rounded-full"
          style={{
            width: `${completedPercent}%`,
            backgroundColor: column.color,
          }}
        />
      </div>
    </div>
  );
};
