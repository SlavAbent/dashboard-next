import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import type { SessionResolver } from '../../shared/auth/session.ts';
import {
  type ChatAdminResolver,
  createChatAdminResolver,
} from './chat.admin.ts';
import { type ChatEventBus, createChatEventBus } from './chat.events.ts';
import { ChatService } from './chat.service.ts';

type SocketAcknowledgement = (result: {
  ok: boolean;
  error?: 'ROOM_ACCESS_DENIED' | 'MESSAGE_SEND_FAILED';
}) => void;

const roomChannel = (roomId: string) => `chat-room:${roomId}`;

export const attachChat = (
  httpServer: HttpServer,
  resolveSession: SessionResolver,
  allowedOrigins: string[],
  connectionString?: string,
  eventBus: ChatEventBus = createChatEventBus(connectionString),
  isChatAdmin: ChatAdminResolver = createChatAdminResolver([])
) => {
  const chatService = new ChatService();
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    allowRequest: (request, callback) => {
      const { origin } = request.headers;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  });
  eventBus.subscribe((event) => {
    if (event.type === 'message-created') {
      io.to(roomChannel(event.message.roomId)).emit(
        'receive-message',
        event.message
      );
      return;
    }
    if (event.type === 'message-updated') {
      io.to(roomChannel(event.message.roomId)).emit(
        'update-message',
        event.message
      );
      return;
    }
    if (event.type === 'message-deleted') {
      io.to(roomChannel(event.roomId)).emit('delete-message', {
        roomId: event.roomId,
        messageId: event.messageId,
      });
      return;
    }
    if (event.type === 'room-renamed') {
      io.emit('room-renamed', event.room);
      return;
    }
    if (event.type === 'room-requested') {
      io.emit('room-requested', event.room);
      return;
    }
    if (event.type === 'room-reviewed') {
      io.emit('room-reviewed', {
        roomId: event.roomId,
        approved: event.approved,
      });
      return;
    }

    io.emit('room-deleted', { roomId: event.roomId });
    io.in(roomChannel(event.roomId)).socketsLeave(roomChannel(event.roomId));
  });
  eventBus.onDisconnect(() => {
    for (const socket of io.sockets.sockets.values()) socket.conn.close();
  });

  io.use(async (socket, next) => {
    try {
      const user = await resolveSession(socket.handshake.headers.cookie);
      if (!user) return next(new Error('Authentication required'));
      await eventBus.connect();
      socket.data.user = user;
      next();
    } catch (error) {
      console.error('Socket authentication failed:', error);
      next(new Error('Authentication unavailable'));
    }
  });

  io.on('connection', (socket) => {
    socket.on(
      'join-room',
      async (
        input: { roomId?: unknown },
        acknowledge?: SocketAcknowledgement
      ) => {
        try {
          const roomId = await chatService.ensureMember(
            socket.data.user.id,
            input?.roomId,
            isChatAdmin(socket.data.user)
          );
          await socket.join(roomChannel(roomId));
          acknowledge?.({ ok: true });
        } catch {
          acknowledge?.({ ok: false, error: 'ROOM_ACCESS_DENIED' });
        }
      }
    );

    socket.on('leave-room', async (input: { roomId?: unknown }) => {
      if (typeof input?.roomId !== 'string') return;
      await socket.leave(roomChannel(input.roomId));
    });

    socket.on(
      'send-message',
      async (message: unknown, acknowledge?: SocketAcknowledgement) => {
        try {
          const saved = await chatService.createMessage(
            socket.data.user.id,
            message
          );
          await socket.join(roomChannel(saved.roomId));
          await eventBus.publish({ type: 'message-created', message: saved });

          acknowledge?.({ ok: true });
        } catch {
          acknowledge?.({ ok: false, error: 'MESSAGE_SEND_FAILED' });
        }
      }
    );
  });

  return io;
};
