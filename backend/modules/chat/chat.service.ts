import { z } from 'zod';

import { AppError, conflict, notFound } from '../../shared/errors/app-error.ts';
import type { ChatEventBus } from './chat.events.ts';
import { hashRoomPassword, verifyRoomPassword } from './chat.password.ts';
import { ChatRepository } from './chat.repository.ts';

const roomIdSchema = z.string().trim().min(1).max(128);
const passwordSchema = z.string().min(8).max(128);
const createRoomSchema = z.object({
  name: z.string().trim().min(1).max(80),
  password: passwordSchema,
});
const joinRoomSchema = z.object({ password: passwordSchema });
const renameRoomSchema = z.object({ name: z.string().trim().min(1).max(80) });
const messageSchema = z.object({
  roomId: roomIdSchema,
  text: z.string().trim().min(1).max(2000),
});

export class ChatService {
  private readonly repository: Pick<
    ChatRepository,
    | 'findRooms'
    | 'createRoom'
    | 'findRoomPassword'
    | 'addMember'
    | 'leaveRoom'
    | 'renameRoom'
    | 'deleteRoom'
    | 'reviewRoom'
    | 'isApproved'
    | 'isMember'
    | 'findAll'
    | 'findRecentForUser'
    | 'create'
    | 'updateMessage'
    | 'deleteMessage'
  >;
  private readonly events?: Pick<ChatEventBus, 'publish'>;

  constructor(
    repository: ChatService['repository'] = new ChatRepository(),
    events?: Pick<ChatEventBus, 'publish'>
  ) {
    this.repository = repository;
    this.events = events;
  }

  async getRooms(userId: string, isChatAdmin = false) {
    const rooms = await this.repository.findRooms(userId, isChatAdmin);
    return rooms.map((room) => ({ ...room, isChatAdmin }));
  }

  async createRoom(
    userId: string,
    input: unknown,
    isChatAdmin = false,
    canApproveRooms = false
  ) {
    const { name, password } = createRoomSchema.parse(input);
    const passwordHash = await hashRoomPassword(password);
    const room = await this.repository.createRoom(
      userId,
      name,
      passwordHash,
      canApproveRooms
    );
    if (room.isPending) {
      await this.events?.publish({
        type: 'room-requested',
        room: { id: room.id, name: room.name },
      });
    }
    return { ...room, isChatAdmin };
  }

  async reviewRoom(
    roomIdInput: unknown,
    input: unknown,
    canApproveRooms = false
  ) {
    if (!canApproveRooms) {
      throw new AppError(403, 'CHAT_ADMIN_REQUIRED', 'Chat admin required');
    }
    const roomId = roomIdSchema.parse(roomIdInput);
    const { approved } = z.object({ approved: z.boolean() }).parse(input);
    if (!(await this.repository.reviewRoom(roomId, approved))) {
      throw notFound('Pending chat room');
    }
    await this.events?.publish({ type: 'room-reviewed', roomId, approved });
  }

  async joinRoom(
    userId: string,
    roomIdInput: unknown,
    input: unknown,
    isChatAdmin = false
  ) {
    const roomId = roomIdSchema.parse(roomIdInput);
    const room = await this.repository.findRoomPassword(roomId);
    if (!room) throw notFound('Chat room');

    if (!isChatAdmin) {
      const { password } = joinRoomSchema.parse(input);
      if (!(await verifyRoomPassword(password, room.passwordHash))) {
        throw new AppError(
          403,
          'INVALID_ROOM_PASSWORD',
          'Invalid room password'
        );
      }
    }

    await this.repository.addMember(roomId, userId);
  }

  async leaveRoom(userId: string, roomIdInput: unknown) {
    const roomId = roomIdSchema.parse(roomIdInput);
    const result = await this.repository.leaveRoom(roomId, userId);
    if (result === 'owner') {
      throw conflict(
        'ROOM_OWNER_CANNOT_LEAVE',
        'The room owner must delete the room'
      );
    }
    if (result === 'not-member') throw notFound('Chat room membership');
  }

  async renameRoom(userId: string, roomIdInput: unknown, input: unknown) {
    const roomId = roomIdSchema.parse(roomIdInput);
    const { name } = renameRoomSchema.parse(input);
    const room = await this.repository.renameRoom(roomId, userId, name);
    if (!room) throw notFound('Chat room');
    await this.events?.publish({ type: 'room-renamed', room });
    return room;
  }

  async deleteRoom(userId: string, roomIdInput: unknown, isChatAdmin = false) {
    const roomId = roomIdSchema.parse(roomIdInput);
    if (!(await this.repository.deleteRoom(roomId, userId, isChatAdmin))) {
      throw notFound('Chat room');
    }
    await this.events?.publish({ type: 'room-deleted', roomId });
  }

  async ensureMember(
    userId: string,
    roomIdInput: unknown,
    isChatAdmin = false
  ) {
    const roomId = roomIdSchema.parse(roomIdInput);
    if (!(await this.repository.isApproved(roomId))) {
      throw notFound('Chat room');
    }
    if (!isChatAdmin && !(await this.repository.isMember(roomId, userId))) {
      throw new AppError(403, 'ROOM_ACCESS_DENIED', 'Room access denied');
    }
    return roomId;
  }

  async getMessages(userId: string, roomIdInput: unknown, isChatAdmin = false) {
    const roomId = await this.ensureMember(userId, roomIdInput, isChatAdmin);
    return this.repository.findAll(roomId);
  }

  getRecentMessages(userId: string) {
    return this.repository.findRecentForUser(userId, 3);
  }

  async createMessage(userId: string, input: unknown) {
    const { roomId, text } = messageSchema.parse(input);
    await this.ensureMember(userId, roomId);
    const message = await this.repository.create(userId, roomId, text);
    await this.events?.publish({ type: 'message-created', message });
    return message;
  }

  async updateMessage(
    userId: string,
    roomIdInput: unknown,
    messageIdInput: unknown,
    input: unknown
  ) {
    const roomId = await this.ensureMember(userId, roomIdInput);
    const messageId = roomIdSchema.parse(messageIdInput);
    const { text } = messageSchema.pick({ text: true }).parse(input);
    const message = await this.repository.updateMessage(
      roomId,
      messageId,
      userId,
      text
    );
    if (!message) throw notFound('Chat message');
    await this.events?.publish({ type: 'message-updated', message });
    return message;
  }

  async deleteMessage(
    userId: string,
    roomIdInput: unknown,
    messageIdInput: unknown
  ) {
    const roomId = await this.ensureMember(userId, roomIdInput);
    const messageId = roomIdSchema.parse(messageIdInput);
    if (!(await this.repository.deleteMessage(roomId, messageId, userId))) {
      throw notFound('Chat message');
    }
    await this.events?.publish({
      type: 'message-deleted',
      roomId,
      messageId,
    });
  }
}
