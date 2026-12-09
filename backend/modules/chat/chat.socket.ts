import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import type { SessionResolver } from '../../shared/auth/session.ts';
import { createChatBroadcast } from './chat.broadcast.ts';
import { ChatService } from './chat.service.ts';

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
        (message) => io.emit('receive-message', message),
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
    socket.on('send-message', async (message: unknown) => {
      try {
        const saved = await chatService.createMessage(
          socket.data.user.id,
          message
        );
        if (broadcast) {
          try {
            await broadcast.publish(saved.id);
          } catch {
            io.emit('receive-message', saved);
            console.error('Failed to notify other chat instances');
          }
        } else {
          io.emit('receive-message', saved);
        }
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    });
  });
};
