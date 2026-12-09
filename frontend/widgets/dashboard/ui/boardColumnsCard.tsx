import { groupTasksToFolders } from '@/entities/board';
import { getBoard } from '@/entities/board/api/getBoard';

import { BoardColumnRow } from './boardColumnRow';
import { DashboardCard } from './dashboardCard';

export const BoardColumnsCard = async () => {
  const { tasks, columns, folders } = await getBoard();

  const boardColumns = groupTasksToFolders(tasks, columns, folders);
  const visibleColumns = boardColumns.slice(0, 4);
  const hiddenColumnsCount = boardColumns.length - visibleColumns.length;

  return (
    <DashboardCard title="Board overview">
      <div className="flex min-h-0 flex-col gap-3">
        {visibleColumns.map((column) => (
          <BoardColumnRow key={column.id} column={column} />
        ))}
        {hiddenColumnsCount > 0 && (
          <span className="text-muted-foreground text-xs leading-none">
            +{hiddenColumnsCount} more
          </span>
        )}
      </div>
    </DashboardCard>
  );
};
