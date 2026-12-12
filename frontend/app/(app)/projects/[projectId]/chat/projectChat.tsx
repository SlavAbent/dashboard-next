'use client';

import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

import { Button } from '@/shared/components/button/button';
import { Input } from '@/shared/components/input/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/popover/popover';

type Room = {
  id: string;
  name: string;
  isOwner: boolean;
  isMember: boolean;
  hasPassword: boolean;
  canEnterWithoutPassword?: boolean;
};
type Message = {
  id: string;
  userId: string;
  user: { name: string | null };
  text: string;
  createdAt: string;
};

export function ProjectChat({
  projectId,
  currentUserId,
}: {
  projectId: string;
  currentUserId?: string;
}) {
  const base = `/api/v1/projects/${encodeURIComponent(projectId)}/chat/rooms`;
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [closingCreate, setClosingCreate] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [password, setPassword] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const room = rooms.find((item) => item.id === selected);

  const request = useCallback(
    async (url: string, method = 'GET', body?: object) => {
      const response = await fetch(url, {
        method,
        cache: 'no-store',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) throw new Error('Не удалось выполнить действие');
      return response;
    },
    []
  );
  const loadRooms = useCallback(async () => {
    const data: Room[] = await (await request(base)).json();
    setRooms(data);
    setSelected((current) =>
      data.some((item) => item.id === current) ? current : (data[0]?.id ?? null)
    );
  }, [base, request]);
  const loadMessages = useCallback(
    async (roomId: string) => {
      const data: Message[] = await (
        await request(`${base}/${encodeURIComponent(roomId)}/messages`)
      ).json();
      return data;
    },
    [base, request]
  );
  useEffect(() => {
    let active = true;
    request(base)
      .then((response) => response.json())
      .then((data: Room[]) => {
        if (active) {
          setRooms(data);
          setSelected(data[0]?.id ?? null);
        }
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить комнаты');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [base, request]);
  useEffect(() => {
    if (!selected || !room?.isMember) return;
    let active = true;
    loadMessages(selected)
      .then((data) => {
        if (active) setMessages(data);
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить сообщения');
      });
    return () => {
      active = false;
    };
  }, [selected, room?.isMember, loadMessages]);
  const action = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('Не удалось выполнить действие. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const openForm = () => {
      if (!busy && !loading) {
        setPassword('');
        setRoomName('');
        setClosingCreate(false);
        setCreating(true);
      }
    };
    window.addEventListener('project-chat:create-room', openForm);
    return () =>
      window.removeEventListener('project-chat:create-room', openForm);
  }, [busy, loading]);
  const createRoom = () => {
    void action(async () => {
      const created: Room = await (
        await request(base, 'POST', { name: roomName, password })
      ).json();
      await loadRooms();
      setMessages([]);
      setSelected(created.id);
      setPassword('');
      setClosingCreate(true);
    });
  };
  useEffect(() => {
    const socket = io({ transports: ['websocket'] });
    const join = () => socket.emit('join-project-chat', { projectId });
    const refresh = (event: { projectId: string }) => {
      if (event.projectId !== projectId) return;
      void loadRooms().catch(() => setError('Could not refresh rooms.'));
      if (selected && room?.isMember)
        void loadMessages(selected)
          .then(setMessages)
          .catch(() => setMessages([]));
    };
    socket.on('connect', join);
    socket.on('project-chat-changed', refresh);
    return () => {
      socket.emit('leave-project-chat', { projectId });
      socket.disconnect();
    };
  }, [projectId, selected, room?.isMember, loadRooms, loadMessages]);
  const joinRoom = () => {
    if (!room) return;
    void action(async () => {
      await request(`${base}/${encodeURIComponent(room.id)}/join`, 'POST', {
        password,
      });
      await loadRooms();
      setPassword('');
    });
  };
  const joinRoomWithoutPassword = (target: Room) => {
    void action(async () => {
      await request(
        `${base}/${encodeURIComponent(target.id)}/join-as-admin`,
        'POST'
      );
      await loadRooms();
      setMessages([]);
      setSelected(target.id);
      setPassword('');
    });
  };
  const setRoomPassword = () => {
    if (!room) return;
    void action(async () => {
      await request(
        `${base}/${encodeURIComponent(room.id)}/password`,
        'PATCH',
        { password }
      );
      await loadRooms();
      setPassword('');
      setSettingPassword(false);
    });
  };
  const renameRoom = () => {
    if (!room) return;
    const name = newRoomName.trim();
    if (!name || name === room.name) {
      setRenaming(false);
      return;
    }
    void action(async () => {
      await request(`${base}/${encodeURIComponent(room.id)}`, 'PATCH', {
        name,
      });
      await loadRooms();
      setRenaming(false);
    });
  };
  const deleteRoom = () => {
    if (!room) return;
    void action(async () => {
      await request(`${base}/${encodeURIComponent(room.id)}`, 'DELETE');
      await loadRooms();
      setConfirmDelete(false);
    });
  };
  const changeMessage = (message: Message, remove: boolean) => {
    if (!selected) return;
    const text = remove
      ? null
      : window.prompt('Изменить сообщение', message.text);
    if (remove && !window.confirm('Удалить сообщение?')) return;
    if (!remove && (!text?.trim() || text.trim() === message.text)) return;
    void action(async () => {
      await request(
        `${base}/${encodeURIComponent(selected)}/messages/${encodeURIComponent(message.id)}`,
        remove ? 'DELETE' : 'PATCH',
        remove ? undefined : { text }
      );
      setMessages(await loadMessages(selected));
    });
  };
  const send = () => {
    if (!selected || !value.trim()) return;
    const text = value;
    void action(async () => {
      await request(
        `${base}/${encodeURIComponent(selected)}/messages`,
        'POST',
        { text }
      );
      setValue('');
      setMessages(await loadMessages(selected));
    });
  };
  const button =
    'rounded-md border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50';
  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {creating && (
        <form
          className={`absolute top-2 right-3 z-50 flex w-[min(22rem,calc(100%-1.5rem))] flex-col gap-2 rounded-md border bg-popover p-3 text-popover-foreground shadow-md duration-200 motion-reduce:duration-0 ${closingCreate ? 'animate-out fade-out-0 zoom-out-95' : 'animate-in fade-in-0 zoom-in-95'}`}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && closingCreate) {
              setCreating(false);
              setClosingCreate(false);
            }
          }}
          onSubmit={(event) => {
            event.preventDefault();
            createRoom();
          }}>
          <h2 className="text-sm font-semibold">Create room</h2>
          <label className="flex flex-col gap-1 text-xs">
            Room name
            <input
              className="rounded-sm border bg-transparent px-3 py-2 text-sm"
              value={roomName}
              onChange={(event) => setRoomName(event.target.value)}
              maxLength={80}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            Password
            <input
              className="rounded-sm border bg-transparent px-3 py-2 text-sm"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
          </label>
          <div className="flex gap-2">
            <button className={button} type="submit" disabled={busy}>
              Create room
            </button>
            <button
              className={button}
              type="button"
              onClick={() => {
                setClosingCreate(true);
                setPassword('');
              }}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="px-6 pt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-2 p-2 md:grid-cols-[16rem_minmax(0,1fr)] md:grid-rows-1 md:gap-4 md:p-6">
        <aside className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-md border p-3">
          <div>
            <h1 className="text-lg font-semibold">Chat rooms</h1>
            <p className="text-xs text-muted-foreground">
              Messages are visible only to room members.
            </p>
          </div>
          <div className="flex min-h-0 gap-2 overflow-auto md:flex-col">
            {rooms.map((item) => (
              <div key={item.id} className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  aria-pressed={selected === item.id}
                  onClick={() => {
                    setMessages([]);
                    setPassword('');
                    setSettingPassword(false);
                    setConfirmDelete(false);
                    setSelected(item.id);
                  }}
                  className={`${button} shrink-0 text-left ${selected === item.id ? 'border-primary bg-primary/10' : ''}`}>
                  {item.name}
                </button>
                {!item.isMember && item.canEnterWithoutPassword && (
                  <button
                    type="button"
                    className={button}
                    disabled={busy}
                    aria-label={`Войти без пароля: ${item.name}`}
                    onClick={() => joinRoomWithoutPassword(item)}>
                    Войти без пароля
                  </button>
                )}
              </div>
            ))}
            {!loading && rooms.length === 0 && (
              <p className="text-sm text-muted-foreground">No rooms yet.</p>
            )}
          </div>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-col rounded-md border">
          {!room ? (
            <p className="m-auto p-6 text-center text-sm text-muted-foreground">
              Create a private room to start chatting.
            </p>
          ) : !room.isMember ? (
            <form
              className="m-auto flex flex-col gap-3 p-6"
              onSubmit={(event) => {
                event.preventDefault();
                joinRoom();
              }}>
              <p>Enter the room password to view its messages.</p>
              <label className="flex flex-col gap-1 text-sm">
                Room password
                <input
                  type="password"
                  autoComplete="current-password"
                  className="rounded-sm border bg-transparent px-3 py-2"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>
              <button
                className={button}
                disabled={busy || !room.hasPassword}
                type="submit">
                Enter room
              </button>
              {room.canEnterWithoutPassword && (
                <button
                  className={button}
                  disabled={busy}
                  type="button"
                  onClick={() => joinRoomWithoutPassword(room)}>
                  Enter without password
                </button>
              )}
              {!room.hasPassword && !room.canEnterWithoutPassword && (
                <p>The room owner must set a password first.</p>
              )}
            </form>
          ) : (
            <div className="flex h-full min-h-0 flex-col gap-3 p-3 sm:p-5">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <h2 className="font-semibold">{room.name}</h2>
                <div className="flex gap-2">
                  {room.isOwner && !room.hasPassword && (
                    <button
                      className={button}
                      onClick={() => {
                        setPassword('');
                        setSettingPassword(true);
                      }}>
                      Set password
                    </button>
                  )}
                  {room.isOwner && (
                    <>
                      <Popover
                        open={renaming}
                        onOpenChange={(open) => {
                          setRenaming(open);
                          if (open) setNewRoomName(room.name);
                        }}>
                        <PopoverTrigger
                          className="flex min-h-10 items-center justify-center rounded-sm bg-secondary px-3 text-sm font-medium text-secondary-foreground"
                          disabled={busy}>
                          Rename
                        </PopoverTrigger>
                        <PopoverContent
                          align="end"
                          className="w-[min(20rem,calc(100vw-2rem))] rounded-md border border-border p-4 shadow-lg duration-200 motion-reduce:duration-0">
                          <form
                            className="space-y-4"
                            onSubmit={(event) => {
                              event.preventDefault();
                              renameRoom();
                            }}>
                            <h3 className="text-sm font-semibold">
                              Название комнаты
                            </h3>
                            <label className="block space-y-1.5 text-xs font-medium">
                              Название комнаты
                              <Input
                                value={newRoomName}
                                onChange={(event) =>
                                  setNewRoomName(event.target.value)
                                }
                                maxLength={80}
                                required
                                autoFocus
                              />
                            </label>
                            <div className="flex justify-end gap-2 border-t border-border pt-3">
                              <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={() => setRenaming(false)}>
                                Отмена
                              </Button>
                              <Button
                                type="submit"
                                disabled={busy || !newRoomName.trim()}>
                                Сохранить
                              </Button>
                            </div>
                          </form>
                        </PopoverContent>
                      </Popover>
                      <button
                        className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-sm bg-secondary px-3 text-sm font-medium text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={busy}
                        onClick={() => setConfirmDelete(true)}>
                        Delete room
                      </button>
                    </>
                  )}
                </div>
              </header>
              {confirmDelete && (
                <div
                  role="group"
                  aria-label="Confirm room deletion"
                  className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
                  <span>Delete “{room.name}” and all its messages?</span>
                  <button
                    className={button}
                    disabled={busy}
                    onClick={deleteRoom}>
                    Confirm delete
                  </button>
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              )}
              {settingPassword && (
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setRoomPassword();
                  }}>
                  <label className="flex flex-col gap-1 text-xs">
                    Room password
                    <input
                      type="password"
                      autoComplete="new-password"
                      className="rounded-sm border bg-transparent px-3 py-2"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={8}
                      maxLength={128}
                      required
                    />
                  </label>
                  <button type="submit" className={button} disabled={busy}>
                    Save
                  </button>
                  <button
                    type="button"
                    className={button}
                    onClick={() => {
                      setPassword('');
                      setSettingPassword(false);
                    }}>
                    Cancel
                  </button>
                </form>
              )}
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
                {messages.length === 0 && (
                  <p className="m-auto text-sm text-muted-foreground">
                    Пока нет сообщений.
                  </p>
                )}
                {messages.map((message) => (
                  <article key={message.id} className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">
                      {message.user.name || 'User'}
                    </p>
                    <p className="break-words whitespace-pre-wrap">
                      {message.text}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <time dateTime={message.createdAt}>
                        {new Date(message.createdAt).toLocaleString()}
                      </time>
                      {message.userId === currentUserId && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => changeMessage(message, false)}>
                            Изменить
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => changeMessage(message, true)}>
                            Удалить
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}>
                <input
                  aria-label="Сообщение"
                  className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2"
                  value={value}
                  maxLength={4000}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="Сообщение..."
                />
                <button
                  className={button}
                  disabled={busy || !value.trim()}
                  type="submit">
                  Отправить
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
