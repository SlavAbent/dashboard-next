'use client';

import { tw } from '@dashboard/tailwind';
import {
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type InputHTMLAttributes,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useConnectChat, useSendMessage } from './hooks';
import { useMessageStore } from './store';
import type { ChatMessage, CurrentUser } from './types';

const joinClasses = (...classes: Array<string | undefined | false>) =>
  classes.filter(Boolean).join(' ');

const Input = ({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={tw`
      w-full
      rounded-sm
      border
      border-input
      bg-transparent
      py-1.75
      pl-3
      text-[14px]
      transition-colors
      outline-none
      focus-visible:border-ring
      focus-visible:ring-1
      focus-visible:ring-ring/50
      ${className}
    `}
  />
);

const Button = ({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    {...props}
    className={tw`
      flex
      h-9
      cursor-pointer
      items-center
      justify-center
      gap-2
      rounded-sm
      bg-secondary
      px-2.5
      text-xs
      font-medium
      text-secondary-foreground
      ${className}
    `}
  />
);

const Avatar = () => (
  <div
    className={tw`
    flex
    h-8
    w-8
    shrink-0
    items-center
    justify-center
    rounded-full
    bg-muted
    text-sm
    text-muted-foreground
  `}>
    S
  </div>
);

const useScrollHighlight = (
  messageId: string | undefined,
  messageReady: boolean
) => {
  useEffect(() => {
    if (!messageId || !messageReady) return;

    const element = document.querySelector<HTMLElement>(
      `[data-message-id="${CSS.escape(messageId)}"]`
    );
    if (!element) return;

    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element.classList.add('search-highlight');

    const timer = window.setTimeout(
      () => element.classList.remove('search-highlight'),
      1200
    );

    return () => {
      window.clearTimeout(timer);
      element.classList.remove('search-highlight');
    };
  }, [messageId, messageReady]);
};

type ChatBoardProps = {
  messageId?: string;
  currentUser?: CurrentUser;
  initialMessages: ChatMessage[];
};

export const ChatBoard = ({
  messageId,
  currentUser,
  initialMessages,
}: ChatBoardProps) => {
  useConnectChat(initialMessages);

  const [value, setValue] = useState('');
  const messages = useMessageStore((state) => state.messages);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const previousMessagesCountRef = useRef(0);

  useScrollHighlight(
    messageId,
    messages.some((message) => message.id === messageId)
  );

  useEffect(() => {
    const previousCount = previousMessagesCountRef.current;
    const hasNewMessage = messages.length > previousCount;
    const isInitialLoad = previousCount === 0;

    previousMessagesCountRef.current = messages.length;

    if (!hasNewMessage || (isInitialLoad && messageId)) return;

    const container = messagesContainerRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: isInitialLoad ? 'auto' : 'smooth',
    });
  }, [messageId, messages.length]);

  const { sendMessage } = useSendMessage();

  const handleSendMessage = () => {
    if (!value.trim()) return;
    sendMessage(value);
    setValue('');
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-3 sm:gap-4 sm:p-5 md:p-10">
      <div
        ref={messagesContainerRef}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-md border p-3 sm:p-4">
        {messages.map((message) => {
          const isCurrentUser = message.userId === currentUser?.id;
          const author = message.author;
          const createdAtTime = new Date(message.createdAt).toLocaleTimeString(
            [],
            { hour: '2-digit', minute: '2-digit' }
          );

          return (
            <div
              key={message.id}
              data-message-id={message.id}
              className={joinClasses(
                'flex',
                isCurrentUser ? 'justify-end' : 'justify-start'
              )}>
              <div className="flex flex-col">
                <div className="max-w-auto mb-2 flex flex-col items-start rounded-xl bg-muted">
                  <div className="mb-2 flex w-full items-end">
                    <Avatar />
                    <div className="ml-2 text-[10px] text-muted-foreground">
                      {createdAtTime}
                    </div>
                  </div>
                  <div className="flex items-center">
                    <p className="mr-1 text-sm font-bold">
                      {author?.firstName}
                    </p>
                    <p className="text-sm font-bold">{author?.lastName}</p>
                  </div>
                </div>
                <p className="max-w-[min(80vw,42rem)] text-xs wrap-anywhere text-muted-foreground">
                  {message.text}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <Input
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setValue(event.target.value)
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSendMessage();
          }}
          className="min-w-0 flex-1 border p-2"
          placeholder="Message..."
        />
        <Button onClick={handleSendMessage} className="min-h-11 shrink-0 px-4">
          Send
        </Button>
      </div>
    </div>
  );
};
