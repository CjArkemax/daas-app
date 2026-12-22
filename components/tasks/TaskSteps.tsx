"use client";

import { useEffect, useState, useTransition } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  createStep,
  deleteStep,
  reorderSteps,
  toggleStep,
} from "@/actions/steps";
import { completeTask } from "@/actions/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepItem } from "./StepItem";
import { Step } from "@/lib/types/steps";

interface TaskStepsProps {
  task: {
    id: string;
    title: string;
    projectId: string;
    status: "pending" | "completed" | "archived";
  };
  steps: Step[];
}

export function TaskSteps({ task, steps }: TaskStepsProps) {
  const [localSteps, setLocalSteps] = useState<Step[]>(steps);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setLocalSteps(steps);
  }, [steps]);

  const allDone =
    localSteps.length > 0 &&
    localSteps.every((s) => s.completedAt !== null) &&
    task.status === "pending";

  const showSuggestion = allDone && !dismissed;

  useEffect(() => {
    if (!allDone) {
      setDismissed(false);
    }
  }, [allDone]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleToggle(stepId: string) {
    const snapshot = localSteps;
    const nowIso = new Date().toISOString();

    setError(null);
    setLocalSteps((prev) =>
      prev.map((s) =>
        s.id === stepId
          ? { ...s, completedAt: s.completedAt === null ? nowIso : null }
          : s
      )
    );

    startTransition(async () => {
      const res = await toggleStep({ stepId });
      if (!res.success) {
        setLocalSteps(snapshot);
        setError(res.error);
      }
    });
  }

  function handleDelete(stepId: string) {
    const snapshot = localSteps;

    setError(null);
    setLocalSteps((prev) => prev.filter((s) => s.id !== stepId));

    startTransition(async () => {
      const res = await deleteStep({ stepId });
      if (!res.success) {
        setLocalSteps(snapshot);
        setError(res.error);
      }
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = localSteps.findIndex((s) => s.id === active.id);
    const newIndex = localSteps.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const snapshot = localSteps;
    const reordered = arrayMove(localSteps, oldIndex, newIndex);

    setError(null);
    setLocalSteps(reordered);

    startTransition(async () => {
      const res = await reorderSteps({
        taskId: task.id,
        orderedStepIds: reordered.map((s) => s.id),
      });
      if (!res.success) {
        setLocalSteps(snapshot);
        setError(res.error);
      }
    });
  }

  function handleAddStep(title: string) {
    const trimmed = title.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const res = await createStep({ taskId: task.id, title: trimmed });
      if (res.success) {
        setLocalSteps((prev) => [...prev, res.step]);
        setNewTitle("");
        setShowAddForm(false);
        setError(null);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="space-y-3">
      {localSteps.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={localSteps.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-2">
              {localSteps.map((step) => (
                <StepItem
                  key={step.id}
                  step={step}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {showSuggestion && (
        <div className="flex items-center justify-between gap-2 rounded border p-3">
          <span>All steps done.</span>
          <div className="flex gap-2">
            <form action={completeTask}>
              <input type="hidden" name="taskId" value={task.id} />
              <Button type="submit">Mark task complete?</Button>
            </form>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDismissed(true)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {!showAddForm ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowAddForm(true)}
        >
          Add step
        </Button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddStep(newTitle);
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New step title"
            disabled={isPending}
          />
          <Button type="submit" disabled={isPending}>
            Add
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => {
              setShowAddForm(false);
              setNewTitle("");
            }}
          >
            Cancel
          </Button>
        </form>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
