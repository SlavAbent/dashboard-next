import {
  ChatApiError,
  createChatRoom,
  deleteChatMessage,
  deleteChatRoom,
  joinChatRoom,
  leaveChatRoom,
  renameChatRoom,
  updateChatMessage,
} from './api';

const fetchMock = jest.fn();
const response = (body: unknown, status: number): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe('chat room API', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('sends room passwords only in protected POST bodies', async () => {
    fetchMock
      .mockResolvedValueOnce(
        response({ id: 'room-1', name: 'Private', isMember: true }, 201)
      )
      .mockResolvedValueOnce(response(null, 204));

    await createChatRoom('Private', 'password-123');
    await joinChatRoom('room-1', 'password-123');

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/v1/chat/rooms',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Private', password: 'password-123' }),
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/v1/chat/rooms/room-1/join',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ password: 'password-123' }),
      })
    );
  });

  it('exposes the server error code without exposing other response fields', async () => {
    fetchMock.mockResolvedValue(
      response(
        {
          error: {
            code: 'INVALID_ROOM_PASSWORD',
            message: 'Invalid room password',
          },
        },
        403
      )
    );

    await expect(joinChatRoom('room-1', 'incorrect')).rejects.toEqual(
      expect.objectContaining<Partial<ChatApiError>>({
        code: 'INVALID_ROOM_PASSWORD',
      })
    );
  });

  it('uses protected resource endpoints for room and message actions', async () => {
    fetchMock
      .mockResolvedValueOnce(response(undefined, 204))
      .mockResolvedValueOnce(response({ id: 'room-1', name: 'Renamed' }, 200))
      .mockResolvedValueOnce(response(undefined, 204))
      .mockResolvedValueOnce(
        response(
          {
            id: 'message-1',
            roomId: 'room-1',
            userId: 'user-1',
            text: 'Changed',
            createdAt: new Date(0).toISOString(),
            editedAt: new Date(1).toISOString(),
            author: null,
          },
          200
        )
      )
      .mockResolvedValueOnce(response(undefined, 204));

    await leaveChatRoom('room-1');
    await renameChatRoom('room-1', 'Renamed');
    await deleteChatRoom('room-1');
    await updateChatMessage('room-1', 'message-1', 'Changed');
    await deleteChatMessage('room-1', 'message-1');

    expect(
      fetchMock.mock.calls.map(([url, init]) => [url, init.method])
    ).toEqual([
      ['/api/v1/chat/rooms/room-1/members/me', 'DELETE'],
      ['/api/v1/chat/rooms/room-1', 'PATCH'],
      ['/api/v1/chat/rooms/room-1', 'DELETE'],
      ['/api/v1/chat/rooms/room-1/messages/message-1', 'PATCH'],
      ['/api/v1/chat/rooms/room-1/messages/message-1', 'DELETE'],
    ]);
  });
});
