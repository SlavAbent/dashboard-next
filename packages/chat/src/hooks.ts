'use client';

import { useEffect, useState } from 'react';

import { getChatMessages } from './api';
import { socket, SOCKET_EVENTS } from './socket';
import { useMessageStore } from './store';
import type { ChatMessage } from './types';

type SocketAcknowledgement = {
  ok: boolean;
  error?: string;
};

type ConnectionState = 'idle' | 'loading' | 'ready' | 'error';

export const useConnectChat = (
  roomId: string | null,
  hasRoomAccess: boolean
) => {
  const addMessage = useMessageStore((state) => state.addMessage);
  const setMessages = useMessageStore((state) => state.setMessages);
  const [connection, setConnection] = useState<{
    roomId: string | null;
    state: ConnectionState;
  }>({ roomId: null, state: 'idle' });

  useEffect(() => {
    let active = true;
    setMessages([]);

    if (!roomId || !hasRoomAccess) {
      return;
    }

    const refreshMessages = async () => {
      try {
        const messages = await getChatMessages(roomId);
        if (active) {
          setMessages(messages);
          setConnection({ roomId, state: 'ready' });
        }
      } catch {
        if (active) setConnection({ roomId, state: 'error' });
      }
    };

    const handleReceiveMessage = (message: ChatMessage) => {
      if (message.roomId === roomId) addMessage(message);
    };

    const joinRoom = () => {
      socket.emit(
        SOCKET_EVENTS.JOIN_ROOM,
        { roomId },
        (result: SocketAcknowledgement) => {
          if (!active) return;
          if (!result.ok) {
            setConnection({ roomId, state: 'error' });
            return;
          }
          void refreshMessages();
        }
      );
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on('connect', joinRoom);
    socket.on(
      'connect_error',
      () => active && setConnection({ roomId, state: 'error' })
    );

    if (socket.connected) joinRoom();
    else socket.connect();

    return () => {
      active = false;
      socket.emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off('connect', joinRoom);
      socket.off('connect_error');
      socket.disconnect();
    };
  }, [addMessage, hasRoomAccess, roomId, setMessages]);

  if (!roomId || !hasRoomAccess) return 'idle';
  return connection.roomId === roomId ? connection.state : 'loading';
};

export const useSendMessage = (roomId: string | null) => ({
  sendMessage: (text: string) =>
    new Promise<void>((resolve, reject) => {
      if (!roomId || !socket.connected) {
        reject(new Error('Chat is not connected'));
        return;
      }

      socket.emit(
        SOCKET_EVENTS.SEND_MESSAGE,
        { roomId, text },
        (result: SocketAcknowledgement) => {
          if (result.ok) resolve();
          else reject(new Error('Message could not be sent'));
        }
      );
    }),
});
