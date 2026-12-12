import { getBoard } from '@/entities/board/api/getBoard';
import { CalendarHydrator } from '@/widgets/calendar/ui/calendarHydrator';

export const CalendarPage = async ({ projectId }: { projectId?: string }) => {
  const { tasks, columns, folders } = await getBoard(projectId);

  return (
    <CalendarHydrator
      key={projectId}
      tasks={tasks}
      columns={columns}
      folders={folders}
    />
  );
};
