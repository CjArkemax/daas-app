"use server";

import { db } from "@/db";
import { focusSessions, projects, tasks } from "@/db/schema";
import { requireUser } from "@/lib/auth/requireUser";
import { archiveTaskSchema, completeTaskSchema, createTaskSchema, deleteTaskSchema, permanentlyDeleteTaskSchema, updateTaskSchema } from "@/lib/validation/tasks";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";


type ActionState = {
    success: boolean;
    error: string | null;
};

// Create Task func
export async function createTask(_prevState:unknown ,formData:FormData):Promise<ActionState>{
    const user = await requireUser()
    const raw ={
        projectId:formData.get('projectId'),
        title: formData.get('title')
    }
    const parsed = createTaskSchema.safeParse(raw)

    if(!parsed.success){
        return{success:false,error:parsed.error.issues[0].message}
    }
    //ownership check: if the task inserting in the same project belongs to the same user
    //used only project id for less latency
    const [project] = await db.select({ id: projects.id })
        .from(projects)
        .where(and(
            eq(projects.userId, user.id),
            eq(projects.id, parsed.data.projectId),
        )).limit(1);

        if(!project){
            return{success:false, error: 'project not found'}
        }

    //insert (project id ,user id, title) in  tasks table
   await db.insert(tasks)
    .values({
        projectId: parsed.data.projectId,
        userId: user.id,
        title: parsed.data.title,
    })

    //
    revalidatePath(`/projects/${parsed.data.projectId}`)

    return{success:true, error:null}
}



// Complete Task func
export async function completeTask(formData: FormData): Promise<void> {
  const user = await requireUser();

  const raw = { 
    taskId: formData.get('taskId')
 };
  const parsed = completeTaskSchema.safeParse(raw);
  if (!parsed.success) return;

  const [completedTask] = await db
    .update(tasks)
    .set({
      status: 'completed',
      completedAt: new Date(),
    })
    .where(and(
      eq(tasks.id, parsed.data.taskId),
      eq(tasks.userId, user.id),
    ))
    .returning({
      id: tasks.id,
      projectId: tasks.projectId,
    });

  if (!completedTask) return;

  revalidatePath(`/projects/${completedTask.projectId}`);
}


// Update Task func
export async function updateTask(_prevState:unknown ,formData:FormData):Promise<ActionState>{
  const user = await requireUser()

  const rawDescription = formData.get("description");
  const raw = {
    taskId: formData.get('taskId'),
    title: formData.get('title'),
    description: rawDescription === "" || rawDescription === null ? undefined : rawDescription
  }
  const parsed = updateTaskSchema.safeParse(raw)

  if(!parsed.success){
    return{success: false , error: parsed.error.issues[0].message}
  }

  const [updatedTask] = await db.update(tasks)
    .set({
      title: parsed.data.title,
      description: parsed.data.description ?? null
    })
    .where(and(
      eq(tasks.id , parsed.data.taskId),
      eq(tasks.userId, user.id)
    ))
    .returning({
      id: tasks.id,
      projectId: tasks.projectId
    });

    if(!updatedTask){
      return {success: false , error: "Task Not Found"}
    }

    revalidatePath(`/projects/${updatedTask.projectId}`)

    return{
      success: true,
      error: null
    }
}


// Archive Task func
export async function archiveTask({taskId}:{taskId:string}):Promise<ActionState> {
  const user = await requireUser()

  const parsed = archiveTaskSchema.safeParse({taskId})

  if(!parsed.success){
    return{success:false, error: parsed.error.issues[0].message}
  }

  const [archivedTask] = await db.update(tasks)
    .set({
      status:"archived"
    })
    .where(and(
      eq(tasks.id , parsed.data.taskId),
      eq(tasks.userId, user.id)
    ))
    .returning({
      id: tasks.id,
      projectId: tasks.projectId
    });

    if(!archivedTask){
      return {success: false , error: "Task Not Found"}
    }

    revalidatePath(`/projects/${archivedTask.projectId}`)

    return{
      success: true,
      error: null
    }
}


// Delete Task func

export async function deleteTask({ taskId }:{taskId: string}): Promise<{ outcome: 'deleted' | 'archived' } | { error: string }>{
  const user = await requireUser()

  const parsed = deleteTaskSchema.safeParse({taskId})

  if(!parsed.success){
    return{error: parsed.error.issues[0].message ?? " Invalid task Id"}
  }

  const [{value: sessionCount}] = await db.select({value:count()})
    .from(focusSessions)
    .where(and(
      eq(focusSessions.taskId , parsed.data.taskId),
      eq(focusSessions.userId, user.id)
    ))

    const hasNoSessions = sessionCount === 0
    let projectId: string;

    if(hasNoSessions){
      const deletedTask = await db.delete(tasks)
        .where(and(
          eq(tasks.id , parsed.data.taskId),
          eq(tasks.userId, user.id)
        ))
        .returning({id: tasks.id, projectId: tasks.projectId})

        if(deletedTask.length === 0){
          return{error: "Task Not Found!"}
        }

      projectId= deletedTask[0].projectId;

    }else{
      const archivedTask = await db.update(tasks)
        .set({
          status:"archived"
        })
        .where(and(
          eq(tasks.id , parsed.data.taskId),
          eq(tasks.userId, user.id)
        ))
        .returning({
          id: tasks.id,
          projectId: tasks.projectId
        });

        if(archivedTask.length === 0 ){
          return { error: "Task Not Found"}
        }
        
      projectId = archivedTask[0].projectId
    }

    revalidatePath(`/projects/${projectId}`);

    return{
      outcome: hasNoSessions ? "deleted" : "archived"
    }

}


// permanently deleted func

export async function permanentlyDeleteTask({taskId}:{taskId:string}):Promise<ActionState>{
  const user = await requireUser()

  const parsed = permanentlyDeleteTaskSchema.safeParse({taskId})

  if(!parsed.success){
    return{success: false ,error: parsed.error.issues[0].message ?? " Invalid task Id"}
  }
  let projectId:string = "";
  try{
    await db.transaction(async (tx)=> {
       await tx.delete(focusSessions)
          .where(and(
              eq(focusSessions.taskId, parsed.data.taskId),
              eq(focusSessions.userId, user.id)
          ));

      const permanentlyDeletedTask = await tx.delete(tasks)
          .where(and(
              eq(tasks.id, parsed.data.taskId),
              eq(tasks.userId, user.id)   
          ))
          .returning({id: tasks.id,projectId: tasks.projectId})  

          
          if(permanentlyDeletedTask.length === 0){
            throw new Error ("TASK_NOT_FOUND")
          }
      projectId = permanentlyDeletedTask[0].projectId;
    });
  }catch(err){
    if(err instanceof Error && err.message === "TASK_NOT_FOUND"){
      return {success:false,error:"Task not found"}
    }
      throw err
  }
  revalidatePath(`/projects/${projectId}`)

  return{
    success:true,
    error:null
  }
}
