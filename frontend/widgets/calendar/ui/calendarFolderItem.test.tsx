import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@/shared/ui/index', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({
    children,
    ...props
  }: React.ComponentProps<'button'>) => <button {...props}>{children}</button>,
  DropdownMenuItem: ({ children, onClick }: React.ComponentProps<'button'>) => (
    <button onClick={onClick}>{children}</button>
  ),
}));
jest.mock('@/widgets/calendar/ui/calendarItemContent', () => ({
  CalendarItemContent: ({ title }: { title: string }) => <span>{title}</span>,
}));

import { CalendarFolderItem } from './calendarFolderItem';

it('offers folder deletion in the actions menu', async () => {
  const onDelete = jest.fn();
  const user = userEvent.setup();
  render(
    <CalendarFolderItem
      folder={{
        id: 'folder-1',
        title: 'Folder',
        columnId: 'planning',
        order: 0,
        startDate: null,
        endDate: null,
        priority: 'none',
      }}
      onDelete={onDelete}
      onEdit={jest.fn()}
      onCreateTask={jest.fn()}
      onMoveTask={jest.fn()}
    />
  );

  await user.click(screen.getByRole('button', { name: 'Actions for Folder' }));
  await user.click(screen.getByRole('button', { name: 'Delete folder' }));
  expect(onDelete).toHaveBeenCalledWith('folder-1');
});
