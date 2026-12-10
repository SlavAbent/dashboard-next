'use client';

import { useCallback, useEffect, useState } from 'react';

import { useChatRoomEvents, useConnectChat } from '../hooks';
import type { ChatRoom, CurrentUser } from '../types';
import { joinClasses } from './primitives';
import { JoinRoomForm } from './roomForms';
import { RoomMessages } from './RoomMessages';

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

  useEffect(() => {
    const handleRoomCreated = (event: Event) => {
      const room = (event as CustomEvent<ChatRoom>).detail;
      if (!room?.id) return;
      setRooms((current) =>
        current.some((item) => item.id === room.id)
          ? current
          : [...current, room]
      );
      setSelectedRoomId(room.id);
    };
    window.addEventListener('chat:room-created', handleRoomCreated);
    return () =>
      window.removeEventListener('chat:room-created', handleRoomCreated);
  }, []);

  const handleRoomRenamed = useCallback(
    (updatedRoom: Pick<ChatRoom, 'id' | 'name'>) => {
      setRooms((current) =>
        current.map((room) =>
          room.id === updatedRoom.id
            ? { ...room, name: updatedRoom.name }
            : room
        )
      );
    },
    []
  );

  const handleRoomDeleted = useCallback(
    (roomId: string) => {
      const remainingRooms = rooms.filter((room) => room.id !== roomId);
      setRooms(remainingRooms);
      setSelectedRoomId((selected) =>
        selected === roomId
          ? (remainingRooms.find((room) => room.isMember)?.id ??
            remainingRooms[0]?.id ??
            null)
          : selected
      );
    },
    [rooms]
  );

  const handleRoomLeft = (roomId: string) => {
    setRooms((current) =>
      current.map((room) =>
        room.id === roomId ? { ...room, isMember: false } : room
      )
    );
  };

  useChatRoomEvents(handleRoomRenamed, handleRoomDeleted);

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-2 p-2 md:grid-cols-[16rem_minmax(0,1fr)] md:grid-rows-1 md:gap-4 md:p-6">
      <aside className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-md border p-2 md:gap-3 md:p-3">
        <div>
          <h1 className="text-lg font-semibold">Chat rooms</h1>
          <p className="text-xs text-muted-foreground">
            Messages are visible only to room members.
          </p>
        </div>

        <div className="flex min-h-0 gap-1.5 overflow-x-auto md:flex-1 md:flex-col md:gap-2 md:overflow-y-auto">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              aria-pressed={room.id === selectedRoomId}
              onClick={() => setSelectedRoomId(room.id)}
              className={joinClasses(
                'flex min-h-8 max-w-36 shrink-0 items-center justify-between gap-1 rounded-sm border px-2 py-1 text-left text-xs sm:min-h-9 sm:max-w-44 sm:px-2.5 sm:text-sm md:min-h-10 md:max-w-none md:gap-2 md:px-3 md:py-2',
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
      </aside>

      <main className="flex min-h-0 min-w-0 flex-col rounded-md border">
        {!selectedRoom && (
          <div className="m-auto p-6 text-center text-sm text-muted-foreground">
            Create a private room to start chatting.
          </div>
        )}

        {selectedRoom && !selectedRoom.isMember && (
          <JoinRoomForm
            room={selectedRoom}
            onJoined={handleRoomJoined}
            allowPasswordBypass={selectedRoom.isChatAdmin === true}
            onRoomDeleted={handleRoomDeleted}
          />
        )}

        {selectedRoom?.isMember && (
          <RoomMessages
            key={selectedRoom.id}
            room={selectedRoom}
            messageId={messageId}
            currentUser={currentUser}
            connectionState={connectionState}
            onRoomLeft={handleRoomLeft}
            onRoomRenamed={handleRoomRenamed}
            onRoomDeleted={handleRoomDeleted}
          />
        )}
      </main>
    </div>
  );
};
