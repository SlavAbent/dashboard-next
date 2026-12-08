import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type DashboardLayout = {
  order: string[];
  hiddenIds: string[];
};

type DashboardLayoutStore = DashboardLayout & {
  isLocked: boolean;
  setOrder: (order: string[]) => void;
  reconcileLayout: (availableIds: string[]) => void;
  addWidget: (id: string) => void;
  removeWidget: (id: string) => void;
  toggleLocked: () => void;
};

export const reconcileDashboardLayout = (
  order: string[],
  hiddenIds: string[],
  availableIds: string[]
): DashboardLayout => {
  const availableIdSet = new Set(availableIds);
  const knownHiddenIds = hiddenIds.filter((id) => availableIdSet.has(id));
  const hiddenIdSet = new Set(knownHiddenIds);
  const knownVisibleIds = order.filter(
    (id) => availableIdSet.has(id) && !hiddenIdSet.has(id)
  );
  const newVisibleIds = availableIds.filter(
    (id) => !knownVisibleIds.includes(id) && !hiddenIdSet.has(id)
  );

  return {
    order: [...knownVisibleIds, ...newVisibleIds],
    hiddenIds: knownHiddenIds,
  };
};

export const useDashboardLayoutStore = create<DashboardLayoutStore>()(
  persist(
    (set) => ({
      order: [],
      hiddenIds: [],
      isLocked: true,
      setOrder: (order) => set({ order }),
      reconcileLayout: (availableIds) =>
        set((state) =>
          reconcileDashboardLayout(state.order, state.hiddenIds, availableIds)
        ),
      addWidget: (id) =>
        set((state) => ({
          hiddenIds: state.hiddenIds.filter((hiddenId) => hiddenId !== id),
          order: state.order.includes(id) ? state.order : [...state.order, id],
        })),
      removeWidget: (id) =>
        set((state) => ({
          hiddenIds: state.hiddenIds.includes(id)
            ? state.hiddenIds
            : [...state.hiddenIds, id],
          order: state.order.filter((visibleId) => visibleId !== id),
        })),
      toggleLocked: () => set((state) => ({ isLocked: !state.isLocked })),
    }),
    {
      name: 'dashboard-layout',
      partialize: (state) => ({
        order: state.order,
        hiddenIds: state.hiddenIds,
      }),
      skipHydration: true,
    }
  )
);
