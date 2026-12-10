import { Router } from 'express';

import { ChatController } from './chat.controller.ts';

export const createChatRouter = (controller = new ChatController()) => {
  const router = Router();
  router.get('/rooms', controller.getRooms);
  router.post('/rooms', controller.createRoom);
  router.post('/rooms/:roomId/join', controller.joinRoom);
  router.get('/rooms/:roomId/messages', controller.getMessages);
  router.get('/recent', controller.getRecentMessages);
  return router;
};
