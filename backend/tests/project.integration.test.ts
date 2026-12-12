import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import test from 'node:test';

import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

test(
  'project boards and chat are isolated',
  { skip: process.env.PROJECT_INTEGRATION !== '1' },
  async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (
      !databaseUrl ||
      !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
    )
      throw new Error('Project integration test requires a local database');
    const { prisma } = await import('../../lib/prisma.ts');
    const { createApp } = await import('../app.ts');
    const ownerId = `project-test-${randomUUID()}`;
    const guestId = `project-test-${randomUUID()}`;
    const server = createServer(
      createApp({
        isChatAdmin: (user) => user.id === ownerId,
        resolveSession: async (cookie) =>
          cookie === 'test=owner'
            ? { id: ownerId }
            : cookie === 'test=guest'
              ? { id: guestId }
              : null,
      })
    );
    await prisma.user.createMany({
      data: [
        { id: ownerId },
        { id: guestId, email: `${guestId}@example.invalid` },
      ],
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve)
    );
    const address = server.address();
    assert(address && typeof address === 'object');
    const origin = `http://127.0.0.1:${address.port}/api/v1/projects`;
    const call = (path: string, method = 'GET', body?: object, guest = false) =>
      fetch(`${origin}${path}`, {
        method,
        headers: {
          cookie: guest ? 'test=guest' : 'test=owner',
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    try {
      const first = await call('', 'POST', { name: 'First' });
      assert.equal(first.status, 201);
      const project = (await first.json()) as { id: string };
      const second = await call('', 'POST', { name: 'Second' });
      const other = (await second.json()) as { id: string };
      const concurrent = await Promise.all(
        Array.from({ length: 4 }, (_, index) =>
          call('', 'POST', { name: `Concurrent ${index}` })
        )
      );
      assert.deepEqual(
        concurrent.map((response) => response.status).sort(),
        [201, 201, 201, 409]
      );
      const board = await call(`/${project.id}/board`);
      assert.equal(board.status, 200);
      const snapshot = (await board.json()) as {
        columns: { id: string }[];
        folders: { id: string }[];
      };
      assert(snapshot.columns.length > 0);
      const folder = await call(`/${project.id}/board/folders`, 'POST', {
        columnId: snapshot.columns[0].id,
        title: 'Private folder',
        order: 10,
        startDate: null,
        endDate: null,
        priority: 'none',
      });
      assert.equal(folder.status, 201);
      const created = (await folder.json()) as { id: string };
      const task = await call(`/${project.id}/board/tasks`, 'POST', {
        taskFolderId: created.id,
        text: 'Task A',
        tags: [],
        completed: false,
        order: 1,
        startDate: null,
        endDate: null,
        priority: 'none',
      });
      assert.equal(task.status, 201);
      const taskId = ((await task.json()) as { id: string }).id;
      assert.equal(
        (await call(`/${other.id}/board/tasks/${taskId}`, 'DELETE')).status,
        404
      );
      assert.equal(
        (await call(`/${other.id}/board/folders/${created.id}`, 'DELETE'))
          .status,
        404
      );
      assert.equal(
        (await call(`/${project.id}/board`, 'GET', undefined, true)).status,
        404
      );
      assert.deepEqual(
        await (await call('', 'GET', undefined, true)).json(),
        []
      );
      assert.equal(
        (await call(`/${project.id}/messages`, 'GET', undefined, true)).status,
        404
      );
      assert.equal(
        (
          await call(`/${project.id}/invitations`, 'POST', {
            email: `${guestId}@example.invalid`,
          })
        ).status,
        204
      );
      assert.equal(
        (await call(`/${project.id}/chat/rooms`, 'GET', undefined, true))
          .status,
        404
      );
      assert.equal(
        (
          await call(
            `/${project.id}/invitations/accept`,
            'POST',
            undefined,
            true
          )
        ).status,
        204
      );
      const guestRoomResponse = await call(
        `/${project.id}/chat/rooms`,
        'POST',
        { name: 'Guest room', password: 'guest-password' },
        true
      );
      assert.equal(guestRoomResponse.status, 201);
      const guestRoom = (await guestRoomResponse.json()) as { id: string };
      const guestRoomPath = `/${project.id}/chat/rooms/${guestRoom.id}`;
      const ownerRooms = (await (
        await call(`/${project.id}/chat/rooms`)
      ).json()) as {
        id: string;
        isMember: boolean;
        canEnterWithoutPassword: boolean;
      }[];
      assert.equal(
        ownerRooms.find((item) => item.id === guestRoom.id)?.isMember,
        false
      );
      assert.equal(
        ownerRooms.find((item) => item.id === guestRoom.id)
          ?.canEnterWithoutPassword,
        true
      );
      assert.equal((await call(`${guestRoomPath}/messages`)).status, 404);
      assert.equal(
        (
          await call(
            `/${other.id}/chat/rooms/${guestRoom.id}/join-as-admin`,
            'POST'
          )
        ).status,
        404
      );
      assert.equal(
        (await call(`${guestRoomPath}/join-as-admin`, 'POST')).status,
        204
      );
      assert.equal((await call(`${guestRoomPath}/messages`)).status, 200);
      assert.equal((await call(`${guestRoomPath}/messages`)).status, 200);
      assert.equal((await call(`/${project.id}/members`)).status, 404);
      assert.equal((await call(`/${project.id}/messages`)).status, 404);
      assert.equal((await call(`/${project.id}/groups`)).status, 404);
      const roomResponse = await call(`/${project.id}/chat/rooms`, 'POST', {
        name: 'Room',
        password: 'secure-password',
      });
      assert.equal(roomResponse.status, 201);
      const room = (await roomResponse.json()) as { id: string };
      const roomsPath = `/${project.id}/chat/rooms/${room.id}`;
      assert.equal(
        (await call(`/${other.id}/chat/rooms/${room.id}/messages`)).status,
        404
      );
      assert.equal(
        (await call(`/${project.id}/chat/rooms`, 'GET', undefined, true))
          .status,
        200
      );
      assert.equal(
        (await call(`${roomsPath}/messages`, 'GET', undefined, true)).status,
        404
      );
      assert.equal(
        (await call(`${roomsPath}/join-as-admin`, 'POST', undefined, true))
          .status,
        404
      );
      assert.equal(
        (await call(`${roomsPath}/messages`, 'GET', undefined, true)).status,
        404
      );
      assert.equal(
        (
          await call(
            `${roomsPath}/join`,
            'POST',
            { password: 'wrong-password' },
            true
          )
        ).status,
        404
      );
      assert.equal(
        (
          await call(
            `${roomsPath}/join`,
            'POST',
            { password: 'secure-password' },
            true
          )
        ).status,
        204
      );
      assert.equal(
        (await call(`${roomsPath}/messages`, 'GET', undefined, true)).status,
        200
      );
      assert.equal(
        (await call(roomsPath, 'PATCH', { name: 'Forbidden' }, true)).status,
        404
      );
      assert.equal(
        (await call(roomsPath, 'PATCH', { name: 'Renamed' })).status,
        204
      );
      const messageResponse = await call(`${roomsPath}/messages`, 'POST', {
        text: 'Hello',
      });
      assert.equal(messageResponse.status, 201);
      const message = (await messageResponse.json()) as { id: string };
      assert.equal(
        (
          await call(`${roomsPath}/messages/${message.id}`, 'PATCH', {
            text: 'Updated',
          })
        ).status,
        204
      );
      const messages = (await (await call(`${roomsPath}/messages`)).json()) as {
        text: string;
      }[];
      assert.equal(messages[0].text, 'Updated');
      assert.equal(
        (
          await call(
            `${roomsPath}/messages/${message.id}`,
            'DELETE',
            undefined,
            true
          )
        ).status,
        404
      );
      assert.equal(
        (await call(`${roomsPath}/messages/${message.id}`, 'DELETE')).status,
        204
      );
      assert.equal((await call(roomsPath, 'DELETE')).status, 204);

      assert.equal(
        (await call(`/${project.id}/permanent`, 'DELETE')).status,
        404
      );
      assert.equal((await call(`/${project.id}`, 'DELETE')).status, 204);
      assert.equal(
        (await call(`/${project.id}/permanent`, 'DELETE', undefined, true))
          .status,
        404
      );
      assert.equal((await call(`/${project.id}/restore`, 'POST')).status, 204);
      assert.equal((await call(`/${project.id}`, 'DELETE')).status, 204);
      assert.equal(
        (await call(`/${project.id}/permanent`, 'DELETE')).status,
        204
      );
      assert.equal(
        await prisma.task.findUnique({ where: { id: taskId } }),
        null
      );
      assert.equal((await call(`/${other.id}`, 'DELETE')).status, 204);
      await prisma.project.update({
        where: { id: other.id },
        data: { archivedAt: new Date(Date.now() - 31 * 86400000) },
      });
      assert.equal((await call(`/${other.id}/restore`, 'POST')).status, 404);
      assert.equal(
        (await fetch(origin.replace('/projects', '/cron/cleanup-projects')))
          .status,
        401
      );
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
      await prisma.user.deleteMany({
        where: { id: { in: [ownerId, guestId] } },
      });
      await prisma.$disconnect();
    }
  }
);
