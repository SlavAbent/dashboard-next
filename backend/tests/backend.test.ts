import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';

import { Router } from 'express';

import { createApp } from '../app.ts';
import { createBoardRouter } from '../modules/board/board.routes.ts';
import { BoardService } from '../modules/board/board.service.ts';
import { boardTemplate } from '../modules/board/board.template.ts';
import type { BoardSnapshot } from '../modules/board/board.types.ts';
import {
  hashRoomPassword,
  verifyRoomPassword,
} from '../modules/chat/chat.password.ts';
import { ChatService } from '../modules/chat/chat.service.ts';
import { createFolderSchema } from '../modules/folder/folder.schemas.ts';
import { FolderService } from '../modules/folder/folder.service.ts';
import { createTaskSchema } from '../modules/task/task.schemas.ts';
import { TaskService } from '../modules/task/task.service.ts';
import { toDatabasePriority } from '../shared/schedule.ts';

const emptyBoard: BoardSnapshot = { columns: [], folders: [], tasks: [] };

test('Schedule helpers convert API priorities to database priorities', () => {
  assert.equal(toDatabasePriority('critical'), 'CRITICAL');
  assert.equal(toDatabasePriority(undefined), undefined);
});

test('Task and folder schemas validate schedule ranges and priorities', () => {
  const schedule = {
    startDate: '2026-11-05',
    endDate: '2026-11-12',
    priority: 'critical',
  };

  assert.equal(
    createFolderSchema.safeParse({
      columnId: 'upcoming',
      title: 'Release',
      order: 1,
      ...schedule,
    }).success,
    true
  );
  assert.equal(
    createTaskSchema.safeParse({
      taskFolderId: 'folder-1',
      text: 'Prepare release',
      tags: [],
      completed: false,
      order: 1,
      ...schedule,
    }).success,
    true
  );
  assert.equal(
    createTaskSchema.safeParse({
      taskFolderId: 'folder-1',
      text: 'Prepare release',
      tags: [],
      completed: false,
      order: 1,
      startDate: '2026-11-12',
      endDate: '2026-11-05',
      priority: 'high',
    }).success,
    false
  );
});

test('BoardService bootstraps a missing board exactly once', async () => {
  let snapshot: BoardSnapshot | null = null;
  let bootstrapCalls = 0;
  const repository = boardRepository({
    findSnapshot: async () => snapshot,
    createDefaultBoard: async () => {
      bootstrapCalls += 1;
      snapshot = emptyBoard;
    },
  });

  const board = await new BoardService(repository).getBoard('user-1');

  assert.deepEqual(board, emptyBoard);
  assert.equal(bootstrapCalls, 1);
});

test('New boards do not contain prefilled tasks', () => {
  assert.deepEqual(boardTemplate.tasks, []);
});

test('BoardService loads snapshots for the authenticated user only', async () => {
  const snapshots = new Map<string, BoardSnapshot>([
    ['user-1', { ...emptyBoard, tasks: [taskSnapshot('task-1')] }],
    ['user-2', { ...emptyBoard, tasks: [taskSnapshot('task-2')] }],
  ]);
  const repository = boardRepository({
    findSnapshot: async (userId) => snapshots.get(userId) ?? null,
  });
  const service = new BoardService(repository);

  const firstUserBoard = await service.getBoard('user-1');
  const secondUserBoard = await service.getBoard('user-2');

  assert.deepEqual(
    firstUserBoard.tasks.map((task) => task.id),
    ['task-1']
  );
  assert.deepEqual(
    secondUserBoard.tasks.map((task) => task.id),
    ['task-2']
  );
});

test('FolderService hides missing and foreign resources behind NOT_FOUND', async () => {
  const service = new FolderService({
    create: async () => null,
    update: async () => null,
    move: async () => null,
    delete: async () => false,
  });

  await assert.rejects(
    () => service.deleteFolder('user-1', 'foreign-folder'),
    (error: unknown) =>
      error instanceof Error && 'code' in error && error.code === 'NOT_FOUND'
  );
});

test('TaskService hides missing and foreign resources behind NOT_FOUND', async () => {
  const service = new TaskService({
    hasDuplicateName: async () => false,
    create: async () => null,
    update: async () => null,
    move: async () => null,
    delete: async () => false,
  });

  await assert.rejects(
    () => service.deleteTask('user-1', 'foreign-task'),
    (error: unknown) =>
      error instanceof Error && 'code' in error && error.code === 'NOT_FOUND'
  );
});

test('TaskService rejects duplicate task names without creating a task', async () => {
  let createCalls = 0;
  const service = new TaskService({
    hasDuplicateName: async () => true,
    create: async () => {
      createCalls += 1;
      return null;
    },
    update: async () => null,
    move: async () => null,
    delete: async () => false,
  });

  await assert.rejects(
    () =>
      service.createTask('user-1', {
        taskFolderId: 'folder-1',
        text: 'Duplicate',
        tags: [],
        completed: false,
        order: 1,
        startDate: null,
        endDate: null,
        priority: 'none',
      }),
    (error: unknown) =>
      error instanceof Error &&
      'code' in error &&
      error.code === 'TASK_NAME_CONFLICT'
  );
  assert.equal(createCalls, 0);
});

test('ChatService trims and validates message text before persistence', async () => {
  let persistedText = '';
  let persistedRoomId = '';
  const service = new ChatService(
    chatRepository({
      create: async (userId, roomId, text) => {
        persistedRoomId = roomId;
        persistedText = text;
        return {
          id: 'message-1',
          roomId,
          userId,
          text,
          createdAt: new Date(0).toISOString(),
          editedAt: null,
          author: { id: userId, firstName: 'Test', lastName: 'User' },
        };
      },
    })
  );

  await service.createMessage('user-1', {
    roomId: 'room-1',
    text: '  hello  ',
  });
  assert.equal(persistedRoomId, 'room-1');
  assert.equal(persistedText, 'hello');
  await assert.rejects(() =>
    service.createMessage('user-1', { roomId: 'room-1', text: '   ' })
  );
});

test('ChatService accepts a valid room password and persists membership', async () => {
  const passwordHash = await hashRoomPassword('password-123');
  let addedMember: { roomId: string; userId: string } | undefined;
  const service = new ChatService(
    chatRepository({
      findRoomPassword: async () => ({ passwordHash }),
      addMember: async (roomId, userId) => {
        addedMember = { roomId, userId };
      },
    })
  );

  await service.joinRoom('user-1', 'room-1', { password: 'password-123' });

  assert.deepEqual(addedMember, { roomId: 'room-1', userId: 'user-1' });
});

test('ChatService lets a chat admin join a room without its password', async () => {
  let addedMember: { roomId: string; userId: string } | undefined;
  const service = new ChatService(
    chatRepository({
      findRoomPassword: async () => ({ passwordHash: 'unreadable-for-admin' }),
      addMember: async (roomId, userId) => {
        addedMember = { roomId, userId };
      },
    })
  );

  await service.joinRoom('admin-1', 'room-1', {}, true);

  assert.deepEqual(addedMember, { roomId: 'room-1', userId: 'admin-1' });
});

test('ChatService permits chat admins to delete any room', async () => {
  let deleteArguments: unknown[] = [];
  const service = new ChatService(
    chatRepository({
      deleteRoom: async (...args) => {
        deleteArguments = args;
        return true;
      },
    })
  );

  await service.deleteRoom('admin-1', 'room-owned-by-someone-else', true);

  assert.deepEqual(deleteArguments, [
    'room-owned-by-someone-else',
    'admin-1',
    true,
  ]);
});

test('ChatService gives the chat admin room access without membership', async () => {
  let membershipChecks = 0;
  const service = new ChatService(
    chatRepository({
      isMember: async () => {
        membershipChecks += 1;
        return false;
      },
      findAll: async () => [],
    })
  );

  assert.deepEqual(await service.getMessages('admin-1', 'room-1', true), []);
  assert.equal(membershipChecks, 0);
});

test('ChatService stores a salted room password hash instead of plaintext', async () => {
  let storedPassword = '';
  const service = new ChatService(
    chatRepository({
      createRoom: async (userId, name, passwordHash) => {
        storedPassword = passwordHash;
        return {
          id: 'room-1',
          name,
          isMember: true,
          isOwner: true,
        };
      },
    })
  );

  await service.createRoom('user-1', {
    name: 'Private',
    password: 'password-123',
  });

  assert.notEqual(storedPassword, 'password-123');
  assert.equal(await verifyRoomPassword('password-123', storedPassword), true);
});

test('ChatService rejects an invalid room password', async () => {
  const passwordHash = await hashRoomPassword('password-123');
  let addMemberCalls = 0;
  const service = new ChatService(
    chatRepository({
      findRoomPassword: async () => ({ passwordHash }),
      addMember: async () => {
        addMemberCalls += 1;
      },
    })
  );

  await assert.rejects(
    () => service.joinRoom('user-1', 'room-1', { password: 'incorrect' }),
    (error: unknown) =>
      error instanceof Error &&
      'code' in error &&
      error.code === 'INVALID_ROOM_PASSWORD'
  );
  assert.equal(addMemberCalls, 0);
});

test('ChatService restricts room management to its owner', async () => {
  const service = new ChatService(
    chatRepository({
      renameRoom: async () => null,
      deleteRoom: async () => false,
    })
  );

  await assert.rejects(
    () => service.renameRoom('user-2', 'room-1', { name: 'Renamed' }),
    isNotFound
  );
  await assert.rejects(
    () => service.deleteRoom('user-2', 'room-1'),
    isNotFound
  );
});

test('ChatService prevents the owner from leaving an orphaned room', async () => {
  const service = new ChatService(
    chatRepository({ leaveRoom: async () => 'owner' })
  );

  await assert.rejects(
    () => service.leaveRoom('user-1', 'room-1'),
    (error: unknown) =>
      error instanceof Error &&
      'code' in error &&
      error.code === 'ROOM_OWNER_CANNOT_LEAVE'
  );
});

test('ChatService edits and deletes only messages owned by the user', async () => {
  const service = new ChatService(
    chatRepository({
      updateMessage: async () => null,
      deleteMessage: async () => false,
    })
  );

  await assert.rejects(
    () =>
      service.updateMessage('user-2', 'room-1', 'message-1', {
        text: 'Changed',
      }),
    isNotFound
  );
  await assert.rejects(
    () => service.deleteMessage('user-2', 'room-1', 'message-1'),
    isNotFound
  );
});

test('Express API authenticates protected routes and leaves health public', async () => {
  const boardRouter = Router();
  boardRouter.get('/', (req, res) => {
    res.json({
      userId: (req as typeof req & { user: { id: string } }).user.id,
    });
  });
  const chatRouter = Router();
  const app = createApp({
    resolveSession: async (cookie) =>
      cookie ? { id: 'user-1', name: 'Test User' } : null,
    boardRouter,
    chatRouter,
  });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const origin = `http://127.0.0.1:${address.port}`;

  try {
    const health = await fetch(`${origin}/health`);
    assert.equal(health.status, 200);

    const unauthorized = await fetch(`${origin}/api/v1/board`);
    assert.equal(unauthorized.status, 401);

    const authorized = await fetch(`${origin}/api/v1/board`, {
      headers: { cookie: 'session=test' },
    });
    assert.equal(authorized.status, 200);
    assert.deepEqual(await authorized.json(), { userId: 'user-1' });
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});

test('Board router preserves folder and task API prefixes', async () => {
  const folderRouter = Router();
  folderRouter.get('/route-check', (_req, res) => res.sendStatus(204));
  const taskRouter = Router();
  taskRouter.get('/route-check', (_req, res) => res.sendStatus(204));
  const app = createApp({
    resolveSession: async () => ({ id: 'user-1', name: 'Test User' }),
    boardRouter: createBoardRouter(undefined, folderRouter, taskRouter),
    chatRouter: Router(),
  });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const origin = `http://127.0.0.1:${address.port}`;

  try {
    const folderResponse = await fetch(
      `${origin}/api/v1/board/folders/route-check`
    );
    const taskResponse = await fetch(
      `${origin}/api/v1/board/tasks/route-check`
    );

    assert.equal(folderResponse.status, 204);
    assert.equal(taskResponse.status, 204);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});

const boardRepository = (
  overrides: Partial<ConstructorParameters<typeof BoardService>[0]> = {}
): NonNullable<ConstructorParameters<typeof BoardService>[0]> => ({
  findSnapshot: async () => emptyBoard,
  createDefaultBoard: async () => undefined,
  ...overrides,
});

const taskSnapshot = (id: string): BoardSnapshot['tasks'][number] => ({
  id,
  text: id,
  tags: [],
  completed: false,
  taskFolderId: `folder-${id}`,
  order: 1,
  startDate: null,
  endDate: null,
  priority: 'none',
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
});

const chatRepository = (
  overrides: Partial<ConstructorParameters<typeof ChatService>[0]> = {}
): NonNullable<ConstructorParameters<typeof ChatService>[0]> => ({
  findRooms: async () => [],
  createRoom: async (_userId, name) => ({
    id: 'room-1',
    name,
    isMember: true,
    isOwner: true,
  }),
  findRoomPassword: async () => null,
  addMember: async () => undefined,
  leaveRoom: async () => 'left',
  renameRoom: async (roomId, _userId, name) => ({ id: roomId, name }),
  deleteRoom: async () => true,
  reviewRoom: async () => true,
  isMember: async () => true,
  isApproved: async () => true,
  findAll: async () => [],
  findRecentForUser: async () => [],
  create: async (userId, roomId, text) => ({
    id: 'message-1',
    roomId,
    userId,
    text,
    createdAt: new Date(0).toISOString(),
    editedAt: null,
    author: { id: userId, firstName: 'Test', lastName: 'User' },
  }),
  updateMessage: async (roomId, messageId, userId, text) => ({
    id: messageId,
    roomId,
    userId,
    text,
    createdAt: new Date(0).toISOString(),
    editedAt: new Date(1).toISOString(),
    author: { id: userId, firstName: 'Test', lastName: 'User' },
  }),
  deleteMessage: async () => true,
  ...overrides,
});

const isNotFound = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'NOT_FOUND';
