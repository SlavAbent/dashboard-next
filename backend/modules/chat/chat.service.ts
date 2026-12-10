import { z } from 'zod';

import { AppError, notFound } from '../../shared/errors/app-error.ts';
import { hashRoomPassword, verifyRoomPassword } from './chat.password.ts';
import { ChatRepository } from './chat.repository.ts';

const roomIdSchema = z.string().trim().min(1).max(128);
const passwordSchema = z.string().min(8).max(128);
const createRoomSchema = z.object({
  name: z.string().trim().min(1).max(80),
  password: passwordSchema,
});
const joinRoomSchema = z.object({ password: passwordSchema });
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
    | 'isMember'
    | 'findAll'
    | 'findRecentForUser'
    | 'create'
  >;

  constructor(repository: ChatService['repository'] = new ChatRepository()) {
    this.repository = repository;
  }

  getRooms(userId: string) {
    return this.repository.findRooms(userId);
  }

  async createRoom(userId: string, input: unknown) {
    const { name, password } = createRoomSchema.parse(input);
    const passwordHash = await hashRoomPassword(password);
    return this.repository.createRoom(userId, name, passwordHash);
  }

  async joinRoom(userId: string, roomIdInput: unknown, input: unknown) {
    const roomId = roomIdSchema.parse(roomIdInput);
    const { password } = joinRoomSchema.parse(input);
    const room = await this.repository.findRoomPassword(roomId);
    if (!room) throw notFound('Chat room');

    if (!(await verifyRoomPassword(password, room.passwordHash))) {
      throw new AppError(403, 'INVALID_ROOM_PASSWORD', 'Invalid room password');
    }

    await this.repository.addMember(roomId, userId);
  }

  async ensureMember(userId: string, roomIdInput: unknown) {
    const roomId = roomIdSchema.parse(roomIdInput);
    if (!(await this.repository.isMember(roomId, userId))) {
      throw new AppError(403, 'ROOM_ACCESS_DENIED', 'Room access denied');
    }
    return roomId;
  }

  async getMessages(userId: string, roomIdInput: unknown) {
    const roomId = await this.ensureMember(userId, roomIdInput);
    return this.repository.findAll(roomId);
  }

  getRecentMessages(userId: string) {
    return this.repository.findRecentForUser(userId, 3);
  }

  async createMessage(userId: string, input: unknown) {
    const { roomId, text } = messageSchema.parse(input);
    await this.ensureMember(userId, roomId);
    return this.repository.create(userId, roomId, text);
  }
}
