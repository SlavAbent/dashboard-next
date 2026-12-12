import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@/shared/ui/index', () => ({
  Button: jest.requireActual('@/shared/components/button/button').Button,
}));

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

import { ProjectArchive } from '@/widgets/aside/ui/projectArchive';

it('restores a project and notifies the project list', async () => {
  const user = userEvent.setup();
  const onChanged = jest.fn();
  window.addEventListener('projects:changed', onChanged);
  global.fetch = jest
    .fn()
    .mockImplementation(async (_url: string, init?: RequestInit) => ({
      ok: true,
      json: async () =>
        init?.method === 'POST'
          ? {}
          : [{ id: 'p1', name: 'Проект А', archivedAt: '2026-01-01' }],
    }));
  try {
    render(<ProjectArchive open onOpenChange={jest.fn()} />);
    expect(await screen.findByText('Проект А')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Восстановить' }));
    await waitFor(() =>
      expect(screen.queryByText('Проект А')).not.toBeInTheDocument()
    );
    expect(global.fetch).toHaveBeenCalledWith('/api/v1/projects/p1/restore', {
      method: 'POST',
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
  } finally {
    window.removeEventListener('projects:changed', onChanged);
  }
});

it('deletes an archived project only after confirmation', async () => {
  const user = userEvent.setup();
  global.fetch = jest
    .fn()
    .mockImplementation(async (_url: string, init?: RequestInit) => ({
      ok: true,
      json: async () =>
        init?.method === 'DELETE'
          ? {}
          : [{ id: 'p1', name: 'Проект А', archivedAt: '2026-01-01' }],
    }));
  try {
    render(<ProjectArchive open onOpenChange={jest.fn()} />);
    await screen.findByText('Проект А');
    await user.click(
      screen.getByRole('button', { name: 'Удалить проект Проект А' })
    );
    expect(global.fetch).not.toHaveBeenCalledWith(
      '/api/v1/projects/p1/permanent',
      { method: 'DELETE' }
    );
    expect(
      screen.getByRole('group', { name: 'Подтверждение удаления' })
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Отмена' }));
    await user.click(
      screen.getByRole('button', { name: 'Удалить проект Проект А' })
    );
    await user.click(
      screen.getByRole('button', { name: 'Удалить окончательно' })
    );
    await waitFor(() =>
      expect(screen.queryByText('Проект А')).not.toBeInTheDocument()
    );
    expect(global.fetch).toHaveBeenCalledWith('/api/v1/projects/p1/permanent', {
      method: 'DELETE',
    });
  } finally {
    jest.restoreAllMocks();
  }
});
