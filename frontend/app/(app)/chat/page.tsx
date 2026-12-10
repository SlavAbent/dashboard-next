import { ChatBoard } from '@dashboard/chat';
import { getChatRooms } from '@dashboard/chat/server';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';

type ChatProps = {
  searchParams: Promise<{ messageId?: string; roomId?: string }>;
};

export default async function Chat({ searchParams }: ChatProps) {
  const { messageId, roomId } = await searchParams;
  const session = await auth();

  if (!session?.user?.id) redirect('/login');

  const rooms = await getChatRooms();

  const [firstName = 'User', ...lastName] = (session.user.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (
    <ChatBoard
      messageId={messageId}
      initialRoomId={roomId}
      initialRooms={rooms}
      currentUser={{
        id: session.user.id,
        firstName,
        lastName: lastName.join(' '),
        image: session.user.image,
      }}
    />
  );
}
