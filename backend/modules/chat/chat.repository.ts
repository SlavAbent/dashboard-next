import { prisma } from '../../../lib/prisma.ts';
import type {
  ChatMessage,
  ChatRoom,
  ChatRoomSummary,
  RecentChatMessage,
} from './chat.types.ts';

const messageInclude = {
  user: { select: { id: true, name: true, image: true } },
} as const;

export class ChatRepository {
  async findRooms(userId: string, isChatAdmin = false): Promise<ChatRoom[]> {
    const rooms = await prisma.chatRoom.findMany({
      where: isChatAdmin
        ? { status: { not: 'REJECTED' } }
        : { status: 'APPROVED' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        createdById: true,
        status: true,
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
      isOwner: room.createdById === userId,
      isPending: room.status === 'PENDING',
    }));
  }

  async createRoom(
    userId: string,
    name: string,
    passwordHash: string,
    isChatAdmin = false
  ): Promise<ChatRoom> {
    const room = await prisma.chatRoom.create({
      data: {
        name,
        passwordHash,
        createdById: userId,
        status: isChatAdmin ? 'APPROVED' : 'PENDING',
        ...(isChatAdmin ? { members: { create: { userId } } } : {}),
      },
      select: { id: true, name: true, status: true },
    });

    return {
      id: room.id,
      name: room.name,
      isMember: isChatAdmin,
      isOwner: true,
      isPending: room.status === 'PENDING',
    };
  }

  async reviewRoom(roomId: string, approved: boolean): Promise<boolean> {
    return prisma.$transaction(async (transaction) => {
      const result = await transaction.chatRoom.updateMany({
        where: { id: roomId, status: 'PENDING' },
        data: { status: approved ? 'APPROVED' : 'REJECTED' },
      });
      if (result.count === 0) return false;
      if (approved) {
        const room = await transaction.chatRoom.findUniqueOrThrow({
          where: { id: roomId },
          select: { createdById: true },
        });
        await transaction.chatRoomMember.upsert({
          where: { roomId_userId: { roomId, userId: room.createdById } },
          create: { roomId, userId: room.createdById },
          update: {},
        });
      }
      return true;
    });
  }

  async findRoomPassword(roomId: string): Promise<{
    passwordHash: string;
  } | null> {
    return prisma.chatRoom.findUnique({
      where: { id: roomId, status: 'APPROVED' },
      select: { passwordHash: true },
    });
  }

  async isApproved(roomId: string): Promise<boolean> {
    const room = await prisma.chatRoom.findFirst({
      where: { id: roomId, status: 'APPROVED' },
      select: { id: true },
    });
    return Boolean(room);
  }

  async addMember(roomId: string, userId: string): Promise<void> {
    await prisma.chatRoomMember.upsert({
      where: { roomId_userId: { roomId, userId } },
      create: { roomId, userId },
      update: {},
    });
  }

  async leaveRoom(
    roomId: string,
    userId: string
  ): Promise<'left' | 'owner' | 'not-member'> {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { room: { select: { createdById: true } } },
    });
    if (!membership) return 'not-member';
    if (membership.room.createdById === userId) return 'owner';

    const result = await prisma.chatRoomMember.deleteMany({
      where: { roomId, userId },
    });
    return result.count > 0 ? 'left' : 'not-member';
  }

  async renameRoom(
    roomId: string,
    userId: string,
    name: string
  ): Promise<ChatRoomSummary | null> {
    const result = await prisma.chatRoom.updateMany({
      where: { id: roomId, createdById: userId },
      data: { name },
    });
    return result.count > 0 ? { id: roomId, name } : null;
  }

  async deleteRoom(
    roomId: string,
    userId: string,
    isChatAdmin = false
  ): Promise<boolean> {
    const result = await prisma.chatRoom.deleteMany({
      where: { id: roomId, ...(isChatAdmin ? {} : { createdById: userId }) },
    });
    return result.count > 0;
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

  async updateMessage(
    roomId: string,
    messageId: string,
    userId: string,
    text: string
  ): Promise<ChatMessage | null> {
    const result = await prisma.message.updateMany({
      where: { id: messageId, roomId, userId },
      data: { text, editedAt: new Date() },
    });
    return result.count > 0 ? this.findById(messageId) : null;
  }

  async deleteMessage(
    roomId: string,
    messageId: string,
    userId: string
  ): Promise<boolean> {
    const result = await prisma.message.deleteMany({
      where: { id: messageId, roomId, userId },
    });
    return result.count > 0;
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
  editedAt: Date | null;
  user: { id: string; name: string | null; image: string | null };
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
    editedAt: message.editedAt?.toISOString() ?? null,
    author: {
      id: message.user.id,
      firstName,
      lastName: lastName.join(' '),
      image: message.user.image,
    },
  };
};
