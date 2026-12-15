"use client"

import { useState, useTransition } from "react";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import {  MoreVertical } from "lucide-react";
import { archiveTask } from "@/actions/tasks";
import { DeleteTaskDialog } from "./DeleteTaskDialog";
import { EditTaskDialog } from "./EditTaskDialog";

type TaskActionsProps = {
    task: { id: string; title: string; description: string | null }
    impact: { sessionCount: number; totalSeconds: number }
}

export function TaskActions ({ task, impact }:TaskActionsProps){
    const [editOpen, setEditOpen] = useState(false); 
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    return(
        <>
            <div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Task actions">
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setError(null);
                setEditOpen(true);
              }}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={isPending}
              onSelect={(e) => {
                e.preventDefault();
                setError(null);
                startTransition(async () => {
                  const r = await archiveTask({ taskId: task.id });
                  if (!r.success) {
                    setError(r.error);
                  }
                });
              }}
            >
              Archive
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onSelect={(e) => {
                e.preventDefault();
                setError(null);
                setDeleteOpen(true);
              }}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <EditTaskDialog
        task={task}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <DeleteTaskDialog
        task={task}
        impact={impact}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
        </>
    )
}
