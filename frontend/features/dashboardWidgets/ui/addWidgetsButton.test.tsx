import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps, ReactNode } from 'react';

import { useDashboardLayoutStore } from '../model/dashboardLayout.store';
import { AddWidgetsButton } from './addWidgetsButton';

jest.mock('@/shared/ui/index', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const DrawerContext = React.createContext<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
  } | null>(null);

  return {
    Button: ({
      variant,
      size,
      ...props
    }: ComponentProps<'button'> & { variant?: string; size?: string }) => {
      void variant;
      void size;
      return <button {...props} />;
    },
    Drawer: ({
      children,
      open,
      onOpenChange,
    }: {
      children: ReactNode;
      open: boolean;
      onOpenChange: (open: boolean) => void;
    }) => (
      <DrawerContext.Provider value={{ open, onOpenChange }}>
        {children}
      </DrawerContext.Provider>
    ),
    DrawerContent: ({ children }: { children: ReactNode }) => {
      const drawer = React.useContext(DrawerContext);
      return drawer?.open ? (
        <div role="dialog" aria-label="Add widgets">
          {children}
        </div>
      ) : null;
    },
    DrawerHeader: ({ children }: { children: ReactNode }) => (
      <div>{children}</div>
    ),
    DrawerTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
    DrawerDescription: ({ children }: { children: ReactNode }) => (
      <p>{children}</p>
    ),
    DrawerCloseButton: () => {
      const drawer = React.useContext(DrawerContext);
      return (
        <button type="button" onClick={() => drawer?.onOpenChange(false)}>
          Close
        </button>
      );
    },
    PlusIcon: () => <svg aria-hidden="true" />,
    TypographyP: ({ text }: { text: string }) => <p>{text}</p>,
    TypographySmall: ({ text }: { text: string }) => <small>{text}</small>,
  };
});

describe('AddWidgetsButton', () => {
  beforeEach(() => {
    useDashboardLayoutStore.setState({
      order: [],
      hiddenIds: [],
      isLocked: false,
    });
  });

  it('opens and closes the widget drawer', async () => {
    const user = userEvent.setup();
    render(<AddWidgetsButton />);

    await user.click(screen.getByRole('button', { name: 'Add widgets' }));
    expect(screen.getByRole('dialog', { name: 'Add widgets' })).toBeVisible();
    expect(
      screen.getByText(/Task progress: Done and pending tasks/)
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Other activities' })
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Add widgets' })).toBeNull();
  });

  it('adds a removed widget from the catalog', async () => {
    const user = userEvent.setup();
    useDashboardLayoutStore.setState({
      order: ['clock'],
      hiddenIds: ['weather'],
    });
    render(<AddWidgetsButton />);

    await user.click(screen.getByRole('button', { name: 'Add widgets' }));
    const weatherSection = screen
      .getByRole('heading', { name: 'Weather' })
      .closest('section');
    expect(weatherSection).not.toBeNull();

    await user.click(
      within(weatherSection as HTMLElement).getByRole('button', {
        name: 'Add Weather',
      })
    );
    expect(useDashboardLayoutStore.getState()).toMatchObject({
      order: ['clock', 'weather'],
      hiddenIds: [],
    });
  });
});
