import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockRefresh = jest.fn();
let mockPathname = '/dashboard';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ refresh: mockRefresh }),
}));
jest.mock('@/shared/ui/index', () => ({
  SvgIcon: () => null,
  Button: jest.requireActual('@/shared/components/button/button').Button,
  Input: jest.requireActual('@/shared/components/input/input').Input,
}));

import { useAsideStore } from '@/entities/aside/model/aside.store';
import { ProjectsMenu } from '@/widgets/aside/ui/projectsMenu';

describe('ProjectsMenu', () => {
  beforeEach(() => {
    mockPathname = '/dashboard';
    mockRefresh.mockClear();
    document.cookie = 'dashboard_project=; Path=/; Max-Age=0';
    useAsideStore.setState({ collapsed: true });
    global.fetch = jest.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () =>
        url.endsWith('/invitations') || url.endsWith('/members')
          ? []
          : [{ id: 'p1', name: 'Проект А', archivedAt: null, isOwner: true }],
    }));
  });

  it('highlights the whole projects row only on project pages', async () => {
    useAsideStore.setState({ collapsed: false });
    mockPathname = '/projects/p1/tasks';
    const { rerender } = render(<ProjectsMenu />);
    await act(async () => {});
    const projects = screen.getByRole('button', { name: 'Проекты' });
    const add = screen.getByRole('button', { name: 'Добавить проект' });
    expect(projects).toHaveAttribute('aria-current', 'location');
    expect(projects.parentElement).toHaveAttribute('data-active', 'true');
    expect(projects.parentElement).toContainElement(add);

    mockPathname = '/dashboard';
    rerender(<ProjectsMenu />);
    expect(projects).not.toHaveAttribute('aria-current');
    expect(projects.parentElement).not.toHaveAttribute('data-active');
  });

  it('keeps multiple projects expanded independently', async () => {
    const user = userEvent.setup();
    useAsideStore.setState({ collapsed: false });
    global.fetch = jest.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () =>
        url.endsWith('/invitations')
          ? []
          : [
              { id: 'p1', name: 'Первый', archivedAt: null, isOwner: true },
              { id: 'p2', name: 'Второй', archivedAt: null, isOwner: true },
            ],
    }));
    render(<ProjectsMenu />);
    await user.click(screen.getByRole('button', { name: 'Проекты' }));
    const first = await screen.findByRole('button', { name: 'Первый' });
    const second = screen.getByRole('button', { name: 'Второй' });
    await user.click(first);
    await user.click(second);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('link', { name: 'Задачи' })).toHaveLength(2);
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(second).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens the sidebar and expands the project list from the icon', async () => {
    const user = userEvent.setup();
    render(<ProjectsMenu />);

    const button = screen.getByRole('button', { name: 'Проекты' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button.parentElement).toHaveAttribute('data-active', 'true');
    const project = await screen.findByRole('button', { name: 'Проект А' });
    expect(project).toBeInTheDocument();
    expect(useAsideStore.getState().collapsed).toBe(false);

    await user.click(project);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Задачи' })).toHaveAttribute(
      'href',
      '/projects/p1/tasks'
    );
    expect(screen.getByRole('link', { name: 'Календарь' })).toHaveAttribute(
      'href',
      '/projects/p1/calendar'
    );
    expect(screen.getByRole('link', { name: 'Чат' })).toHaveAttribute(
      'href',
      '/projects/p1/chat'
    );

    await user.click(
      screen.getByRole('button', { name: 'Действия проекта Проект А' })
    );
    expect(
      screen.queryByRole('menuitem', { name: 'Участники' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Пригласить' })
    ).not.toBeInTheDocument();
    await user.click(
      await screen.findByRole('menuitem', { name: 'Переименовать' })
    );
    expect(
      screen.getByRole('textbox', { name: 'Название проекта' })
    ).toHaveValue('Проект А');

    await user.click(project);
    await user.click(project);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button.parentElement).not.toHaveAttribute('data-active');
    expect(
      screen.queryByRole('button', { name: 'Проект А' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Добавить проект' }));
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button.parentElement).toHaveAttribute('data-active', 'true');
    expect(
      screen.getByRole('textbox', { name: 'Название проекта' })
    ).toHaveValue('');
  });

  it('invites a participant using the project menu form', async () => {
    const user = userEvent.setup();
    useAsideStore.setState({ collapsed: false });
    render(<ProjectsMenu />);
    await user.click(screen.getByRole('button', { name: 'Проекты' }));
    await user.click(
      await screen.findByRole('button', { name: 'Действия проекта Проект А' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Пригласить участника' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Email участника' }),
      'person@example.com'
    );
    await user.click(screen.getByRole('button', { name: 'Пригласить' }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/v1/projects/p1/invitations',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'person@example.com' }),
        })
      )
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Email участника' })
      ).not.toBeInTheDocument()
    );
  });

  it('asks for confirmation before archiving a project', async () => {
    const user = userEvent.setup();
    useAsideStore.setState({ collapsed: false });
    render(<ProjectsMenu />);
    await user.click(screen.getByRole('button', { name: 'Проекты' }));
    await user.click(
      await screen.findByRole('button', { name: 'Действия проекта Проект А' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'В архив' }));
    expect(
      screen.getByRole('group', { name: 'Подтверждение архивации' })
    ).toBeVisible();
    expect(global.fetch).not.toHaveBeenCalledWith(
      '/api/v1/projects/p1',
      expect.objectContaining({ method: 'DELETE' })
    );
    await user.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(
      screen.queryByRole('group', { name: 'Подтверждение архивации' })
    ).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'В архив' }));
    await user.click(screen.getByRole('button', { name: 'В архив' }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/v1/projects/p1',
        expect.objectContaining({ method: 'DELETE' })
      )
    );
  });

  it('creates and renames a project from the floating menus', async () => {
    const user = userEvent.setup();
    useAsideStore.setState({ collapsed: false });
    render(<ProjectsMenu />);

    await user.click(screen.getByRole('button', { name: 'Добавить проект' }));
    const createName = screen.getByRole('textbox', {
      name: 'Название проекта',
    });
    await user.type(createName, 'Новый');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/projects',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Новый' }),
      })
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Название проекта' })
      ).not.toBeInTheDocument()
    );

    const actions = await screen.findByRole('button', {
      name: 'Действия проекта Проект А',
    });
    await user.click(actions);
    await user.click(
      await screen.findByRole('menuitem', { name: 'Переименовать' })
    );
    const editName = screen.getByRole('textbox', { name: 'Название проекта' });
    await user.clear(editName);
    await user.type(editName, 'Новое название');
    expect(editName).toHaveValue('Новое название');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/projects/p1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ name: 'Новое название' }),
      })
    );
  });
});
