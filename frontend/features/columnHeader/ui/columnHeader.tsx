'use client';

import { tw } from '@dashboard/tailwind';
import {
  Ellipse,
  iconSize,
  PlusIcon,
  TypographyH3,
  TypographyP,
  TypographySmall,
} from '@dashboard/ui';

import { getColumnTasksLabel } from '@/entities/column';
import { useBoardModalStore } from '@/features/boardModal';
import { ColumnHeaderType } from '@/features/columnHeader/types/columnHeader.types';
import { useCountHook } from '@/shared/hooks/useCountHook';

const ColumnHeader = ({ column }: ColumnHeaderType) => {
  const openCreateFolder = useBoardModalStore(
    (state) => state.openCreateFolder
  );

  const { completed, incomplete } = useCountHook(column);

  const columnText = getColumnTasksLabel(column.id, incomplete, completed);

  return (
    <>
      <div className="mb-5 flex items-center gap-2">
        <Ellipse size={8} color={column.color} />
        <div className="flex items-end gap-2">
          <TypographyH3 text={column.title} />
          <TypographyP
            text={columnText}
            className="leading-[145%]! text-muted-foreground"
          />
        </div>
      </div>
      <div
        role="button"
        onClick={() => openCreateFolder(column.id)}
        className={tw`
          mb-4
          flex
          max-h-10
          min-h-10
          w-full
          cursor-pointer
          items-center
          justify-center
          gap-2
          rounded-sm
          bg-secondary
          text-secondary-foreground
        `}>
        <PlusIcon size={iconSize(16)} className="text-muted-foreground" />
        <TypographySmall
          text="Create Folder"
          className="text-muted-foreground"
        />
      </div>
    </>
  );
};

export default ColumnHeader;
