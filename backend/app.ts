import express, { type Router } from 'express';

import { createBoardRouter } from './modules/board/board.routes.ts';
import { ChatController } from './modules/chat/chat.controller.ts';
import type { ChatEventBus } from './modules/chat/chat.events.ts';
import { createChatRouter } from './modules/chat/chat.routes.ts';
import { ChatService } from './modules/chat/chat.service.ts';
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
};

export const createApp = ({
  resolveSession,
  boardRouter = createBoardRouter(),
  chatRouter,
  chatEvents,
}: AppDependencies) => {
  const app = express();
  const resolvedChatRouter =
    chatRouter ??
    createChatRouter(
      new ChatController(new ChatService(undefined, chatEvents))
    );

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use(
    '/api/v1',
    express.json({ limit: '32kb' }),
    createAuthMiddleware(resolveSession)
  );
  app.use('/api/v1/board', boardRouter);
  app.use('/api/v1/chat', resolvedChatRouter);
  app.use(errorHandler);

  return app;
};
