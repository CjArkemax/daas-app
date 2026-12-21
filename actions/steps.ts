"use server"

import { db } from "@/db";
import { tasks, taskSteps } from "@/db/schema";
import { requireUser } from "@/lib/auth/requireUser";
import { createStepSchema, deleteStepSchema, reorderStepsSchema, toggleStepSchema } from "@/lib/validation/steps";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";




export type Step = {
  id: string;
  taskId: string;
  userId: string;
  title: string;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};



//Create Task func
export async function createStep({
  taskId,
  title,
}: {
  taskId: string;
  title: string;
}): Promise<{ success: true; step: Step }|{ success: false, error: string; }>{
    const user = await requireUser()
    
    const parsed = createStepSchema.safeParse({ taskId, title })

    if(!parsed.success){
        return{success:false,error:parsed.error.issues[0].message}
    }

  try{
        const [task] = await db.select({id:tasks.id, projectId:tasks.projectId})
        .from(tasks)
        .where(and(
            eq(tasks.id, parsed.data.taskId),
            eq(tasks.userId, user.id)
        ))
        .limit(1);
        
        if(!task){
            return{success:false, error: 'task not found'}
        }

        const [posRow] = await db
            .select({
                next: sql<number>`COALESCE(MAX(${taskSteps.position}), 0) + 1`.mapWith(Number),
            })
            .from(taskSteps)
            .where(eq(taskSteps.taskId, parsed.data.taskId));

        const position = posRow?.next ?? 1;

        const [created] = await db
            .insert(taskSteps)
            .values({
            taskId: parsed.data.taskId,
            userId: user.id,
            title: parsed.data.title,
            position,
            })
            .returning();

        revalidatePath(`/projects/${task.projectId}`);

    return {
        success: true,
        step: {
            id: created.id,
            taskId: created.taskId,
            userId: created.userId,
            title: created.title,
            position: created.position,
            completedAt: created.completedAt
                ? created.completedAt.toISOString()
                : null,
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
        },
    };

  }catch(err){
    console.error("createStep failed:", err)
    return { success: false, error: "Failed to create step" }
  }
}


// toggle steps func

export async function toggleStep({stepId,}: {stepId: string;}): Promise<{ success: true; completedAt: string | null } | { success: false; error: string }> {
  const user = await requireUser();

  const parsed = toggleStepSchema.safeParse({ stepId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid step ID",
    };
  }

  try {
    const [updatedStep] = await db
      .update(taskSteps)
      .set({
        completedAt: sql<Date | null>`CASE WHEN ${taskSteps.completedAt} IS NULL THEN now() ELSE NULL END`,
      })
      .where(
        and(
          eq(taskSteps.id, parsed.data.stepId),
          eq(taskSteps.userId, user.id)
        )
      )
      .returning({
        id: taskSteps.id,
        taskId: taskSteps.taskId,
        completedAt: taskSteps.completedAt,
      });

    if (!updatedStep) {
      return { success: false, error: "Step not found" };
    }

    const [projectRow] = await db
      .select({ projectId: tasks.projectId })
      .from(tasks)
      .where(
        and(
          eq(tasks.id, updatedStep.taskId),
          eq(tasks.userId, user.id)
        )
      );

    if (!projectRow) {
      return { success: false, error: "Project not found" };
    }

    revalidatePath(`/projects/${projectRow.projectId}`);

    return {
      success: true,
      completedAt: updatedStep.completedAt
        ? updatedStep.completedAt.toISOString()
        : null,
    };
  } catch {
    return { success: false, error: "Failed to toggle step" };
  }
}


//Re-order func 

export async function reorderSteps({  taskId,orderedStepIds,}: { taskId: string;  orderedStepIds: string[];}): Promise<{ success: true } | { success: false; error: string }> {
  const user = await requireUser();

  const parsed = reorderStepsSchema.safeParse({ taskId, orderedStepIds });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reorder payload",
    };
  }

  try {
    const [taskRow] = await db
      .select({ projectId: tasks.projectId })
      .from(tasks)
      .where(and(eq(tasks.id, parsed.data.taskId), eq(tasks.userId, user.id)));

    if (!taskRow) {
      return { success: false, error: "Task not found" };
    }

    const currentRows = await db
      .select({ id: taskSteps.id })
      .from(taskSteps)
      .where(
        and(
          eq(taskSteps.taskId, parsed.data.taskId),
          eq(taskSteps.userId, user.id)
        )
      );
    //Tampering check 
    const currentSorted = currentRows
      .map((row) => row.id)
      .sort()
      .join(",");
    const incomingSorted = [...parsed.data.orderedStepIds].sort().join(",");

    if (currentSorted !== incomingSorted) {
      return { success: false, error: "Step set mismatch" };
    }

    await db.transaction(async (tx) => {
      for (let i = 0; i < parsed.data.orderedStepIds.length; i++) {
        const stepId = parsed.data.orderedStepIds[i];
        await tx
          .update(taskSteps)
          .set({ position: i })
          .where(
            and(
              eq(taskSteps.id, stepId),
              eq(taskSteps.taskId, parsed.data.taskId),
              eq(taskSteps.userId, user.id)
            )
          );
      }
    });

    revalidatePath(`/projects/${taskRow.projectId}`);

    return { success: true };
  } catch (err) {
    console.error("reorderSteps failed:", err);
    return { success: false, error: "Failed to reorder steps" };
  }
}

// delete steps funcc

export async function deleteStep({ stepId,}: { stepId: string }): Promise<{ success: true } | { success: false; error: string }> {
  const user = await requireUser();

  const parsed = deleteStepSchema.safeParse({ stepId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid step ID",
    };
  }

  try {
    const [deletedStep] = await db
      .delete(taskSteps)
      .where(
        and(
          eq(taskSteps.id, parsed.data.stepId),
          eq(taskSteps.userId, user.id)
        )
      )
      .returning({ taskId: taskSteps.taskId });

    if (!deletedStep) {
      return { success: false, error: "Step not found" };
    }

    const [projectRow] = await db
      .select({ projectId: tasks.projectId })
      .from(tasks)
      .where(
        and(
          eq(tasks.id, deletedStep.taskId),
          eq(tasks.userId, user.id)
        )
      );

    if (!projectRow) {
      return { success: false, error: "Project not found" };
    }

    revalidatePath(`/projects/${projectRow.projectId}`);

    return { success: true };
  } catch (err) {
    console.error("deleteStep failed:", err);
    return { success: false, error: "Failed to delete step" };
  }
}
