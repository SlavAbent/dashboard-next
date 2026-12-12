import type { Request } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../../lib/prisma.ts';
import type { AuthenticatedRequest } from '../../shared/auth/session.ts';
import { conflict, notFound } from '../../shared/errors/app-error.ts';
import { BoardController } from '../board/board.controller.ts';
import { BoardRepository } from '../board/board.repository.ts';
import { createBoardRouter } from '../board/board.routes.ts';
import { BoardService } from '../board/board.service.ts';
import type { ChatAdminResolver } from '../chat/chat.admin.ts';
import type { ChatEventBus } from '../chat/chat.events.ts';
import { FolderController } from '../folder/folder.controller.ts';
import { FolderRepository } from '../folder/folder.repository.ts';
import { createFolderRouter } from '../folder/folder.routes.ts';
import { FolderService } from '../folder/folder.service.ts';
import { TaskController } from '../task/task.controller.ts';
import { TaskRepository } from '../task/task.repository.ts';
import { createTaskRouter } from '../task/task.routes.ts';
import { TaskService } from '../task/task.service.ts';
import { createProjectChatRouter } from './project-chat.routes.ts';

const nameSchema = z
  .object({ name: z.string().trim().min(1).max(120) })
  .strict();
const idSchema = z.object({ id: z.string().min(1).max(128) });
const ownerId = (req: Request) => (req as AuthenticatedRequest).user.id;

export const createProjectRouter = (
  events?: ChatEventBus,
  isChatAdmin?: ChatAdminResolver
) => {
  const router = Router();

  router.use('/:id/chat', createProjectChatRouter(events, isChatAdmin));

  router.use('/:id/board', async (req, res, next) => {
    try {
      const { id } = idSchema.parse(req.params);
      const project = await prisma.project.findFirst({
        where: { id, ownerId: ownerId(req), archivedAt: null },
        select: { id: true },
      });
      if (!project) throw notFound('Project');
      const board = new BoardController(
        new BoardService(new BoardRepository(id))
      );
      const folders = createFolderRouter(
        new FolderController(new FolderService(new FolderRepository(id)))
      );
      const tasks = createTaskRouter(
        new TaskController(new TaskService(new TaskRepository(id)))
      );
      createBoardRouter(board, folders, tasks)(req, res, next);
    } catch (error) {
      next(error);
    }
  });

  router.get('/', async (req, res) => {
    const userId = ownerId(req);
    const projects = await prisma.project.findMany({
      where: {
        ...(isChatAdmin?.((req as AuthenticatedRequest).user)
          ? { OR: [{ archivedAt: null }, { ownerId: userId }] }
          : {
              OR: [
                { ownerId: userId },
                {
                  archivedAt: null,
                  members: { some: { userId, status: 'ACCEPTED' } },
                },
              ],
            }),
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(
      projects.map((project) => ({
        ...project,
        isOwner: project.ownerId === userId,
      }))
    );
  });

  router.get('/invitations', async (req, res) => {
    const invitations = await prisma.projectMember.findMany({
      where: {
        userId: ownerId(req),
        status: 'PENDING',
        project: { archivedAt: null },
      },
      select: { projectId: true, project: { select: { name: true } } },
    });
    res.json(invitations);
  });

  router.post('/:id/invitations', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const { email } = z
      .object({ email: z.string().trim().email().max(254) })
      .strict()
      .parse(req.body);
    const project = await prisma.project.findFirst({
      where: { id, ownerId: ownerId(req), archivedAt: null },
      select: { ownerId: true },
    });
    if (!project) throw notFound('Project');
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (!user || user.id === project.ownerId) throw notFound('User');
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: id, userId: user.id } },
      create: { projectId: id, userId: user.id },
      update: {},
    });
    res.sendStatus(204);
  });

  router.post('/:id/invitations/accept', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const result = await prisma.projectMember.updateMany({
      where: {
        projectId: id,
        userId: ownerId(req),
        status: 'PENDING',
        project: { archivedAt: null },
      },
      data: { status: 'ACCEPTED' },
    });
    if (!result.count) throw notFound('Invitation');
    res.sendStatus(204);
  });

  router.post('/', async (req, res) => {
    const { name } = nameSchema.parse(req.body);
    const userId = ownerId(req);
    const project = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const count = await tx.project.count({
        where: { ownerId: userId, archivedAt: null },
      });
      if (count >= 5)
        throw conflict(
          'PROJECT_LIMIT',
          'Maximum number of active projects reached'
        );
      return tx.project.create({ data: { ownerId: userId, name } });
    });
    res.status(201).json(project);
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const { name } = nameSchema.parse(req.body);
    const result = await prisma.project.updateMany({
      where: { id, ownerId: ownerId(req), archivedAt: null },
      data: { name },
    });
    if (!result.count) throw notFound('Project');
    res.sendStatus(204);
  });

  router.delete('/:id', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const result = await prisma.project.updateMany({
      where: { id, ownerId: ownerId(req), archivedAt: null },
      data: { archivedAt: new Date() },
    });
    if (!result.count) throw notFound('Project');
    res.sendStatus(204);
  });

  router.delete('/:id/permanent', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const result = await prisma.project.deleteMany({
      where: { id, ownerId: ownerId(req), archivedAt: { not: null } },
    });
    if (!result.count) throw notFound('Archived project');
    res.sendStatus(204);
  });

  router.post('/:id/restore', async (req, res) => {
    const { id } = idSchema.parse(req.params);
    const userId = ownerId(req);
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const project = await tx.project.findFirst({
        where: { id, ownerId: userId, archivedAt: { not: null } },
      });
      if (
        !project ||
        !project.archivedAt ||
        project.archivedAt.getTime() <= Date.now() - 30 * 24 * 60 * 60 * 1000
      )
        throw notFound('Project');
      const count = await tx.project.count({
        where: { ownerId: userId, archivedAt: null },
      });
      if (count >= 5)
        throw conflict(
          'PROJECT_LIMIT',
          'Maximum number of active projects reached'
        );
      await tx.project.update({ where: { id }, data: { archivedAt: null } });
    });
    res.sendStatus(204);
  });

  return router;
};
