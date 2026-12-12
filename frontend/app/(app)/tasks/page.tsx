import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

type TasksProps = {
  searchParams: Promise<{ taskId?: string; folderId?: string }>;
};

export default async function Tasks({ searchParams }: TasksProps) {
  const projectId = (await cookies()).get('dashboard_project')?.value;
  if (!projectId) redirect('/dashboard');
  const { taskId, folderId } = await searchParams;
  const query = new URLSearchParams();
  if (taskId) query.set('taskId', taskId);
  if (folderId) query.set('folderId', folderId);
  const suffix = query.toString();
  redirect(
    `/projects/${encodeURIComponent(projectId)}/tasks${suffix ? `?${suffix}` : ''}`
  );
}
