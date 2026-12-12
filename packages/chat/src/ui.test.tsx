import '@testing-library/jest-dom';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { deleteChatRoom, reviewChatRoom } from './api';
import { useMessageStore } from './store';
import { ChatBoard } from './ui/ChatBoard';

jest.mock('./api', () => ({
  ...jest.requireActual('./api'),
  reviewChatRoom: jest.fn(),
  deleteChatRoom: jest.fn(),
}));

jest.mock('./hooks', () => ({
  useChatRoomEvents: () => undefined,
  useConnectChat: () => 'idle',
  useSendMessage: () => ({ sendMessage: jest.fn() }),
}));

describe('ChatBoard room access', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = jest.fn();
  });

  beforeEach(() => {
    useMessageStore.setState({ messages: [] });
  });

  it('shows a notification when room review fails', async () => {
    jest.mocked(reviewChatRoom).mockRejectedValueOnce(new Error('Failed'));
    const onReviewError = jest.fn();
    render(
      <ChatBoard
        canApproveRooms
        isChatAdmin
        onReviewError={onReviewError}
        initialRooms={[
          {
            id: 'pending',
            name: 'Pending',
            isPending: true,
            isMember: false,
            isOwner: false,
          },
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(onReviewError).toHaveBeenCalled());
  });

  it('confirms room deletion in the interface', async () => {
    jest.mocked(deleteChatRoom).mockResolvedValueOnce(undefined);
    render(
      <ChatBoard
        initialRooms={[
          { id: 'room-1', name: 'Private', isMember: true, isOwner: true },
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete room' }));
    expect(
      screen.getByRole('group', { name: 'Confirm room deletion' })
    ).toBeVisible();
    expect(deleteChatRoom).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() => expect(deleteChatRoom).toHaveBeenCalledWith('room-1'));
  });

  it('shows a password input and hides messages for a locked room', () => {
    useMessageStore.setState({
      messages: [
        {
          id: 'message-1',
          roomId: 'room-1',
          userId: 'user-1',
          text: 'private message',
          createdAt: new Date(0).toISOString(),
          editedAt: null,
          author: { id: 'user-1', firstName: 'Test', lastName: 'User' },
        },
      ],
    });

    render(
      <ChatBoard
        initialRooms={[
          {
            id: 'room-1',
            name: 'Private',
            isMember: false,
            isOwner: false,
          },
        ]}
      />
    );

    expect(screen.getByLabelText('Room password')).toHaveAttribute(
      'type',
      'password'
    );
    expect(screen.queryByText('private message')).not.toBeInTheDocument();
  });

  it('shows owner and author actions for the current user', () => {
    useMessageStore.setState({
      messages: [
        {
          id: 'message-1',
          roomId: 'room-1',
          userId: 'user-1',
          text: 'my message',
          createdAt: new Date(0).toISOString(),
          editedAt: null,
          author: { id: 'user-1', firstName: 'Test', lastName: 'User' },
        },
      ],
    });

    render(
      <ChatBoard
        currentUser={{ id: 'user-1', firstName: 'Test', lastName: 'User' }}
        initialRooms={[
          {
            id: 'room-1',
            name: 'Private',
            isMember: true,
            isOwner: true,
          },
        ]}
      />
    );

    expect(screen.getByRole('button', { name: 'Rename' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete room' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible();
  });

  it('shows password-free entry and room deletion to the chat admin', () => {
    render(
      <ChatBoard
        initialRooms={[
          {
            id: 'room-1',
            name: 'Private',
            isMember: false,
            isOwner: false,
            isChatAdmin: true,
          },
        ]}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Enter without password' })
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete room' })).toBeVisible();
  });
});
