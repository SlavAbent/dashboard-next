'use client';

import { useEffect } from 'react';

import { getChat } from './api';
import { socket, SOCKET_EVENTS } from './socket';
import { useMessageStore } from './store';
import type { ChatMessage } from './types';

export const useConnectChat = (initialMessages: ChatMessage[]) => {
  const addMessage = useMessageStore((state) => state.addMessage);
  const setMessages = useMessageStore((state) => state.setMessages);

  useEffect(() => {
    let active = true;
    setMessages(initialMessages);

    const handleReceiveMessage = (message: ChatMessage) => {
      addMessage(message);
    };

    const refreshMessages = () => {
      void getChat()
        .then((messages) => {
          if (active) {
            setMessages([...useMessageStore.getState().messages, ...messages]);
          }
        })
        .catch(() => console.error('Could not reload chat history'));
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on('connect', refreshMessages);
    socket.connect();

    return () => {
      active = false;
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off('connect', refreshMessages);
      socket.disconnect();
    };
  }, [addMessage, initialMessages, setMessages]);
};

export const useSendMessage = () => ({
  sendMessage: (text: string) => {
    socket.emit(SOCKET_EVENTS.SEND_MESSAGE, { text });
  },
});
