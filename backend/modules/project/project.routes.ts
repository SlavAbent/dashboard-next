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
import { FolderController } from '../folder/folder.controller.ts';
import { FolderRepository } from '../folder/folder.repository.ts';
import { createFolderRouter } from '../folder/folder.routes.ts';
import { FolderService } from '../folder/folder.service.ts';
import { TaskController } from '../task/task.controller.ts';
import { TaskRepository } from '../task/task.repository.ts';
import { createTaskRouter } from '../task/task.routes.ts';
import { TaskService } from '../task/task.service.ts';

const nameSchema = z
  .object({ name: z.string().trim().min(1).max(120) })
  .strict();
const idSchema = z.object({ id: z.string().min(1).max(128) });
const ownerId = (req: Request) => (req as AuthenticatedRequest).user.id;

export const createProjectRouter = () => {
  const router = Router();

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
      where: { ownerId: userId },
      orderBy: { createdAt: 'asc' },
    });
    res.json(
      projects.map((project) => ({
        ...project,
        isOwner: project.ownerId === userId,
      }))
    );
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
