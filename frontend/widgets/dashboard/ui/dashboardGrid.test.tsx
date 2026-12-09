import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';

import type { DashboardWidgetItem } from '../model/dashboardLayout.types';
import { DashboardGrid } from './dashboardGrid';

jest.mock('@/features/dashboardWidgets', () => {
  const state = {
    order: ['clock', 'weather'],
    hiddenIds: [] as string[],
    isLocked: true,
    setOrder: jest.fn(),
    reconcileLayout: jest.fn(),
    removeWidget: jest.fn(),
  };
  const useDashboardLayoutStore = Object.assign(
    <T,>(selector: (store: typeof state) => T) => selector(state),
    {
      persist: {
        rehydrate: jest.fn(() => Promise.resolve()),
      },
    }
  );

  return {
    reconcileDashboardLayout: (order: string[]) => ({ order }),
    useDashboardLayoutStore,
  };
});

jest.mock('@dnd-kit/react/sortable', () => ({
  isSortable: () => true,
}));

jest.mock('@dnd-kit/react', () => ({
  DragDropProvider: ({
    children,
    onDragEnd,
  }: {
    children: ReactNode;
    onDragEnd: (event: unknown) => void;
  }) => (
    <>
      <button
        type="button"
        onClick={() =>
          onDragEnd({
            canceled: false,
            operation: {
              source: { initialIndex: 0, index: 1 },
            },
          })
        }>
        Finish drag
      </button>
      {children}
    </>
  ),
}));

jest.mock('./sortableDashboardWidget', () => ({
  SortableDashboardWidget: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));

type MockLayoutState = {
  order: string[];
  hiddenIds: string[];
  isLocked: boolean;
  setOrder: jest.Mock;
  reconcileLayout: jest.Mock;
  removeWidget: jest.Mock;
};

const { useDashboardLayoutStore: mockUseDashboardLayoutStore } =
  jest.requireMock('@/features/dashboardWidgets') as {
    useDashboardLayoutStore: <T>(selector: (state: MockLayoutState) => T) => T;
  };
const mockLayoutState = mockUseDashboardLayoutStore((state) => state);
const mockSetOrder = mockLayoutState.setOrder;
const mockReconcileLayout = mockLayoutState.reconcileLayout;
const mockRemoveWidget = mockLayoutState.removeWidget;

const widgets: DashboardWidgetItem[] = [
  {
    id: 'clock',
    size: 'medium',
    content: <div>Clock</div>,
  },
  {
    id: 'weather',
    size: 'medium',
    content: <div>Weather</div>,
  },
];

describe('DashboardGrid', () => {
  beforeEach(() => {
    mockLayoutState.isLocked = true;
    mockSetOrder.mockClear();
    mockReconcileLayout.mockClear();
    mockRemoveWidget.mockClear();
  });

  it('does not update widget order when the dashboard is locked', async () => {
    const user = userEvent.setup();
    render(<DashboardGrid widgets={widgets} />);

    await user.click(screen.getByRole('button', { name: 'Finish drag' }));

    expect(mockSetOrder).not.toHaveBeenCalled();
  });

  it('updates widget order when the dashboard is unlocked', async () => {
    const user = userEvent.setup();
    mockLayoutState.isLocked = false;
    render(<DashboardGrid widgets={widgets} />);

    await user.click(screen.getByRole('button', { name: 'Finish drag' }));

    expect(mockSetOrder).toHaveBeenCalledWith(['weather', 'clock']);
  });
});
