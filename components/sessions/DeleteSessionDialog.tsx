'use client';

import { useEffect, useState, useTransition } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { deleteSession } from '@/actions/sessions';
import { formatDuration } from '@/lib/timer/format';

type DeleteSessionDialogProps = {
  session: {
    id: string;
    actualSeconds: number | null;
    taskTitle: string;
    projectName: string;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeleteSessionDialog({
  session,
  open,
  onOpenChange,
}: DeleteSessionDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this session?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-mono">
              {formatDuration(session.actualSeconds ?? 0)}
            </span>{' '}
            · {session.taskTitle} · {session.projectName}
            <br />
            This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const r = await deleteSession({ sessionId: session.id });
                if (!r.success) {
                  setError(r.error);
                } else {
                  onOpenChange(false);
                }
              });
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
