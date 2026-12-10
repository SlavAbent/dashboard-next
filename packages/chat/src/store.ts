'use client';

import { create } from 'zustand';

import type { ChatMessage } from './types';

type ChatMessageStore = {
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  updateMessage: (message: ChatMessage) => void;
  removeMessage: (messageId: string) => void;
  setMessages: (messages: ChatMessage[]) => void;
};

export const useMessageStore = create<ChatMessageStore>((set) => ({
  messages: [],
  addMessage: (message) => {
    set((state) => ({
      messages: state.messages.some((item) => item.id === message.id)
        ? state.messages
        : [...state.messages, message].sort(
            (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
          ),
    }));
  },
  updateMessage: (message) => {
    set((state) => ({
      messages: state.messages.map((item) =>
        item.id === message.id ? message : item
      ),
    }));
  },
  removeMessage: (messageId) => {
    set((state) => ({
      messages: state.messages.filter((message) => message.id !== messageId),
    }));
  },
  setMessages: (messages) => {
    set({
      messages: Array.from(
        new Map(messages.map((message) => [message.id, message])).values()
      ).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
    });
  },
}));
