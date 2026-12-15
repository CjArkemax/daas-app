"use client"

import { updateTask } from "@/actions/tasks"
import { useActionState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Button } from "../ui/button"
import { useFormStatus } from "react-dom"

type EditTaskDialogProps = {
  task: { id: string; title: string; description: string | null }
  open: boolean
  onOpenChange: (open: boolean) => void
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? "Saving..." : "Save"}
    </Button>
  )
}

function EditTaskForm({
  task,
  onSuccess,
}: {
  task: { id: string; title: string; description: string | null }
  onSuccess: () => void
}) {
  const [state, formAction] = useActionState(updateTask, null)
  useEffect(() => {
    if (state?.success) onSuccess()
  }, [state?.success, onSuccess])

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="taskId" value={task.id} />
      <Input name="title" maxLength={120} defaultValue={task.title} required />
      <Textarea name="description" defaultValue={task.description ?? ""} />
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onSuccess}>Cancel</Button>
        <SubmitButton />
      </DialogFooter>
    </form>
  )
}

export function EditTaskDialog({ task, open, onOpenChange }: EditTaskDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
          <DialogDescription>Update the task title or description.</DialogDescription>
        </DialogHeader>
        <EditTaskForm task={task} onSuccess={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}