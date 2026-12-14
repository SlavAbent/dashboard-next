import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PropsWithChildren } from 'react';

let mockPathname = '/dashboard';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ refresh: jest.fn() }),
}));
jest.mock('@/shared/ui/index', () => ({
  Card: ({ children }: PropsWithChildren) => <div>{children}</div>,
  SvgIcon: () => null,
}));
jest.mock('@/widgets/aside/ui/folders/folderItem', () => ({
  FolderItem: ({ name, isActive }: { name: string; isActive: boolean }) => (
    <span data-active={isActive || undefined}>{name}</span>
  ),
}));

import { useAsideStore } from '@/entities/aside/model/aside.store';
import { navigationMenu } from '@/entities/navigation/model/navigation.config';
import { FoldersCreate } from '@/widgets/aside/ui/folders/foldersCreate';

it('highlights only one main item when projects is expanded', async () => {
  const user = userEvent.setup();
  useAsideStore.setState({ collapsed: false });
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => [] });
  const { rerender } = render(<FoldersCreate data={navigationMenu} />);
  expect(screen.getByText('Dashboard')).toHaveAttribute('data-active', 'true');
  const projects = screen.getByRole('button', { name: 'Projects' });
  await user.click(projects);
  expect(projects.parentElement).toHaveAttribute('data-active', 'true');
  expect(screen.getByText('Dashboard')).not.toHaveAttribute('data-active');
  mockPathname = '/chat';
  rerender(<FoldersCreate data={navigationMenu} />);
  expect(screen.getByText('Chat')).toHaveAttribute('data-active', 'true');
  expect(projects.parentElement).not.toHaveAttribute('data-active');
});
