'use client';

import { Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import {
  ChatApiError,
  createChatRoom,
  deleteChatRoom,
  joinChatRoom,
} from '../api';
import type { ChatRoom } from '../types';
import { Button, Input, joinClasses } from './primitives';

export const CreateRoomDropdown = () => {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          if (open && !closing) setClosing(true);
          else {
            setClosing(false);
            setOpen(true);
          }
        }}
        aria-expanded={open && !closing}
        aria-label="Create room"
        className="button inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm border border-border px-3 text-sm font-medium hover:bg-muted">
        <Plus size={16} aria-hidden="true" /> Create room
      </button>
      {open && (
        <div
          className={`absolute top-full right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-md border bg-popover p-3 text-popover-foreground shadow-md duration-200 motion-reduce:duration-0 ${closing ? 'animate-out fade-out-0 zoom-out-95' : 'animate-in fade-in-0 zoom-in-95'}`}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && closing) {
              setOpen(false);
              setClosing(false);
            }
          }}>
          <CreateRoomForm
            onCreated={(room) => {
              if (!room.isPending) setClosing(true);
              if (!room.isPending) {
                window.dispatchEvent(
                  new CustomEvent('chat:room-created', { detail: room })
                );
              }
            }}
            className="border-0 pt-0"
          />
        </div>
      )}
    </div>
  );
};

export const CreateRoomForm = ({
  onCreated,
  className,
}: {
  onCreated: (room: ChatRoom) => void;
  className?: string;
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitted(false);
    setSubmitting(true);
    try {
      const room = await createChatRoom(name, password);
      onCreated(room);
      setName('');
      setPassword('');
      setSubmitted(room.isPending === true);
    } catch {
      setError(
        'Could not create the room. Use at least 8 password characters.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={joinClasses('flex flex-col gap-2 border-t pt-3', className)}>
      <h2 className="text-sm font-semibold">Create room</h2>
      {submitted && (
        <p role="status" className="text-xs text-muted-foreground">
          Request sent. The room will appear after admin approval.
        </p>
      )}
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

export const JoinRoomForm = ({
  room,
  onJoined,
  allowPasswordBypass = false,
  onRoomDeleted,
}: {
  room: ChatRoom;
  onJoined: (roomId: string) => void;
  allowPasswordBypass?: boolean;
  onRoomDeleted?: (roomId: string) => void;
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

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

  const handlePasswordBypass = async () => {
    setError('');
    setSubmitting(true);
    try {
      await joinChatRoom(room.id);
      onJoined(room.id);
    } catch {
      setError('Could not enter this room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async () => {
    setError('');
    setSubmitting(true);
    try {
      await deleteChatRoom(room.id);
      onRoomDeleted?.(room.id);
    } catch {
      setError('Could not delete this room.');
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
      {allowPasswordBypass && (
        <>
          <Button
            onClick={() => void handlePasswordBypass()}
            disabled={submitting}
            className="border border-border bg-transparent">
            Enter without password
          </Button>
          {confirmDelete && (
            <div
              role="group"
              aria-label="Confirm room deletion"
              className="flex flex-col gap-2 rounded-md border p-3 text-sm">
              <span>Delete “{room.name}” and all its messages?</span>
              <div className="flex gap-2">
                <Button
                  disabled={submitting}
                  className="text-destructive"
                  onClick={() => void handleDeleteRoom()}>
                  Confirm delete
                </Button>
                <Button
                  disabled={submitting}
                  onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {!confirmDelete && (
            <Button
              onClick={() => setConfirmDelete(true)}
              disabled={submitting}
              className="text-destructive">
              Delete room
            </Button>
          )}
        </>
      )}
    </form>
  );
};
