import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { taskSteps } from "@/db/schema";
import type { Step } from "@/actions/steps";

export async function listStepsForTask(  userId: string,  taskId: string): Promise<Step[]> {
  const rows = await db
    .select({
      id: taskSteps.id,
      taskId: taskSteps.taskId,
      userId: taskSteps.userId,
      title: taskSteps.title,
      position: taskSteps.position,
      completedAt: taskSteps.completedAt,
      createdAt: taskSteps.createdAt,
      updatedAt: taskSteps.updatedAt,
    })
    .from(taskSteps)
    .where(and(eq(taskSteps.taskId, taskId), eq(taskSteps.userId, userId)))
    .orderBy(asc(taskSteps.position), asc(taskSteps.createdAt));

  return rows.map((row) => ({
    ...row,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}
