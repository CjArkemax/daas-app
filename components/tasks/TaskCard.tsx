"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Step } from "@/actions/steps";
import { TaskSteps } from "./TaskSteps";

interface TaskCardProps {
  task: {
    id: string;
    title: string;
    projectId: string;
    status: "pending" | "completed" | "archived";
  };
  steps: Step[];
  children?: React.ReactNode;
}

export function TaskCard({ task, steps, children }: TaskCardProps) {
  const [expanded, setExpanded] = useState(steps.length > 0);

  const completedCount = steps.filter((s) => s.completedAt !== null).length;

  return (
    <div className="border rounded p-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex items-center gap-2"
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          <span
            className={
              task.status === "completed"
                ? "line-through text-muted-foreground"
                : ""
            }
          >
            {task.title}
          </span>
          {!expanded && steps.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {completedCount}/{steps.length}
            </span>
          )}
        </button>
        <div className="flex items-center gap-1">{children}</div>
      </div>
      {expanded && (
        <div className="mt-2 pl-6">
          <TaskSteps task={task} steps={steps} />
        </div>
      )}
    </div>
  );
}

