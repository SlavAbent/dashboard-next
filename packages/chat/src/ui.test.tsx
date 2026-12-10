import '@testing-library/jest-dom';

import { render, screen } from '@testing-library/react';

import { useMessageStore } from './store';
import { ChatBoard } from './ui';

jest.mock('./hooks', () => ({
  useConnectChat: () => 'idle',
  useSendMessage: () => ({ sendMessage: jest.fn() }),
}));

describe('ChatBoard room access', () => {
  beforeEach(() => {
    useMessageStore.setState({ messages: [] });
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
          author: { id: 'user-1', firstName: 'Test', lastName: 'User' },
        },
      ],
    });

    render(
      <ChatBoard
        initialRooms={[{ id: 'room-1', name: 'Private', isMember: false }]}
      />
    );

    expect(screen.getByLabelText('Room password')).toHaveAttribute(
      'type',
      'password'
    );
    expect(screen.queryByText('private message')).not.toBeInTheDocument();
  });
});
