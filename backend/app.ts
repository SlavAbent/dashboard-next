import express, { type Router } from 'express';

import { prisma } from '../lib/prisma.ts';
import { createBoardRouter } from './modules/board/board.routes.ts';
import {
  type ChatAdminResolver,
  createChatAdminResolver,
} from './modules/chat/chat.admin.ts';
import { ChatController } from './modules/chat/chat.controller.ts';
import type { ChatEventBus } from './modules/chat/chat.events.ts';
import { createChatRouter } from './modules/chat/chat.routes.ts';
import { ChatService } from './modules/chat/chat.service.ts';
import { createProjectRouter } from './modules/project/project.routes.ts';
import {
  createAuthMiddleware,
  type SessionResolver,
} from './shared/auth/session.ts';
import { errorHandler } from './shared/http/error-handler.ts';

type AppDependencies = {
  resolveSession: SessionResolver;
  boardRouter?: Router;
  chatRouter?: Router;
  chatEvents?: ChatEventBus;
  isChatAdmin?: ChatAdminResolver;
};

export const createApp = ({
  resolveSession,
  boardRouter = createBoardRouter(),
  chatRouter,
  chatEvents,
  isChatAdmin = createChatAdminResolver([]),
}: AppDependencies) => {
  const app = express();
  const resolvedChatRouter =
    chatRouter ??
    createChatRouter(
      new ChatController(new ChatService(undefined, chatEvents), isChatAdmin)
    );

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/v1/cron/cleanup-projects', async (req, res) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
      res.sendStatus(401);
      return;
    }
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await prisma.project.deleteMany({
      where: { archivedAt: { lte: cutoff } },
    });
    res.json({ deleted: result.count });
  });
  app.use(
    '/api/v1',
    express.json({ limit: '32kb' }),
    createAuthMiddleware(resolveSession)
  );
  app.use('/api/v1/board', boardRouter);
  app.use('/api/v1/chat', resolvedChatRouter);
  app.use('/api/v1/projects', createProjectRouter(chatEvents, isChatAdmin));
  app.use(errorHandler);

  return app;
};
