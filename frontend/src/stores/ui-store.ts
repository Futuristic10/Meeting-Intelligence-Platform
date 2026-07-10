import { create } from 'zustand';

interface UiState {
  sidebarOpen: boolean;
  commandOpen: boolean;
  uploadDialogOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setUploadDialogOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  commandOpen: false,
  uploadDialogOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setUploadDialogOpen: (open) => set({ uploadDialogOpen: open }),
}));
