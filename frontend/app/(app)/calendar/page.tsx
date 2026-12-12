import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function Calendar() {
  const projectId = (await cookies()).get('dashboard_project')?.value;
  redirect(
    projectId
      ? `/projects/${encodeURIComponent(projectId)}/calendar`
      : '/dashboard'
  );
}
