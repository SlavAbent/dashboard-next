import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ProjectChat } from './projectChat';

jest.mock('socket.io-client', () => ({
  io: () => ({ on: jest.fn(), emit: jest.fn(), disconnect: jest.fn() }),
}));

test('creates a project room with a masked password', async () => {
  const user = userEvent.setup();
  const fetchMock = jest
    .fn()
    .mockImplementation(async (_url: string, options: RequestInit) => ({
      ok: true,
      json: async () =>
        options.method === 'POST'
          ? {
              id: 'room',
              name: 'Team',
              isOwner: true,
              isMember: true,
              hasPassword: true,
            }
          : [],
    }));
  global.fetch = fetchMock;
  render(<ProjectChat projectId="project" currentUserId="user" />);
  await screen.findByText('No rooms yet.');
  fireEvent(window, new Event('project-chat:create-room'));
  await user.type(screen.getByLabelText('Room name'), 'Team');
  const password = screen.getByLabelText('Password');
  expect(password).toHaveAttribute('type', 'password');
  await user.type(password, 'secure-password');
  await user.click(screen.getByRole('button', { name: 'Create room' }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/projects/project/chat/rooms',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Team', password: 'secure-password' }),
      })
    )
  );
});

test('offers password-free entry only when the server permits it', async () => {
  const user = userEvent.setup();
  const lockedRoom = {
    id: 'room',
    name: 'Private',
    isOwner: false,
    isMember: false,
    hasPassword: true,
    canEnterWithoutPassword: true,
  };
  const fetchMock = jest
    .fn()
    .mockImplementation(async (_url: string, options: RequestInit) => ({
      ok: true,
      json: async () => (options.method === 'POST' ? {} : [lockedRoom]),
    }));
  global.fetch = fetchMock;
  const { unmount } = render(
    <ProjectChat projectId="project" currentUserId="admin" />
  );
  expect(await screen.findByLabelText('Room password')).toHaveAttribute(
    'type',
    'password'
  );
  await user.click(
    screen.getByRole('button', { name: 'Enter without password' })
  );
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/projects/project/chat/rooms/room/join-as-admin',
      expect.objectContaining({ method: 'POST' })
    )
  );
  unmount();
  lockedRoom.canEnterWithoutPassword = false;
  render(<ProjectChat projectId="project" currentUserId="member" />);
  await screen.findByLabelText('Room password');
  expect(
    screen.queryByRole('button', { name: 'Enter without password' })
  ).not.toBeInTheDocument();
});
