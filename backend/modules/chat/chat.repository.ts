import { prisma } from '../../../lib/prisma.ts';
import type { ChatMessage, ChatRoom, RecentChatMessage } from './chat.types.ts';

const messageInclude = {
  user: { select: { id: true, name: true } },
} as const;

export class ChatRepository {
  async findRooms(userId: string): Promise<ChatRoom[]> {
    const rooms = await prisma.chatRoom.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        members: {
          where: { userId },
          select: { userId: true },
          take: 1,
        },
      },
    });

    return rooms.map((room) => ({
      id: room.id,
      name: room.name,
      isMember: room.members.length > 0,
    }));
  }

  async createRoom(
    userId: string,
    name: string,
    passwordHash: string
  ): Promise<ChatRoom> {
    const room = await prisma.chatRoom.create({
      data: {
        name,
        passwordHash,
        createdById: userId,
        members: { create: { userId } },
      },
      select: { id: true, name: true },
    });

    return { ...room, isMember: true };
  }

  async findRoomPassword(roomId: string): Promise<{
    passwordHash: string;
  } | null> {
    return prisma.chatRoom.findUnique({
      where: { id: roomId },
      select: { passwordHash: true },
    });
  }

  async addMember(roomId: string, userId: string): Promise<void> {
    await prisma.chatRoomMember.upsert({
      where: { roomId_userId: { roomId, userId } },
      create: { roomId, userId },
      update: {},
    });
  }

  async isMember(roomId: string, userId: string): Promise<boolean> {
    const member = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { userId: true },
    });
    return Boolean(member);
  }

  async findAll(roomId: string): Promise<ChatMessage[]> {
    const messages = await prisma.message.findMany({
      where: { roomId },
      orderBy: { createdAt: 'asc' },
      include: messageInclude,
    });
    return messages.flatMap((message) => {
      const mapped = toChatMessage(message);
      return mapped ? [mapped] : [];
    });
  }

  async findRecentForUser(
    userId: string,
    limit: number
  ): Promise<RecentChatMessage[]> {
    const messages = await prisma.message.findMany({
      where: { room: { members: { some: { userId } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        ...messageInclude,
        room: { select: { name: true } },
      },
    });

    return messages.flatMap((message) => {
      const mapped = toChatMessage(message);
      return mapped && message.room
        ? [{ ...mapped, roomName: message.room.name }]
        : [];
    });
  }

  async create(
    userId: string,
    roomId: string,
    text: string
  ): Promise<ChatMessage> {
    const message = await prisma.message.create({
      data: { userId, roomId, text },
      include: messageInclude,
    });
    const mapped = toChatMessage(message);
    if (!mapped) throw new Error('Room message was created without a room');
    return mapped;
  }

  async findById(id: string): Promise<ChatMessage | null> {
    const message = await prisma.message.findUnique({
      where: { id },
      include: messageInclude,
    });
    return message ? toChatMessage(message) : null;
  }
}

const toChatMessage = (message: {
  id: string;
  roomId: string | null;
  userId: string;
  text: string;
  createdAt: Date;
  user: { id: string; name: string | null };
}): ChatMessage | null => {
  if (!message.roomId) return null;

  const [firstName = 'User', ...lastName] = (message.user.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    id: message.id,
    roomId: message.roomId,
    userId: message.userId,
    text: message.text,
    createdAt: message.createdAt.toISOString(),
    author: { id: message.user.id, firstName, lastName: lastName.join(' ') },
  };
};
