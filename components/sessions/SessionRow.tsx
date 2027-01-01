'use client';

import { useState } from 'react';
import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import { Trash2 } from 'lucide-react';
import type { SessionWithMeta } from '@/lib/analytics/sessions';
import { formatDuration } from '@/lib/timer/format';
import { DeleteSessionDialog } from './DeleteSessionDialog';

type SessionRowProps = {
  session: SessionWithMeta;
  timezone: string;
};

function formatLocalClock(date: Date, timezone: string): string {
  return format(new TZDate(new Date(date), timezone), 'h:mm a');
}

export function SessionRow({ session, timezone }: SessionRowProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  const startClock = formatLocalClock(session.startedAt, timezone);
  const endClock = formatLocalClock(session.endedAt, timezone);

  return (
    <li className="py-1.5">
      <div className="flex items-start gap-3 text-sm">
        <span className="font-mono text-muted-foreground tabular-nums whitespace-nowrap">
          {startClock} – {endClock}
        </span>
        <span className="truncate text-muted-foreground">
          <span className="text-foreground">{session.taskTitle}</span> ·{' '}
          {session.projectName}
        </span>
        <span className="ml-auto font-mono tabular-nums whitespace-nowrap">
          {formatDuration(session.actualSeconds ?? 0)}
        </span>
        <button
          type="button"
          aria-label="Delete session"
          onClick={() => setDeleteOpen(true)}
          className="text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {session.note && (
        <p className="mt-0.5 pl-0 text-xs text-muted-foreground">
          {session.note}
        </p>
      )}

      <DeleteSessionDialog
        session={{
          id: session.id,
          actualSeconds: session.actualSeconds,
          taskTitle: session.taskTitle,
          projectName: session.projectName,
        }}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </li>
  );
}
