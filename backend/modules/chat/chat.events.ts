import { Client } from 'pg';

import type { ChatEvent } from './chat.types.ts';

const channel = 'dashboard_chat_event';

export type ChatEventBus = ReturnType<typeof createChatEventBus>;

export const createChatEventBus = (connectionString?: string) => {
  const listeners = new Set<(event: ChatEvent) => void>();
  const disconnectListeners = new Set<() => void>();
  let connection: Promise<Client> | undefined;

  const dispatch = (event: ChatEvent) => {
    for (const listener of listeners) listener(event);
  };

  const connect = (): Promise<Client> => {
    if (connection) return connection;

    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 5000,
    });
    const connected = client.connect().then(async () => {
      await client.query(`LISTEN ${channel}`);
      return client;
    });
    connection = connected;

    const reset = () => {
      if (connection !== connected) return;
      connection = undefined;
      void client.end().catch(() => undefined);
      for (const listener of disconnectListeners) listener();
    };

    client.on('error', reset);
    client.on('end', reset);
    void connected.catch(reset);
    client.on('notification', ({ channel: name, payload }) => {
      if (name !== channel || !payload) return;
      try {
        dispatch(JSON.parse(payload) as ChatEvent);
      } catch {
        console.error('Could not parse a chat event');
      }
    });

    return connected;
  };

  return {
    async connect() {
      if (connectionString) await connect();
    },
    async publish(event: ChatEvent) {
      if (!connectionString) {
        dispatch(event);
        return;
      }

      try {
        const client = await connect();
        await client.query('SELECT pg_notify($1, $2)', [
          channel,
          JSON.stringify(event),
        ]);
      } catch {
        dispatch(event);
        console.error('Could not publish a chat event to PostgreSQL');
      }
    },
    subscribe(listener: (event: ChatEvent) => void) {
      listeners.add(listener);
      if (connectionString) void connect();
      return () => listeners.delete(listener);
    },
    onDisconnect(listener: () => void) {
      disconnectListeners.add(listener);
      return () => disconnectListeners.delete(listener);
    },
  };
};
