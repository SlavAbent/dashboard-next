import { cookies } from 'next/headers';

import type { ChatRoom, RecentChatMessage } from './types';

const getFromChatApi = async <T>(path: string): Promise<T> => {
  const cookieStore = await cookies();
  const port = process.env.PORT ?? '3000';
  const origin =
    process.env.BACKEND_INTERNAL_URL ??
    process.env.APP_ORIGIN ??
    `http://localhost:${port}`;
  const response = await fetch(`${origin}/api/v1/chat${path}`, {
    headers: { cookie: cookieStore.toString() },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch chat data: ${response.status}`);
  }

  return response.json() as Promise<T>;
};

export const getChatRooms = () => getFromChatApi<ChatRoom[]>('/rooms');

export const getChatPermissions = () =>
  getFromChatApi<{
    isChatAdmin: boolean;
    canApproveRooms: boolean;
  }>('/permissions');

export const getRecentChatMessages = () =>
  getFromChatApi<RecentChatMessage[]>('/recent');
