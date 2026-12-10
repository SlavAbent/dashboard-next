import type { ChatMessage, ChatRoom, ChatRoomSummary } from './types';

type ApiErrorPayload = {
  error?: { code?: string; message?: string };
};

export class ChatApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string
  ) {
    super(message);
  }
}

const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    cache: 'no-store',
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const payload = (await response
      .json()
      .catch(() => null)) as ApiErrorPayload | null;
    throw new ChatApiError(
      payload?.error?.message ?? `Chat request failed: ${response.status}`,
      payload?.error?.code
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
};

export const getChatMessages = (roomId: string) =>
  request<ChatMessage[]>(
    `/api/v1/chat/rooms/${encodeURIComponent(roomId)}/messages`
  );

export const createChatRoom = (name: string, password: string) =>
  request<ChatRoom>('/api/v1/chat/rooms', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  });

export const reviewChatRoom = (roomId: string, approved: boolean) =>
  request<void>(`/api/v1/chat/rooms/${encodeURIComponent(roomId)}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ approved }),
  });

export const getChatRooms = () => request<ChatRoom[]>('/api/v1/chat/rooms');

export const joinChatRoom = (roomId: string, password?: string) =>
  request<void>(`/api/v1/chat/rooms/${encodeURIComponent(roomId)}/join`, {
    method: 'POST',
    body: JSON.stringify(password ? { password } : {}),
  });

export const leaveChatRoom = (roomId: string) =>
  request<void>(`/api/v1/chat/rooms/${encodeURIComponent(roomId)}/members/me`, {
    method: 'DELETE',
  });

export const renameChatRoom = (roomId: string, name: string) =>
  request<ChatRoomSummary>(`/api/v1/chat/rooms/${encodeURIComponent(roomId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });

export const deleteChatRoom = (roomId: string) =>
  request<void>(`/api/v1/chat/rooms/${encodeURIComponent(roomId)}`, {
    method: 'DELETE',
  });

const messageUrl = (roomId: string, messageId: string) =>
  `/api/v1/chat/rooms/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(messageId)}`;

export const updateChatMessage = (
  roomId: string,
  messageId: string,
  text: string
) =>
  request<ChatMessage>(messageUrl(roomId, messageId), {
    method: 'PATCH',
    body: JSON.stringify({ text }),
  });

export const deleteChatMessage = (roomId: string, messageId: string) =>
  request<void>(messageUrl(roomId, messageId), { method: 'DELETE' });
