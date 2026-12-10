import { Router } from 'express';

import { ChatController } from './chat.controller.ts';

export const createChatRouter = (controller = new ChatController()) => {
  const router = Router();
  router.get('/permissions', controller.getPermissions);
  router.get('/rooms', controller.getRooms);
  router.post('/rooms', controller.createRoom);
  router.patch('/rooms/:roomId/review', controller.reviewRoom);
  router.post('/rooms/:roomId/join', controller.joinRoom);
  router.delete('/rooms/:roomId/members/me', controller.leaveRoom);
  router.patch('/rooms/:roomId', controller.renameRoom);
  router.delete('/rooms/:roomId', controller.deleteRoom);
  router.get('/rooms/:roomId/messages', controller.getMessages);
  router.patch('/rooms/:roomId/messages/:messageId', controller.updateMessage);
  router.delete('/rooms/:roomId/messages/:messageId', controller.deleteMessage);
  router.get('/recent', controller.getRecentMessages);
  return router;
};
