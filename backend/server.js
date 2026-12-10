import { createServer } from 'node:http';

import nextEnv from '@next/env';
import next from 'next';

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const dev = process.env.NODE_ENV !== 'production';

const app = next({
  dev,
  dir: './frontend',
});

const handle = app.getRequestHandler();

app.prepare().then(() => {
  Promise.all([
    import('./app.ts'),
    import('./env.ts'),
    import('./modules/chat/chat.socket.ts'),
    import('./modules/chat/chat.events.ts'),
    import('./shared/auth/session.ts'),
  ]).then(
    ([
      { createApp },
      { env },
      { attachChat },
      { createChatEventBus },
      { createSessionResolver },
    ]) => {
      const resolveSession = createSessionResolver(env.appOrigin);
      const chatEvents = createChatEventBus();
      const isChatAdmin = (user) =>
        Boolean(
          user.email &&
          env.chatAdminEmails.includes(user.email.trim().toLowerCase())
        );
      const api = createApp({ resolveSession, chatEvents, isChatAdmin });
      const httpServer = createServer((req, res) => {
        const pathname = new URL(req.url ?? '/', env.appOrigin).pathname;

        if (pathname === '/health' || pathname.startsWith('/api/v1/')) {
          api(req, res);
          return;
        }

        handle(req, res);
      });

      attachChat(
        httpServer,
        resolveSession,
        [env.appOrigin],
        undefined,
        chatEvents,
        isChatAdmin
      );

      httpServer.listen(env.port, () => {
        console.log(`Server running on ${env.appOrigin}`);
      });
    }
  );
});
