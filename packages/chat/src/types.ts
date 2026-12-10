export type ChatAuthor = {
  id: string;
  firstName: string;
  lastName: string;
};

export type ChatRoom = {
  id: string;
  name: string;
  isMember: boolean;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  text: string;
  createdAt: string;
  author: ChatAuthor | null;
};

export type RecentChatMessage = ChatMessage & {
  roomName: string;
};

export type CurrentUser = ChatAuthor;
