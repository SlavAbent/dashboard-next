import { getChatPermissions, getChatRooms } from '@dashboard/chat/server';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';

import { ChatBoardWithNotifications } from './chatBoardWithNotifications';

type ChatProps = {
  searchParams: Promise<{ messageId?: string; roomId?: string }>;
};

export default async function Chat({ searchParams }: ChatProps) {
  const { messageId, roomId } = await searchParams;
  const session = await auth();

  if (!session?.user?.id) redirect('/login');

  const [rooms, permissions] = await Promise.all([
    getChatRooms(),
    getChatPermissions(),
  ]);

  const [firstName = 'User', ...lastName] = (session.user.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (
    <ChatBoardWithNotifications
      messageId={messageId}
      initialRoomId={roomId}
      initialRooms={rooms}
      isChatAdmin={permissions.isChatAdmin}
      canApproveRooms={permissions.canApproveRooms}
      currentUser={{
        id: session.user.id,
        firstName,
        lastName: lastName.join(' '),
        image: session.user.image,
      }}
    />
  );
}
