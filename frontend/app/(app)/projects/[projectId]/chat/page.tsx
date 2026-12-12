import { auth } from '@/auth';

import { ProjectChat } from './projectChat';

export default async function ProjectChatPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const session = await auth();
  return (
    <ProjectChat
      key={projectId}
      projectId={projectId}
      currentUserId={session?.user?.id}
    />
  );
}
