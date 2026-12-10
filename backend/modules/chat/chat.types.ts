export type ChatAuthor = {
  id: string;
  firstName: string;
  lastName: string;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  text: string;
  createdAt: string;
  author: ChatAuthor;
};

export type ChatRoom = {
  id: string;
  name: string;
  isMember: boolean;
};

export type RecentChatMessage = ChatMessage & {
  roomName: string;
};
