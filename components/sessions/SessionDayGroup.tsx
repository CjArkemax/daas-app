import type { DayGroup } from '@/lib/analytics/sessions';
import { SessionRow } from './SessionRow';

type SessionDayGroupProps = {
  group: DayGroup;
  timezone: string;
};

export function SessionDayGroup({ group, timezone }: SessionDayGroupProps) {
  return (
    <div>
      <h3 className="mt-4 mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {group.label}
      </h3>
      <ul className="divide-y divide-border">
        {group.sessions.map((s) => (
          <SessionRow key={s.id} session={s} timezone={timezone} />
        ))}
      </ul>
    </div>
  );
}
