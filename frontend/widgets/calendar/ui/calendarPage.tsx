import { getBoard } from '@/entities/board/api/getBoard';
import { CalendarHydrator } from '@/widgets/calendar/ui/calendarHydrator';

export const CalendarPage = async ({ projectId }: { projectId?: string }) => {
  const { tasks, columns, folders } = await getBoard(projectId ?? null);

  return (
    <CalendarHydrator
      key={projectId}
      allowProjectSelection={!projectId}
      tasks={tasks}
      columns={columns}
      folders={folders}
    />
  );
};
