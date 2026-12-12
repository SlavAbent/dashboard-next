'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';

import { deleteChatRoom, leaveChatRoom, renameChatRoom } from '../api';
import { useSendMessage } from '../hooks';
import { useMessageStore } from '../store';
import type { ChatMessage, ChatRoom, CurrentUser } from '../types';
import { MessageItem } from './MessageItem';
import { Button, Input } from './primitives';
import { useScrollHighlight } from './useScrollHighlight';

type RoomMessagesProps = {
  room: ChatRoom;
  messageId?: string;
  currentUser?: CurrentUser;
  connectionState: 'idle' | 'loading' | 'ready' | 'error';
  onRoomLeft: (roomId: string) => void;
  onRoomRenamed: (room: Pick<ChatRoom, 'id' | 'name'>) => void;
  onRoomDeleted: (roomId: string) => void;
};

export const RoomMessages = ({
  room,
  messageId,
  currentUser,
  connectionState,
  onRoomLeft,
  onRoomRenamed,
  onRoomDeleted,
}: RoomMessagesProps) => {
  const [value, setValue] = useState('');
  const [sendError, setSendError] = useState('');
  const [roomActionError, setRoomActionError] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [roomName, setRoomName] = useState(room.name);
  const allMessages = useMessageStore((state) => state.messages);
  const updateStoredMessage = useMessageStore((state) => state.updateMessage);
  const removeStoredMessage = useMessageStore((state) => state.removeMessage);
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

  const handleRenameRoom = async (event: FormEvent) => {
    event.preventDefault();
    setRoomActionError('');
    try {
      const updatedRoom = await renameChatRoom(room.id, roomName);
      onRoomRenamed(updatedRoom);
      setRenaming(false);
    } catch {
      setRoomActionError('Could not rename the room.');
    }
  };

  const handleLeaveRoom = async () => {
    if (!window.confirm(`Leave “${room.name}”?`)) return;
    setRoomActionError('');
    try {
      await leaveChatRoom(room.id);
      onRoomLeft(room.id);
    } catch {
      setRoomActionError('Could not leave the room.');
    }
  };

  const handleDeleteRoom = async () => {
    setRoomActionError('');
    try {
      await deleteChatRoom(room.id);
      onRoomDeleted(room.id);
    } catch {
      setRoomActionError('Could not delete the room.');
    }
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-3 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <form onSubmit={handleRenameRoom} className="flex gap-2">
              <Input
                aria-label="Room name"
                value={roomName}
                onChange={(event) => setRoomName(event.target.value)}
                maxLength={80}
                autoFocus
                required
              />
              <Button type="submit">Save</Button>
              <Button onClick={() => setRenaming(false)}>Cancel</Button>
            </form>
          ) : (
            <>
              <h2 className="truncate font-semibold">{room.name}</h2>
              <p className="text-xs text-muted-foreground">Private room</p>
            </>
          )}
        </div>
        {!renaming && (
          <div className="flex gap-2">
            {room.isOwner || room.isChatAdmin ? (
              <>
                <Button
                  onClick={() => {
                    setRoomName(room.name);
                    setRenaming(true);
                  }}>
                  Rename
                </Button>
                <Button
                  onClick={() => setConfirmDelete(true)}
                  className="text-destructive">
                  Delete room
                </Button>
              </>
            ) : (
              <Button onClick={() => void handleLeaveRoom()}>Leave room</Button>
            )}
          </div>
        )}
      </header>

      {confirmDelete && (
        <div
          role="group"
          aria-label="Confirm room deletion"
          className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
          <span>Delete “{room.name}” and all its messages?</span>
          <Button
            className="text-destructive"
            onClick={() => void handleDeleteRoom()}>
            Confirm delete
          </Button>
          <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
        </div>
      )}
      {roomActionError && (
        <p role="alert" className="text-xs text-destructive">
          {roomActionError}
        </p>
      )}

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
        {messages.map((message: ChatMessage) => (
          <MessageItem
            key={message.id}
            message={message}
            isCurrentUser={message.userId === currentUser?.id}
            onUpdated={updateStoredMessage}
            onDeleted={removeStoredMessage}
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
