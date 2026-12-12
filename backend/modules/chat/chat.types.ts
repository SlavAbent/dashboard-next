export type ChatAuthor = {
  id: string;
  firstName: string;
  lastName: string;
  image?: string | null;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  text: string;
  createdAt: string;
  editedAt: string | null;
  author: ChatAuthor;
};

export type ChatRoom = {
  id: string;
  name: string;
  isMember: boolean;
  isOwner: boolean;
  isChatAdmin?: boolean;
  isPending?: boolean;
};

export type ChatRoomSummary = Pick<ChatRoom, 'id' | 'name'>;

export type ChatEvent =
  | { type: 'project-chat-changed'; projectId: string }
  | { type: 'message-created'; message: ChatMessage }
  | { type: 'message-updated'; message: ChatMessage }
  | { type: 'message-deleted'; roomId: string; messageId: string }
  | { type: 'room-renamed'; room: ChatRoomSummary }
  | { type: 'room-requested'; room: ChatRoomSummary }
  | { type: 'room-reviewed'; roomId: string; approved: boolean }
  | { type: 'room-deleted'; roomId: string };

export type RecentChatMessage = ChatMessage & {
  roomName: string;
};
