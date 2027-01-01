'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';

type SessionFiltersProps = {
  projects: { id: string; name: string }[];
  tasks: { id: string; title: string; projectId: string }[];
};

const RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
] as const;

const controlClassName =
  'h-9 rounded-md border border-input bg-transparent px-3 text-sm';

export function SessionFilters({ projects, tasks }: SessionFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentRange = searchParams.get('range') ?? 'today';
  const currentProjectId = searchParams.get('projectId') ?? '';
  const currentTaskId = searchParams.get('taskId') ?? '';
  const currentFrom = searchParams.get('from') ?? '';
  const currentTo = searchParams.get('to') ?? '';

  function updateParams(patch: Record<string, string | null>) { //patch : { taskId: 't1', projectId: 'p1' }
    const params = new URLSearchParams(searchParams.toString()); // url searchparam copies the existing url and convert into string to append further 'range = week'
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') params.delete(k);
      else params.set(k, v);
    }
    router.push(`/sessions?${params.toString()}`);
  }

  const visibleTasks = currentProjectId
    ? tasks.filter((t) => t.projectId === currentProjectId)
    : tasks;

  function handleProjectChange(v: string) {
    if (v === '') {
      updateParams({ projectId: null, taskId: null });
      return;
    }

    const currentTask = currentTaskId
      ? tasks.find((t) => t.id === currentTaskId)
      : undefined;
    const keepTaskId = currentTask && currentTask.projectId === v;

    updateParams({
      projectId: v,
      taskId: keepTaskId ? currentTaskId : null,
    });
  }

  function handleTaskChange(v: string) {
    if (v === '') {
      updateParams({ taskId: null });
      return;
    }

    const selectedTask = tasks.find((t) => t.id === v); // selectedTask is to select the projectId for a particular task automatically
    if (!selectedTask) return;

    updateParams({
      taskId: v,
      projectId: selectedTask.projectId,
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <Button
            key={r.value}
            type="button"
            size="sm"
            variant={currentRange === r.value ? 'default' : 'outline'}
            onClick={() => updateParams({ range: r.value })}
          >
            {r.label}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by project"
          value={currentProjectId}
          onChange={(e) => handleProjectChange(e.target.value)}
          className={controlClassName}
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by task"
          value={currentTaskId}
          onChange={(e) => handleTaskChange(e.target.value)}
          className={controlClassName}
        >
          <option value="">All tasks</option>
          {visibleTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>

        {currentRange === 'custom' && (
          <>
            <input
              type="date"
              aria-label="From date"
              value={currentFrom}
              onChange={(e) => updateParams({ from: e.target.value })}
              className={controlClassName}
            />
            <input
              type="date"
              aria-label="To date"
              value={currentTo}
              onChange={(e) => updateParams({ to: e.target.value })}
              className={controlClassName}
            />
          </>
        )}
      </div>
    </div>
  );
}
