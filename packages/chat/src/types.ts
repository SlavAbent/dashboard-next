export type ChatAuthor = {
  id: string;
  firstName: string;
  lastName: string;
  image?: string | null;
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

export type ChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  text: string;
  createdAt: string;
  editedAt: string | null;
  author: ChatAuthor | null;
};

export type RecentChatMessage = ChatMessage & {
  roomName: string;
};

export type CurrentUser = ChatAuthor;
