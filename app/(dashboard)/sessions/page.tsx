import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/db';
import { profiles, projects, tasks } from '@/db/schema';
import { requireUser } from '@/lib/auth/requireUser';
import { getRangeBounds } from '@/lib/analytics/date-range';
import {  getTotalSeconds,  groupSessionsByDay,  listSessionsFiltered,} from '@/lib/analytics/sessions';
import { formatDuration } from '@/lib/timer/format';
import { SessionFilters } from '@/components/sessions/SessionFilters';
import { SessionDayGroup } from '@/components/sessions/SessionDayGroup';
import { sessionFiltersSchema } from '@/lib/validation/sessions';

function firstParam(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === 'string' ? v : undefined;
}

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();

  const [profile] = await db //timezone is fetched 
    .select({ timezone: profiles.timezone })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  const timezone = profile?.timezone ?? 'UTC';

  const sp = await searchParams; // params are extracted
  const raw = {
    range: firstParam(sp.range),
    projectId: firstParam(sp.projectId),
    taskId: firstParam(sp.taskId),
    from: firstParam(sp.from),
    to: firstParam(sp.to),
  };

  const parsed = sessionFiltersSchema.safeParse(raw);
  const { range, projectId, taskId, from, to } = parsed.success
    ? parsed.data
    : {
        range: 'today' as const,
        projectId: undefined,
        taskId: undefined,
        from: undefined,
        to: undefined,
      };

  const bounds = getRangeBounds(range, timezone, { from, to });

  const [projectList, taskList] = await Promise.all([
    db
      .select({ id: projects.id, name: projects.name })
      .from(projects)
      .where(and(eq(projects.userId, user.id), eq(projects.status, 'active')))
      .orderBy(projects.name),
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        projectId: tasks.projectId,
      })
      .from(tasks)
      .innerJoin(projects, eq(tasks.projectId, projects.id))
      .where(and(eq(tasks.userId, user.id), eq(projects.status, 'active'), ne(tasks.status, 'archived')))
      .orderBy(tasks.title),
  ]);

  const sessions = await listSessionsFiltered(user.id, bounds, {
    projectId,
    taskId,
  });

  const groups = groupSessionsByDay(sessions, timezone);
  const totalSeconds = getTotalSeconds(sessions);

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl">Sessions</h1>
      <SessionFilters projects={projectList} tasks={taskList} />
      {sessions.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          {range === 'today' && !projectId && !taskId
            ? 'No focus sessions today. What are you working on?'
            : 'No sessions match your filters.'}
        </p>
      ) : (
        <>
          <div className="mt-4">
            {groups.map((g) => (
              <SessionDayGroup key={g.dateKey} group={g} timezone={timezone} />
            ))}
          </div>
          <div className="mt-6 border-t pt-3 font-mono text-sm text-muted-foreground tabular-nums">
            Total: {formatDuration(totalSeconds)} · {sessions.length}{' '}
            {sessions.length === 1 ? 'session' : 'sessions'}
          </div>
        </>
      )}
    </div>
  );
}
