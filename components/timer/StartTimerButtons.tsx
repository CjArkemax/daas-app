'use client';

import { useSetupStore } from '@/lib/timer/setup-store';
import { useTimerStore } from '@/lib/timer/store';
import { Button } from '../ui/button';

const PRESET_MINUTES = [25, 50, 60] as const;
const BUSY_REASON = 'Another session is running';

export default function StartTimerButtons({
  projectId,
  projectName,
  taskId,
  taskTitle,
}: {
  projectId: string;
  projectName: string;
  taskId: string;
  taskTitle: string;
}) {
  const status = useTimerStore((s) => s.status);
  const lastCustomMinutes = useTimerStore((s) => s.lastCustomMinutes);
  const hasCustomHistory = useTimerStore((s) => s.hasCustomHistory);

  const isBusy = status === 'running' || status === 'paused';
  const showLastCustom =
    hasCustomHistory && !PRESET_MINUTES.includes(lastCustomMinutes as (typeof PRESET_MINUTES)[number]);

  function handleClick(minutes: number) {
    useTimerStore.getState().start({
      projectId,
      projectName,
      taskId,
      taskTitle,
      plannedSeconds: minutes * 60,
      sessionType: 'focus',
    });
  }

  function handleOpenCustom() {
    useSetupStore.getState().openSetup({
      projectId,
      projectName,
      taskId,
      taskTitle,
    });
  }

  return (
    <div className="flex flex-wrap gap-1">
      {PRESET_MINUTES.map((minutes) => (
        <Button
          key={minutes}
          variant="ghost"
          size="sm"
          disabled={isBusy}
          title={isBusy ? BUSY_REASON : undefined}
          onClick={() => handleClick(minutes)}
        >
          {minutes}
        </Button>
      ))}

      {showLastCustom && (
        <Button
          variant="ghost"
          size="sm"
          disabled={isBusy}
          title={isBusy ? BUSY_REASON : undefined}
          onClick={() => handleClick(lastCustomMinutes)}
        >
          {lastCustomMinutes}m
        </Button>
      )}

      <Button
        variant="outline"
        size="sm"
        disabled={isBusy}
        title={isBusy ? BUSY_REASON : undefined}
        onClick={handleOpenCustom}
      >
        Custom
      </Button>
    </div>
  );
}
