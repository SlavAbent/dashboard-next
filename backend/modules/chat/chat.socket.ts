import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import type { SessionResolver } from '../../shared/auth/session.ts';
import { createChatBroadcast } from './chat.broadcast.ts';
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
  connectionString?: string
) => {
  const chatService = new ChatService();
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    allowRequest: (request, callback) => {
      const { origin } = request.headers;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  });
  const broadcast = connectionString
    ? createChatBroadcast(
        connectionString,
        (message) =>
          io.to(roomChannel(message.roomId)).emit('receive-message', message),
        () => {
          for (const socket of io.sockets.sockets.values()) socket.conn.close();
        }
      )
    : undefined;

  io.use(async (socket, next) => {
    try {
      const user = await resolveSession(socket.handshake.headers.cookie);
      if (!user) return next(new Error('Authentication required'));
      await broadcast?.subscribe();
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
            input?.roomId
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

          if (broadcast) {
            try {
              await broadcast.publish(saved.id);
            } catch {
              io.to(roomChannel(saved.roomId)).emit('receive-message', saved);
              console.error('Failed to notify other chat instances');
            }
          } else {
            io.to(roomChannel(saved.roomId)).emit('receive-message', saved);
          }
          acknowledge?.({ ok: true });
        } catch {
          acknowledge?.({ ok: false, error: 'MESSAGE_SEND_FAILED' });
        }
      }
    );
  });

  return io;
};
