import { create } from 'zustand';

export type SetupContext = {
  projectId: string;
  taskId: string;
  projectName: string;
  taskTitle: string;
};

type SetupState = {
  setup: SetupContext | null;
  openSetup: (ctx: SetupContext) => void;
  closeSetup: () => void;
};

export const useSetupStore = create<SetupState>()((set) => ({
  setup: null,
  openSetup: (ctx) => set({ setup: ctx }),
  closeSetup: () => set({ setup: null }),
}));
