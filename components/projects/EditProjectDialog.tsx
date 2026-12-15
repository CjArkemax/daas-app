"use client"

import { updateProject } from "@/actions/projects"
import { useActionState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { useFormStatus } from "react-dom"
import { Button } from "../ui/button"

type EditProjectDialogProps = {
  project: { id: string; name: string; description: string | null }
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

function EditProjectForm({
  project,
  onSuccess,
}: {
  project: { id: string; name: string; description: string | null }
  onSuccess: () => void
}) {
  const [state, formAction] = useActionState(updateProject, null)
  useEffect(() => {
    if (state?.success) onSuccess()
  }, [state?.success, onSuccess])

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="projectId" value={project.id} />
      <Input name="name" maxLength={60} defaultValue={project.name} required />
      <Textarea name="description" defaultValue={project.description ?? ""} />
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onSuccess}>Cancel</Button>
        <SubmitButton />
      </DialogFooter>
    </form>
  )
}

export function EditProjectDialog({ project, open, onOpenChange }: EditProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>Update the project name or description.</DialogDescription>
        </DialogHeader>
        <EditProjectForm project={project} onSuccess={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}