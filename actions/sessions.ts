"use server"
import { db } from "@/db";
import { focusSessions, tasks } from "@/db/schema";
import { requireUser } from "@/lib/auth/requireUser";
import { deleteSessionSchema, type SaveFocusSessionInput, saveFocusSessionSchema, updateSessionNoteSchema } from "@/lib/validation/sessions";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

type ActionState = {
  success: boolean;
  error: string | null;
};

export async function saveFocusSession(input: SaveFocusSessionInput): Promise<{ success: true; id: string } | { success: false; error: string }> {
  const user = await requireUser();
  
  const parsed = saveFocusSessionSchema.safeParse(input);

  if(!parsed.success){
    return{success:false, error:parsed.error.issues[0].message}
  }

  const[task] = await db
  .select({id: tasks.id, projectId:tasks.projectId})
  .from(tasks)
  .where(and(
    eq(tasks.id, parsed.data.taskId),
    eq(tasks.userId, user.id)
  ))
    .limit(1);

    if(!task){
        return {success: false, error: 'Task not found'}
    }
    if(task.projectId !== parsed.data.projectId){
        return {success: false, error: 'Project mismatch'}
    }

    const [inserted] = await db
    .insert(focusSessions)
    .values({
      ...parsed.data,
      userId: user.id,
      startedAt: new Date(parsed.data.startedAt),
      endedAt: new Date(parsed.data.endedAt),
      note: parsed.data.note ?? null,
    })
    .onConflictDoNothing({ target: focusSessions.clientSessionId })
    .returning({ id: focusSessions.id });

    revalidatePath('/dashboard');
    
    if (!inserted) {
    const [existing] = await db
    .select({ id: focusSessions.id })
    .from(focusSessions)
    .where(eq(focusSessions.clientSessionId, parsed.data.clientSessionId))
    .limit(1);

        if (!existing) {
        return { success: false, error: "Conflict resolution failed" };
    }
    return { success: true, id: existing.id };
   }
    return { success: true, id: inserted.id };
}




export async function updateSessionNote( _prevState: unknown, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  
  const rawClientSessionId = formData.get('clientSessionId');
  const rawNote = formData.get('note');
  
  const clientSessionId = typeof rawClientSessionId === 'string' ? rawClientSessionId : '';
  const note =
  typeof rawNote === 'string' ? (rawNote === '' ? undefined : rawNote) : undefined;
  
  const parsed = updateSessionNoteSchema.safeParse({
    clientSessionId,
    note,
  });
  
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid note input',
    };
  }
  try {
    
    const updated = await db
    .update(focusSessions)
    .set({
      note: parsed.data.note?.trim() || null,
    })
    .where(
      and(
        eq(focusSessions.clientSessionId, parsed.data.clientSessionId),
        eq(focusSessions.userId, user.id)
      )
    )
    .returning({ id: focusSessions.id });
    
    if (updated.length === 0) {
      return {
        success: false,
        error: 'Session not found',
      };
    }
    
    revalidatePath('/dashboard');
    return {
      success: true,
      error: null,
    };
  } catch {
    return {
      success: false,
      error: 'Failed to update session note',
    };
  }
}

export async function deleteSession({sessionId}:{sessionId: string}):Promise<{ success:true } | {success: false ; error:string}> {
  const user = await requireUser();
  
  const parsed = deleteSessionSchema.safeParse({sessionId});
  
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid session ID',
    };
  } try{
      const [deleted] = await db
      .delete(focusSessions)
      .where(
        and(
          eq(focusSessions.id, parsed.data?.sessionId),
          eq(focusSessions.userId, user.id)
        )
      )
      .returning({ projectId: focusSessions.projectId });
      
      if(!deleted){
        return{
          success: false,
          error: 'session not found'
        }
      }
      revalidatePath('/sessions');
      revalidatePath('/dashboard');
      revalidatePath(`/projects/${deleted.projectId}`);
      
      return {
        success: true,
      };
    }catch(err){
      console.error('deleteSession failed:', err);
      return { success: false, error: 'Failed to delete session' };
    }
}