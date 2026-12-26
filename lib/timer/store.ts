import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CUSTOM_MINUTES, MAX_SESSION_MINUTES, MIN_SESSION_MINUTES } from './constants';
import { clampMinutes } from './duration';
import { DEFAULT_THEME_ID, ThemeId } from './themes';

// Types
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';
export type SessionType = 'focus' | 'short_break' | 'long_break';

type TimerState = {
  status: TimerStatus;
  clientSessionId: string | null;
  projectId: string | null;
  taskId: string | null;
  taskTitle: string | null;
  projectName: string | null;
  startedAt: number | null;
  plannedSeconds: number;
  sessionType: SessionType;
  pausedAt: number | null;
  lastCustomMinutes: number;
  hasCustomHistory: boolean;
  themeId: ThemeId;
};

type StartPayload = {
  projectId: string;
  taskId: string;
  projectName: string;
  taskTitle: string;
  plannedSeconds: number;
  sessionType?: SessionType;
};

type TimerActions = {
  start: (payload: StartPayload) => void;
  complete: () => void;
  reset: () => void;
  pause: () => void;
  resume: () => void;
  setLastCustomMinutes: (minutes: number) => void;
  setThemeId: (id: ThemeId) => void;
};

// Initial state — extract as a constant so reset() can reuse it
const initialState: TimerState = {
  status: 'idle',
  clientSessionId: null,
  projectId: null,
  taskId: null,
  taskTitle: null,
  projectName: null,
  startedAt: null,
  plannedSeconds: 1500,
  sessionType: 'focus',
  pausedAt: null,
  lastCustomMinutes: DEFAULT_CUSTOM_MINUTES,
  hasCustomHistory: false,
  themeId:DEFAULT_THEME_ID,
};

export function getRemainingSeconds(
  state: Pick<TimerState, 'status' | 'plannedSeconds' | 'startedAt' | 'pausedAt'>
): number {
  const planned = Number.isFinite(state.plannedSeconds) ? Math.max(0, state.plannedSeconds) : 0;

  switch (state.status) {
    case 'idle':
      return planned;
    case 'completed':
      return 0;
    case 'paused': {
      if (state.startedAt === null || state.pausedAt === null) {
        return planned;
      }
      const elapsedSeconds = Math.floor((state.pausedAt - state.startedAt) / 1000);
      return Math.max(0, planned - elapsedSeconds);
    }
    case 'running': {
      if (state.startedAt === null) {
        return planned;
      }
      const elapsedSeconds = Math.floor((Date.now() - state.startedAt) / 1000);
      return Math.max(0, planned - elapsedSeconds);
    }
    default:
      return planned;
  }
}

// Store
export const useTimerStore = create<TimerState & TimerActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      start: (payload) =>
        set({
          status: 'running',
          clientSessionId: crypto.randomUUID(),
          startedAt: Date.now(),
          projectId: payload.projectId,
          taskId: payload.taskId,
          projectName: payload.projectName,
          taskTitle: payload.taskTitle,
          plannedSeconds: payload.plannedSeconds,
          sessionType: payload.sessionType ?? 'focus',
          pausedAt: null,
        }),

      complete: () => set({ status: 'completed', pausedAt: null }),

      reset: () => set((s) => ({...initialState, lastCustomMinutes: s.lastCustomMinutes, hasCustomHistory:s.hasCustomHistory, themeId: s.themeId })),

      pause: () => {
        const { status, startedAt } = get();
        if (status !== 'running' || startedAt === null) return;
        set({ status: 'paused', pausedAt: Date.now() });
      },

      resume: () => {
        const { status, startedAt, pausedAt } = get();
        if (status !== 'paused' || pausedAt === null || startedAt === null) return;
        set({
          startedAt: startedAt + (Date.now() - pausedAt),
          pausedAt: null,
          status: 'running',
        });
      },

      setThemeId: (id) => set({ themeId: id }),

      setLastCustomMinutes:(minutes) => {
        const clamped = clampMinutes(minutes);
        set({ lastCustomMinutes: clamped, hasCustomHistory: true });
      },
    }),
    { name: 'daas-timer' }
  )
);