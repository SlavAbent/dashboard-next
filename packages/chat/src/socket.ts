'use client';

import { io } from 'socket.io-client';

export const socket = io({ autoConnect: false, transports: ['websocket'] });

export const SOCKET_EVENTS = {
  JOIN_ROOM: 'join-room',
  LEAVE_ROOM: 'leave-room',
  SEND_MESSAGE: 'send-message',
  RECEIVE_MESSAGE: 'receive-message',
  UPDATE_MESSAGE: 'update-message',
  DELETE_MESSAGE: 'delete-message',
  ROOM_RENAMED: 'room-renamed',
  ROOM_DELETED: 'room-deleted',
  ROOM_REQUESTED: 'room-requested',
  ROOM_REVIEWED: 'room-reviewed',
} as const;
