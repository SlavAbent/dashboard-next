import { createServer } from 'node:http';

import { createApp } from './app.ts';
import { attachChat } from './modules/chat/chat.socket.ts';
import { createSessionResolver } from './shared/auth/session.ts';

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const authOrigin =
  process.env.APP_ORIGIN ??
  (productionHost ? `https://${productionHost}` : undefined);
if (!authOrigin) throw new Error('The public Auth.js origin is required');

const allowedOrigins = [
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
]
  .filter(Boolean)
  .map((host) => `https://${host}`);
if (process.env.APP_ORIGIN) allowedOrigins.push(process.env.APP_ORIGIN);

const resolveSession = createSessionResolver(authOrigin);
const server = createServer(createApp({ resolveSession }));
attachChat(
  server,
  resolveSession,
  allowedOrigins,
  process.env.DATABASE_URL_UNPOOLED
);

export default server;
