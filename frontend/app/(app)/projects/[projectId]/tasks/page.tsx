import { TaskBoard } from '@/widgets/board/taskBoard';

export default async function ProjectTasks({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ taskId?: string; folderId?: string }>;
}) {
  const { projectId } = await params;
  const { taskId, folderId } = await searchParams;
  return (
    <div className="h-full min-w-0 overflow-y-auto p-3 sm:p-4 md:p-8">
      <TaskBoard projectId={projectId} taskId={taskId} folderId={folderId} />
    </div>
  );
}
