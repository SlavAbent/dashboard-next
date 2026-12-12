import { type Request, Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../../lib/prisma.ts';
import type { AuthenticatedRequest } from '../../shared/auth/session.ts';
import { notFound } from '../../shared/errors/app-error.ts';
import type { ChatAdminResolver } from '../chat/chat.admin.ts';
import type { ChatEventBus } from '../chat/chat.events.ts';
import { hashRoomPassword, verifyRoomPassword } from '../chat/chat.password.ts';

const params = z.object({
  id: z.string().min(1).max(128),
  groupId: z.string().min(1).max(128).optional(),
  messageId: z.string().min(1).max(128).optional(),
});
const userId = (req: Request) => (req as AuthenticatedRequest).user.id;
const name = z.object({ name: z.string().trim().min(1).max(80) }).strict();
const text = z.object({ text: z.string().trim().min(1).max(4000) }).strict();
const password = z.string().min(8).max(128);
const roomInput = z
  .object({ name: z.string().trim().min(1).max(80), password })
  .strict();
const passwordInput = z.object({ password }).strict();

export const createProjectChatRouter = (
  events?: ChatEventBus,
  isChatAdmin: ChatAdminResolver = () => false
) => {
  const router = Router({ mergeParams: true });
  router.use(async (req, _res, next) => {
    try {
      const { id } = params.parse(req.params);
      const uid = userId(req);
      const project = await prisma.project.findFirst({
        where: {
          id,
          archivedAt: null,
          ...(isChatAdmin((req as AuthenticatedRequest).user)
            ? {}
            : {
                OR: [
                  { ownerId: uid },
                  { members: { some: { userId: uid, status: 'ACCEPTED' } } },
                ],
              }),
        },
        select: { id: true },
      });
      if (!project) throw notFound('Project');
      next();
    } catch (error) {
      next(error);
    }
  });
  const memberRoom = async (
    id: string,
    groupId: string | undefined,
    uid: string
  ) => {
    const room = await prisma.projectChatGroup.findFirst({
      where: {
        id: groupId,
        projectId: id,
        OR: [{ createdById: uid }, { members: { some: { userId: uid } } }],
      },
      select: { id: true },
    });
    if (!room) throw notFound('Room');
    return room;
  };
  router.get('/rooms', async (req, res) => {
    const { id } = params.parse(req.params);
    const uid = userId(req);
    const rooms = await prisma.projectChatGroup.findMany({
      where: { projectId: id },
      select: {
        id: true,
        name: true,
        createdById: true,
        passwordHash: true,
        members: { where: { userId: uid }, select: { userId: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(
      rooms.map((room) => ({
        id: room.id,
        name: room.name,
        isOwner: room.createdById === uid,
        isMember: room.createdById === uid || room.members.length > 0,
        hasPassword: !!room.passwordHash,
        canEnterWithoutPassword: isChatAdmin(
          (req as AuthenticatedRequest).user
        ),
      }))
    );
  });
  router.post('/rooms', async (req, res) => {
    const { id } = params.parse(req.params);
    const input = roomInput.parse(req.body);
    const uid = userId(req);
    const room = await prisma.projectChatGroup.create({
      data: {
        projectId: id,
        createdById: uid,
        name: input.name,
        passwordHash: await hashRoomPassword(input.password),
        members: { create: { userId: uid } },
      },
      select: { id: true, name: true },
    });
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res
      .status(201)
      .json({ ...room, isOwner: true, isMember: true, hasPassword: true });
  });
  router.post('/rooms/:groupId/join', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    const input = passwordInput.parse(req.body);
    const room = await prisma.projectChatGroup.findFirst({
      where: { id: groupId, projectId: id },
      select: { id: true, passwordHash: true },
    });
    if (
      !room?.passwordHash ||
      !(await verifyRoomPassword(input.password, room.passwordHash))
    )
      throw notFound('Room');
    await prisma.projectChatGroupMember.upsert({
      where: { groupId_userId: { groupId: room.id, userId: userId(req) } },
      create: { groupId: room.id, userId: userId(req) },
      update: {},
    });
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.post('/rooms/:groupId/join-as-admin', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    if (!isChatAdmin((req as Request as AuthenticatedRequest).user))
      throw notFound('Room');
    const room = await prisma.projectChatGroup.findFirst({
      where: { id: groupId, projectId: id },
      select: { id: true },
    });
    if (!room) throw notFound('Room');
    await prisma.projectChatGroupMember.upsert({
      where: { groupId_userId: { groupId: room.id, userId: userId(req) } },
      create: { groupId: room.id, userId: userId(req) },
      update: {},
    });
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.patch('/rooms/:groupId/password', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    const input = passwordInput.parse(req.body);
    const result = await prisma.projectChatGroup.updateMany({
      where: {
        id: groupId,
        projectId: id,
        createdById: userId(req),
        passwordHash: null,
      },
      data: { passwordHash: await hashRoomPassword(input.password) },
    });
    if (!result.count) throw notFound('Room');
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.patch('/rooms/:groupId', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    const input = name.parse(req.body);
    const result = await prisma.projectChatGroup.updateMany({
      where: { id: groupId, projectId: id, createdById: userId(req) },
      data: input,
    });
    if (!result.count) throw notFound('Room');
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.delete('/rooms/:groupId', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    const result = await prisma.projectChatGroup.deleteMany({
      where: { id: groupId, projectId: id, createdById: userId(req) },
    });
    if (!result.count) throw notFound('Room');
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.get('/rooms/:groupId/messages', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    await memberRoom(id, groupId, userId(req));
    res.json(
      await prisma.projectMessage.findMany({
        where: { projectId: id, groupId },
        select: {
          id: true,
          userId: true,
          text: true,
          createdAt: true,
          user: { select: { name: true } },
        },
        orderBy: { createdAt: 'asc' },
      })
    );
  });
  router.post('/rooms/:groupId/messages', async (req, res) => {
    const { id, groupId } = params.parse(req.params);
    const input = text.parse(req.body);
    const room = await memberRoom(id, groupId, userId(req));
    const message = await prisma.projectMessage.create({
      data: {
        projectId: id,
        groupId: room.id,
        userId: userId(req),
        text: input.text,
      },
      select: {
        id: true,
        userId: true,
        text: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    });
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.status(201).json(message);
  });
  router.patch('/rooms/:groupId/messages/:messageId', async (req, res) => {
    const { id, groupId, messageId } = params.parse(req.params);
    const input = text.parse(req.body);
    await memberRoom(id, groupId, userId(req));
    const result = await prisma.projectMessage.updateMany({
      where: { id: messageId, projectId: id, groupId, userId: userId(req) },
      data: input,
    });
    if (!result.count) throw notFound('Message');
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  router.delete('/rooms/:groupId/messages/:messageId', async (req, res) => {
    const { id, groupId, messageId } = params.parse(req.params);
    await memberRoom(id, groupId, userId(req));
    const result = await prisma.projectMessage.deleteMany({
      where: { id: messageId, projectId: id, groupId, userId: userId(req) },
    });
    if (!result.count) throw notFound('Message');
    await events?.publish({ type: 'project-chat-changed', projectId: id });
    res.sendStatus(204);
  });
  return router;
};
