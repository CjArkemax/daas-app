"use client";

import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X } from "lucide-react";
import type { Step } from "@/actions/steps";

interface StepItemProps {
  step: Step;
  onToggle: (stepId: string) => void;
  onDelete: (stepId: string) => void;
}

export function StepItem({ step, onToggle, onDelete }: StepItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const [showDelete, setShowDelete] = useState(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCompleted = step.completedAt !== null;

  function clearHoverTimer() {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }

  function handleMouseEnter() {
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(() => {
      setShowDelete(true);
    }, 200);
  }

  function handleMouseLeave() {
    clearHoverTimer();
    setShowDelete(false);
  }

  useEffect(() => {
    return () => clearHoverTimer();
  }, []);

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      {...attributes}
      {...listeners}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="flex cursor-grab items-center gap-2 rounded active:cursor-grabbing"
    >
      {/* <span className="text-muted-foreground">
        <GripVertical className="h-4 w-4" />
      </span> */}

      <input
        type="checkbox"
        checked={isCompleted}
        onChange={() => onToggle(step.id)}
        onPointerDown={(e) => e.stopPropagation()}
      />

      <span
        className={
          isCompleted ? "line-through text-muted-foreground" : undefined
        }
      >
        {step.title}
      </span>

      {showDelete && (
        <button
          type="button"
          aria-label="Delete step"
          onClick={() => onDelete(step.id)}
          onPointerDown={(e) => e.stopPropagation()}
          className="ml-auto text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}
