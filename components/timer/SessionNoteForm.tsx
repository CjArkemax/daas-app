'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { updateSessionNote } from '@/actions/sessions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type SessionNoteFormProps = {
  clientSessionId: string;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? 'Saving…' : 'Save'}
    </Button>
  );
}

export function SessionNoteForm({ clientSessionId }: SessionNoteFormProps) {
  const [state, formAction] = useActionState(updateSessionNote, null);
  const [showForm, setShowForm] = useState(false);
  const [noteAdded, setNoteAdded] = useState(false);

  useEffect(() => {
    if (state?.success) {
      setNoteAdded(true);
      setShowForm(false);
    }
  }, [state?.success]);

  if (noteAdded) {
    return <p className="text-xs text-muted-foreground">Note added</p>;
  }

  if (!showForm) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setShowForm(true)}
      >
        Add Note
      </Button>
    );
  }

  return (
    <form action={formAction} className="w-full max-w-sm space-y-2">
      <input type="hidden" name="clientSessionId" value={clientSessionId} />
      <Textarea
        name="note"
        maxLength={500}
        placeholder="What did you work on?"
      />
      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowForm(false)}
        >
          Cancel
        </Button>
        <SubmitButton />
      </div>
    </form>
  );
}
