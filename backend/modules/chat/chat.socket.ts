import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { prisma } from '../../../lib/prisma.ts';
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
    if (event.type === 'project-chat-changed') {
      void (async () => {
        const sockets = await io
          .in(`project-chat:${event.projectId}`)
          .fetchSockets();
        for (const socket of sockets) {
          const userId = socket.data.user.id;
          const project = await prisma.project.findFirst({
            where: {
              id: event.projectId,
              archivedAt: null,
              ...(isChatAdmin(socket.data.user)
                ? {}
                : {
                    OR: [
                      { ownerId: userId },
                      { members: { some: { userId, status: 'ACCEPTED' } } },
                    ],
                  }),
            },
            select: { id: true },
          });
          if (project)
            socket.emit('project-chat-changed', { projectId: event.projectId });
          else await socket.leave(`project-chat:${event.projectId}`);
        }
      })().catch((error) => console.error('Project chat event failed:', error));
      return;
    }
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
      'join-project-chat',
      async (
        input: { projectId?: unknown },
        acknowledge?: SocketAcknowledgement
      ) => {
        try {
          if (
            typeof input?.projectId !== 'string' ||
            input.projectId.length > 128
          )
            throw new Error('Invalid project');
          const uid = socket.data.user.id;
          const project = await prisma.project.findFirst({
            where: {
              id: input.projectId,
              archivedAt: null,
              ...(isChatAdmin(socket.data.user)
                ? {}
                : {
                    OR: [
                      { ownerId: uid },
                      {
                        members: { some: { userId: uid, status: 'ACCEPTED' } },
                      },
                    ],
                  }),
            },
            select: { id: true },
          });
          if (!project) throw new Error('Access denied');
          await socket.join(`project-chat:${input.projectId}`);
          acknowledge?.({ ok: true });
        } catch {
          acknowledge?.({ ok: false, error: 'ROOM_ACCESS_DENIED' });
        }
      }
    );
    socket.on('leave-project-chat', (input: { projectId?: unknown }) => {
      if (typeof input?.projectId === 'string')
        void socket.leave(`project-chat:${input.projectId}`);
    });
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
