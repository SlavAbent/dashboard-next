'use client';

import { tw } from '@dashboard/tailwind';
import {
  type ButtonHTMLAttributes,
  type FormEvent,
  type InputHTMLAttributes,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ChatApiError, createChatRoom, joinChatRoom } from './api';
import { useConnectChat, useSendMessage } from './hooks';
import { useMessageStore } from './store';
import type { ChatMessage, ChatRoom, CurrentUser } from './types';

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
      px-3
      py-2
      text-sm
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
      min-h-10
      cursor-pointer
      items-center
      justify-center
      gap-2
      rounded-sm
      bg-secondary
      px-3
      text-sm
      font-medium
      text-secondary-foreground
      disabled:cursor-not-allowed
      disabled:opacity-50
      ${className}
    `}
  />
);

const Avatar = () => (
  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground">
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
  initialRoomId?: string;
  currentUser?: CurrentUser;
  initialRooms: ChatRoom[];
};

export const ChatBoard = ({
  messageId,
  initialRoomId,
  currentUser,
  initialRooms,
}: ChatBoardProps) => {
  const [rooms, setRooms] = useState(initialRooms);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(() => {
    const requestedRoom = initialRooms.find(
      (room) => room.id === initialRoomId
    );
    return (
      requestedRoom?.id ??
      initialRooms.find((room) => room.isMember)?.id ??
      initialRooms[0]?.id ??
      null
    );
  });
  const selectedRoom = rooms.find((room) => room.id === selectedRoomId);
  const connectionState = useConnectChat(
    selectedRoom?.id ?? null,
    selectedRoom?.isMember ?? false
  );

  const handleRoomJoined = (roomId: string) => {
    setRooms((current) =>
      current.map((room) =>
        room.id === roomId ? { ...room, isMember: true } : room
      )
    );
  };

  const handleRoomCreated = (room: ChatRoom) => {
    setRooms((current) => [...current, room]);
    setSelectedRoomId(room.id);
  };

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 gap-3 p-3 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-4 md:p-6">
      <aside className="flex min-h-0 flex-col gap-3 rounded-md border p-3">
        <div>
          <h1 className="text-lg font-semibold">Chat rooms</h1>
          <p className="text-xs text-muted-foreground">
            Messages are visible only to room members.
          </p>
        </div>

        <div className="flex min-h-0 flex-1 gap-2 overflow-x-auto md:flex-col md:overflow-y-auto">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              aria-pressed={room.id === selectedRoomId}
              onClick={() => setSelectedRoomId(room.id)}
              className={joinClasses(
                'flex min-h-10 shrink-0 items-center justify-between gap-2 rounded-sm border px-3 py-2 text-left text-sm md:w-full',
                room.id === selectedRoomId
                  ? 'border-primary bg-primary/10'
                  : 'border-border'
              )}>
              <span className="truncate">{room.name}</span>
              <span
                className="text-xs text-muted-foreground"
                aria-label={room.isMember ? 'Joined' : 'Password required'}>
                {room.isMember ? 'Joined' : 'Locked'}
              </span>
            </button>
          ))}
          {rooms.length === 0 && (
            <p className="text-sm text-muted-foreground">No rooms yet.</p>
          )}
        </div>

        <CreateRoomForm onCreated={handleRoomCreated} />
      </aside>

      <main className="flex min-h-0 min-w-0 flex-col rounded-md border">
        {!selectedRoom && (
          <div className="m-auto p-6 text-center text-sm text-muted-foreground">
            Create a private room to start chatting.
          </div>
        )}

        {selectedRoom && !selectedRoom.isMember && (
          <JoinRoomForm room={selectedRoom} onJoined={handleRoomJoined} />
        )}

        {selectedRoom?.isMember && (
          <RoomMessages
            room={selectedRoom}
            messageId={messageId}
            currentUser={currentUser}
            connectionState={connectionState}
          />
        )}
      </main>
    </div>
  );
};

const CreateRoomForm = ({
  onCreated,
}: {
  onCreated: (room: ChatRoom) => void;
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const room = await createChatRoom(name, password);
      onCreated(room);
      setName('');
      setPassword('');
    } catch {
      setError(
        'Could not create the room. Use at least 8 password characters.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t pt-3">
      <h2 className="text-sm font-semibold">Create room</h2>
      <label className="flex flex-col gap-1 text-xs">
        Room name
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-xs">
        Password
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create room'}
      </Button>
    </form>
  );
};

const JoinRoomForm = ({
  room,
  onJoined,
}: {
  room: ChatRoom;
  onJoined: (roomId: string) => void;
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await joinChatRoom(room.id, password);
      onJoined(room.id);
      setPassword('');
    } catch (requestError) {
      setError(
        requestError instanceof ChatApiError &&
          requestError.code === 'INVALID_ROOM_PASSWORD'
          ? 'Incorrect password.'
          : 'Could not join this room.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="m-auto flex w-full max-w-sm flex-col gap-3 p-6">
      <div>
        <h2 className="text-lg font-semibold">Enter {room.name}</h2>
        <p className="text-sm text-muted-foreground">
          Enter the room password to view its messages.
        </p>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Room password
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          maxLength={128}
          autoComplete="current-password"
          autoFocus
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Checking…' : 'Enter room'}
      </Button>
    </form>
  );
};

type RoomMessagesProps = {
  room: ChatRoom;
  messageId?: string;
  currentUser?: CurrentUser;
  connectionState: 'idle' | 'loading' | 'ready' | 'error';
};

const RoomMessages = ({
  room,
  messageId,
  currentUser,
  connectionState,
}: RoomMessagesProps) => {
  const [value, setValue] = useState('');
  const [sendError, setSendError] = useState('');
  const allMessages = useMessageStore((state) => state.messages);
  const messages = allMessages.filter((message) => message.roomId === room.id);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const previousMessagesCountRef = useRef(0);
  const { sendMessage } = useSendMessage(room.id);

  useScrollHighlight(
    messageId,
    messages.some((message) => message.id === messageId)
  );

  useEffect(() => {
    previousMessagesCountRef.current = 0;
  }, [room.id]);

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

  const handleSendMessage = async () => {
    if (!value.trim()) return;
    setSendError('');
    try {
      await sendMessage(value);
      setValue('');
    } catch {
      setSendError('Message could not be sent. Check the connection.');
    }
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-3 sm:p-5">
      <header className="border-b pb-3">
        <h2 className="font-semibold">{room.name}</h2>
        <p className="text-xs text-muted-foreground">Private room</p>
      </header>

      <div
        ref={messagesContainerRef}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-md p-1 sm:p-3">
        {connectionState === 'loading' && (
          <p className="m-auto text-sm text-muted-foreground">
            Loading messages…
          </p>
        )}
        {connectionState === 'error' && (
          <p role="alert" className="m-auto text-sm text-destructive">
            Could not connect to this room.
          </p>
        )}
        {connectionState === 'ready' && messages.length === 0 && (
          <p className="m-auto text-sm text-muted-foreground">
            No messages yet. Start the conversation.
          </p>
        )}
        {messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            isCurrentUser={message.userId === currentUser?.id}
          />
        ))}
      </div>

      {sendError && (
        <p role="alert" className="text-xs text-destructive">
          {sendError}
        </p>
      )}
      <div className="flex min-w-0 items-center gap-2">
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void handleSendMessage();
            }
          }}
          className="min-w-0 flex-1"
          placeholder="Message..."
          aria-label="Message"
          disabled={connectionState !== 'ready'}
        />
        <Button
          onClick={() => void handleSendMessage()}
          disabled={connectionState !== 'ready'}
          className="shrink-0 px-4">
          Send
        </Button>
      </div>
    </div>
  );
};

const MessageItem = ({
  message,
  isCurrentUser,
}: {
  message: ChatMessage;
  isCurrentUser: boolean;
}) => {
  const createdAtTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      data-message-id={message.id}
      className={joinClasses(
        'flex',
        isCurrentUser ? 'justify-end' : 'justify-start'
      )}>
      <div className="flex max-w-[min(80vw,42rem)] flex-col">
        <div className="mb-2 flex items-end">
          <Avatar />
          <div className="ml-2">
            <p className="text-sm font-bold">
              {message.author?.firstName} {message.author?.lastName}
            </p>
            <p className="text-[10px] text-muted-foreground">{createdAtTime}</p>
          </div>
        </div>
        <p className="text-xs wrap-anywhere text-muted-foreground">
          {message.text}
        </p>
      </div>
    </div>
  );
};
