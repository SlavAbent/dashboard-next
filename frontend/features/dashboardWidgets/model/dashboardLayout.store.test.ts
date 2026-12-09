import {
  reconcileDashboardLayout,
  useDashboardLayoutStore,
} from './dashboardLayout.store';

describe('dashboard layout store', () => {
  beforeEach(() => {
    useDashboardLayoutStore.setState({
      order: [],
      hiddenIds: [],
      isLocked: true,
    });
  });

  it('keeps saved widgets, removes stale ids and appends new widgets', () => {
    expect(
      reconcileDashboardLayout(
        ['weather', 'removed', 'clock'],
        [],
        ['clock', 'pomodoro', 'weather']
      )
    ).toEqual({
      order: ['weather', 'clock', 'pomodoro'],
      hiddenIds: [],
    });
  });

  it('removes a widget and adds it back at the end', () => {
    useDashboardLayoutStore.setState({
      order: ['clock', 'weather'],
      hiddenIds: [],
    });

    useDashboardLayoutStore.getState().removeWidget('clock');
    expect(useDashboardLayoutStore.getState()).toMatchObject({
      order: ['weather'],
      hiddenIds: ['clock'],
    });

    useDashboardLayoutStore.getState().addWidget('clock');
    expect(useDashboardLayoutStore.getState()).toMatchObject({
      order: ['weather', 'clock'],
      hiddenIds: [],
    });
  });

  it('unlocks dashboard editing without changing the layout', () => {
    useDashboardLayoutStore.setState({
      order: ['clock'],
      hiddenIds: ['weather'],
      isLocked: true,
    });

    useDashboardLayoutStore.getState().toggleLocked();
    expect(useDashboardLayoutStore.getState()).toMatchObject({
      order: ['clock'],
      hiddenIds: ['weather'],
      isLocked: false,
    });
  });
});
