import { db } from "@/db";
import { focusSessions, projects, tasks } from "@/db/schema";
import { TZDate } from "@date-fns/tz";
import { addDays, format, parse, startOfDay } from "date-fns";
import { and, asc, eq, gte, lt } from "drizzle-orm";


export type SessionWithMeta = {
  id: string;
  startedAt: Date;
  endedAt: Date;
  actualSeconds: number | null;
  note: string | null;
  taskId: string;
  projectId: string;
  taskTitle: string;
  projectName: string;
};

export type DayGroup = {
  dateKey: string;                  // 'yyyy-MM-dd' in user tz — React key
  label: string;                    // 'Today' | 'Yesterday' | 'Monday, September 7, 2026'
  sessions: SessionWithMeta[];
};

export async function listSessionsFiltered(
  userId: string,
  bounds: { start: Date; end: Date },
  filters?: { projectId?: string; taskId?: string }
): Promise<SessionWithMeta[]>{
      const conds = [
        eq(focusSessions.userId, userId),
        eq(focusSessions.sessionType, 'focus'),
        eq(focusSessions.status, 'completed'),
        gte(focusSessions.startedAt, bounds.start),
        lt(focusSessions.startedAt, bounds.end),
    ];
    if(filters?.projectId){conds.push(eq(focusSessions.projectId, filters.projectId))}
    if(filters?.taskId){conds.push(eq(focusSessions.taskId, filters.taskId))}
        return db
        .select({
            id:focusSessions.id,
            startedAt: focusSessions.startedAt,
            endedAt:focusSessions.endedAt,
            actualSeconds:focusSessions.actualSeconds,
            note:focusSessions.note,
            taskId:focusSessions.taskId,
            projectId:focusSessions.projectId,
            taskTitle: tasks.title,
            projectName:projects.name,
        })
        .from(focusSessions)
        .innerJoin(tasks, eq(focusSessions.taskId, tasks.id))
        .innerJoin(projects, eq(focusSessions.projectId, projects.id))
        .where(and(
            ...conds
        ))
        .orderBy(asc(focusSessions.startedAt))
}

export function groupSessionsByDay(
  sessions: SessionWithMeta[],
  timezone: string
): DayGroup[] {
  const tzNow = new TZDate(Date.now(), timezone);
  const todayKey = format(tzNow, 'yyyy-MM-dd');
  const yesterdayKey = format(addDays(startOfDay(tzNow), -1), 'yyyy-MM-dd');

  const groups = new Map<string, SessionWithMeta[]>();

  // 1. Group sessions into buckets by their user-tz date key
  for (const s of sessions) {
    const key = format(new TZDate(new Date(s.startedAt), timezone), 'yyyy-MM-dd'); // key = 2026-12-29 
    const existing = groups.get(key) ?? [];
    existing.push(s);
    groups.set(key, existing);
  }

  // 2. Sort the date keys newest-first (DESC)
  const sortedKeys = Array.from(groups.keys()).sort((a, b) => // Array.from(groups.keys())= ['2026-12-28', '2026-12-29'] -> ['2026-12-29', '2026-12-28' ]
    b.localeCompare(a)
  );
// new daykey is first now 

  // 3. Build the final DayGroup[] array with labels + sorted sessions
  return sortedKeys.map((dateKey) => {
    const daySessions = groups.get(dateKey) ?? [];

    // Sort a copy oldest-first (ASC) so we don't mutate input
    const sortedSessions = [...daySessions].sort(
      (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
    );

    let label: string;
    if (dateKey === todayKey) {
      label = 'Today';
    } else if (dateKey === yesterdayKey) {
      label = 'Yesterday';
    } else {
      const parsed = parse(dateKey, 'yyyy-MM-dd', tzNow);
      label = format(parsed, 'EEEE, MMMM d, yyyy'); //'Thursday, December 24, 2026'
    }
        return {
      dateKey,
      label,
      sessions: sortedSessions,
    };
  });
}
// [
//   { dateKey: '2026-12-29', label: 'Today',     sessions: [s3, s2] }, // 9 AM, then 11 AM
//   { dateKey: '2026-12-28', label: 'Yesterday', sessions: [s1]     }, // 11:55 PM IST
// ]


export function getTotalSeconds(sessions: SessionWithMeta[]): number {
  return sessions.reduce((sum, s) => sum + (s.actualSeconds ?? 0), 0);
}
