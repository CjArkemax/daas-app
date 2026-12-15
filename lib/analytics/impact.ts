import { db } from "@/db";
import { focusSessions, tasks } from "@/db/schema";
import { and, count, eq, sum } from "drizzle-orm";

type GetProjectDeletionImpactProps  = {
    taskCount: number;
    sessionCount: number;
    totalSeconds: number
}

type GetTaskDeletionImpactProps = {
    sessionCount: number;
    totalSeconds: number

}

export async function getProjectDeletionImpact(userId: string, projectId: string):Promise<GetProjectDeletionImpactProps>{
    const [{value: taskCount}] = await  db.select({value:count()})
    .from(tasks)
    .where(and(
        eq(tasks.projectId, projectId),
        eq(tasks.userId, userId)
    ))

    const [{ sessionCount, rawTotal }] = await db
    .select({
        sessionCount: count(),
        rawTotal: sum(focusSessions.actualSeconds),
    })
    .from(focusSessions)
    .where(
    and(
      eq(focusSessions.projectId, projectId),
      eq(focusSessions.userId, userId)
    ));

    const totalSeconds = Number(rawTotal ?? 0);
    return {
        taskCount,sessionCount,totalSeconds
    }
    
}
export async function getTaskDeletionImpact(userId: string, taskId: string):Promise<GetTaskDeletionImpactProps>{
    
    const [{ sessionCount, rawTotal }] = await db
    .select({
        sessionCount: count(),
        rawTotal: sum(focusSessions.actualSeconds),
    })
    .from(focusSessions)
    .where(
    and(
      eq(focusSessions.taskId, taskId),
      eq(focusSessions.userId, userId)
    ));

    const totalSeconds = Number(rawTotal ?? 0);
    return {
        sessionCount,totalSeconds
    }
    
}
