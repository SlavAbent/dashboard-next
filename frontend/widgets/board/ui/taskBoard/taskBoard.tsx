import { getBoard } from '@/entities/board/api/getBoard';
import BoardHydrator from '@/widgets/board/ui/boardHydrator/boardHydrator';

type TaskBoardProps = {
  taskId?: string;
  folderId?: string;
  projectId?: string;
};

const TaskBoard = async ({ taskId, folderId, projectId }: TaskBoardProps) => {
  const { tasks, columns, folders } = await getBoard(projectId);

  return (
    <BoardHydrator
      key={projectId}
      tasks={tasks}
      columns={columns}
      folders={folders}
      taskId={taskId}
      folderId={folderId}
    />
  );
};

export default TaskBoard;
