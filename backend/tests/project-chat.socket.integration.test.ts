import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import test from 'node:test';

import nextEnv from '@next/env';
import { io as createClient } from 'socket.io-client';

nextEnv.loadEnvConfig(process.cwd());

test(
  'project chat socket authorizes project membership and delivers updates',
  { skip: process.env.PROJECT_INTEGRATION !== '1' },
  async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (
      !databaseUrl ||
      !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
    )
      throw new Error('Local database required');
    const { prisma } = await import('../../lib/prisma.ts');
    const { createApp } = await import('../app.ts');
    const { createChatEventBus } =
      await import('../modules/chat/chat.events.ts');
    const { attachChat } = await import('../modules/chat/chat.socket.ts');
    const ownerId = `socket-test-${randomUUID()}`;
    const guestId = `socket-test-${randomUUID()}`;
    const resolveSession = async (cookie: string | undefined) =>
      cookie === 'test=owner'
        ? { id: ownerId }
        : cookie === 'test=guest'
          ? { id: guestId }
          : null;
    const events = createChatEventBus();
    const server = createServer(
      createApp({ resolveSession, chatEvents: events })
    );
    const io = attachChat(server, resolveSession, [], undefined, events);
    await prisma.user.createMany({ data: [{ id: ownerId }, { id: guestId }] });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve)
    );
    const address = server.address();
    assert(address && typeof address === 'object');
    const origin = `http://127.0.0.1:${address.port}`;
    const client = createClient(origin, {
      transports: ['websocket'],
      extraHeaders: { cookie: 'test=guest' },
    });
    try {
      const project = await prisma.project.create({
        data: { name: 'Socket test', ownerId },
      });
      await new Promise<void>((resolve, reject) => {
        client.once('connect', resolve);
        client.once('connect_error', reject);
      });
      const join = () =>
        client.timeout(3000).emitWithAck('join-project-chat', {
          projectId: project.id,
        }) as Promise<{ ok: boolean }>;
      assert.equal((await join()).ok, false);
      await prisma.projectMember.create({
        data: { projectId: project.id, userId: guestId, status: 'ACCEPTED' },
      });
      assert.equal((await join()).ok, true);
      const update = new Promise<{ projectId: string }>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('Socket event timed out')),
          3000
        );
        client.once('project-chat-changed', (event) => {
          clearTimeout(timer);
          resolve(event);
        });
      });
      const response = await fetch(
        `${origin}/api/v1/projects/${project.id}/chat/rooms`,
        {
          method: 'POST',
          headers: { cookie: 'test=owner', 'content-type': 'application/json' },
          body: JSON.stringify({
            name: 'Socket room',
            password: 'secure-password',
          }),
        }
      );
      assert.equal(response.status, 201);
      assert.deepEqual(await update, { projectId: project.id });
    } finally {
      client.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      await prisma.user.deleteMany({
        where: { id: { in: [ownerId, guestId] } },
      });
      await prisma.$disconnect();
    }
  }
);
