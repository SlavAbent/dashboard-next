import { Client } from 'pg';

import { ChatRepository } from './chat.repository.ts';
import type { ChatMessage } from './chat.types.ts';

const channel = 'dashboard_chat_message';

export const createChatBroadcast = (
  connectionString: string,
  onMessage: (message: ChatMessage) => void,
  onDisconnect: () => void
) => {
  const repository = new ChatRepository();
  let subscription: Promise<Client> | undefined;

  const subscribe = (): Promise<Client> => {
    if (subscription) return subscription;

    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 5000,
    });
    const connected = client.connect().then(async () => {
      await client.query('LISTEN dashboard_chat_message');
      return client;
    });
    subscription = connected;

    const reset = () => {
      if (subscription !== connected) return;
      subscription = undefined;
      void client.end().catch(() => undefined);
      onDisconnect();
    };

    client.on('error', reset);
    client.on('end', reset);
    void connected.catch(reset);

    client.on('notification', ({ channel: name, payload }) => {
      if (name !== channel || !payload) return;

      void repository.findById(payload).then(
        (message) => {
          if (message) onMessage(message);
        },
        () => console.error('Could not load a chat notification')
      );
    });

    return connected;
  };

  return {
    subscribe,
    async publish(id: string) {
      const client = await subscribe();
      await client.query('SELECT pg_notify($1, $2)', [channel, id]);
    },
  };
};
