'use client';

import { type FormEvent, useState } from 'react';

import { deleteChatMessage, updateChatMessage } from '../api';
import type { ChatMessage } from '../types';
import { Avatar, Button, Input, joinClasses } from './primitives';

export const MessageItem = ({
  message,
  isCurrentUser,
  onUpdated,
  onDeleted,
}: {
  message: ChatMessage;
  isCurrentUser: boolean;
  onUpdated: (message: ChatMessage) => void;
  onDeleted: (messageId: string) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(message.text);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const createdAtTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const updated = await updateChatMessage(
        message.roomId,
        message.id,
        value
      );
      onUpdated(updated);
      setEditing(false);
    } catch {
      setError('Could not edit the message.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this message?')) return;
    setError('');
    try {
      await deleteChatMessage(message.roomId, message.id);
      onDeleted(message.id);
    } catch {
      setError('Could not delete the message.');
    }
  };

  return (
    <div
      data-message-id={message.id}
      className={joinClasses(
        'flex',
        isCurrentUser ? 'justify-end' : 'justify-start'
      )}>
      <div className="flex max-w-[min(80vw,42rem)] flex-col">
        <div className="mb-2 flex items-end">
          <Avatar
            name={`${message.author?.firstName ?? ''} ${message.author?.lastName ?? ''}`}
            src={message.author?.image}
          />
          <div className="ml-2">
            <p className="text-sm font-bold">
              {message.author?.firstName} {message.author?.lastName}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {createdAtTime}
              {message.editedAt ? ' · edited' : ''}
            </p>
          </div>
        </div>
        {editing ? (
          <form
            onSubmit={handleUpdate}
            className="flex min-w-64 flex-col gap-2">
            <Input
              aria-label="Edit message"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              maxLength={2000}
              autoFocus
              required
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving…' : 'Save'}
              </Button>
              <Button
                onClick={() => {
                  setValue(message.text);
                  setEditing(false);
                  setError('');
                }}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-xs wrap-anywhere text-muted-foreground">
            {message.text}
          </p>
        )}
        {isCurrentUser && !editing && (
          <div className="mt-2 flex gap-3 text-xs">
            <button
              type="button"
              className="cursor-pointer text-muted-foreground hover:text-foreground"
              onClick={() => {
                setValue(message.text);
                setEditing(true);
              }}>
              Edit
            </button>
            <button
              type="button"
              className="cursor-pointer text-destructive"
              onClick={() => void handleDelete()}>
              Delete
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
