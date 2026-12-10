import { render, screen } from '@testing-library/react';

import { SortableDashboardWidget } from './sortableDashboardWidget';

const mockUseSortable = jest.fn((_input: unknown) => ({
  ref: jest.fn(),
  handleRef: jest.fn(),
  isDragging: false,
}));

jest.mock('@dnd-kit/react/sortable', () => ({
  useSortable: (input: unknown) => mockUseSortable(input),
}));

describe('SortableDashboardWidget', () => {
  beforeEach(() => {
    mockUseSortable.mockClear();
  });

  it('disables sorting and hides widget actions when locked', () => {
    render(
      <SortableDashboardWidget
        id="clock"
        index={0}
        size="medium"
        isLocked
        onRemove={jest.fn()}>
        Clock
      </SortableDashboardWidget>
    );

    expect(mockUseSortable).toHaveBeenCalledWith({
      id: 'clock',
      index: 0,
      disabled: true,
    });
    expect(
      screen.queryByRole('button', { name: 'Move clock widget' })
    ).not.toBeInTheDocument();
  });

  it('enables sorting and shows the drag handle when unlocked', () => {
    render(
      <SortableDashboardWidget
        id="clock"
        index={0}
        size="medium"
        isLocked={false}
        onRemove={jest.fn()}>
        Clock
      </SortableDashboardWidget>
    );

    expect(mockUseSortable).toHaveBeenCalledWith({
      id: 'clock',
      index: 0,
      disabled: false,
    });
    expect(
      screen.getByRole('button', { name: 'Move clock widget' })
    ).toBeVisible();
  });
});
