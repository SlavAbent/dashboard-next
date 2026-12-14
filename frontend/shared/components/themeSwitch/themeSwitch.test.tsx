import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ThemeProvider } from '@/app/ThemeProvider';
import { useThemeStore } from '@/shared/store/themeStore';

import { ThemeSwitch } from './themeSwitch';

describe('ThemeSwitch', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'light' });
  });

  afterEach(() => {
    act(() => useThemeStore.setState({ theme: 'device' }));
  });

  it('opens the theme menu and applies the selected theme', async () => {
    const user = userEvent.setup();

    render(
      <ThemeSwitch user={{ name: 'Сергей Абент' }} onLogout={jest.fn()} />
    );
    const button = screen.getByRole('button', {
      name: 'Open user and theme menu',
    });

    expect(screen.getByText('С.Абент')).toHaveClass('max-w-0', 'opacity-0');

    button.focus();
    await user.keyboard('{ArrowDown}');
    expect(await screen.findByText('Сергей Абент')).toHaveClass('truncate');
    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Dark' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'System' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Yellow' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Green' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Red' }));
    expect(useThemeStore.getState().theme).toBe('red');
  });

  it('shows the user name in the trigger only when requested', () => {
    const { rerender } = render(
      <ThemeSwitch user={{ name: 'Сергей Абент' }} />
    );

    expect(screen.getByText('С.Абент')).toHaveClass('max-w-0');

    rerender(<ThemeSwitch user={{ name: 'Сергей Абент' }} showUserName />);

    expect(screen.getByText('С.Абент')).toHaveClass('max-w-28', 'opacity-100');
  });

  it('applies and saves a custom color', () => {
    render(
      <ThemeProvider>
        <ThemeSwitch />
      </ThemeProvider>
    );

    act(() => useThemeStore.getState().setCustomColor('#1456ab'));

    expect(useThemeStore.getState()).toMatchObject({
      theme: 'custom',
      customColor: '#1456ab',
    });
    expect(document.documentElement.dataset.theme).toBe('custom');
    expect(
      document.documentElement.style.getPropertyValue('--custom-theme-color')
    ).toBe('#1456ab');
    expect(
      JSON.parse(localStorage.getItem('theme-storage')!).state.customColor
    ).toBe('#1456ab');
  });

  it('updates the custom color when the palette is used', async () => {
    const user = userEvent.setup();
    const originalResizeObserver = global.ResizeObserver;
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    try {
      render(<ThemeSwitch />);
      screen.getByRole('button', { name: 'Open user and theme menu' }).focus();
      await user.keyboard('{ArrowDown}');
      await user.click(screen.getByRole('button', { name: 'Other Theme' }));
      const palette = document.querySelector('.rcp-saturation');
      expect(palette).not.toBeNull();
      await user.click(palette!);
      expect(useThemeStore.getState().theme).toBe('custom');
    } finally {
      global.ResizeObserver = originalResizeObserver;
    }
  });
});
