"use server";

import { db } from "@/db";
import { focusSessions, projects, tasks } from "@/db/schema";
import { requireUser } from "@/lib/auth/requireUser";
import { archiveProjectSchema, createProjectSchema, deleteProjectSchema, permanentlyDeleteProjectSchema, updateProjectSchema } from "@/lib/validation/projects";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

type ActionState = {
    success: boolean;
    error: string | null;
};

export async function createProject(_prevState:unknown , formData: FormData):Promise<ActionState>{
    
    const user = await requireUser() // getting the user from client cookie
    
    const raw ={ // getting name from the form submitted by user
        name: formData.get("name")
    }
    const parsed = createProjectSchema.safeParse(raw)// validating userr's form input via Zod

    if(!parsed.success){ // parsed.success has two state true or false if true parsed.success unlocks and parsed.error is not reachable viceversa
        return {success:false,error: parsed.error.issues[0].message}
    }
    await db.insert(projects).values({
        userId:user.id,
        name: parsed.data.name,
    });

    revalidatePath('/projects');

    return{
        success:true,
        error:null
    }
    
}

// Update project func

export async function updateProject(_prevState:unknown , formData: FormData):Promise<ActionState>{
    const user = await requireUser()

    const rawDescription = formData.get("description");
    const raw = {
        projectId: formData.get("projectId"),
        name: formData.get("name"),
        description: rawDescription === "" || rawDescription === null ? undefined : rawDescription,
    };


    const parsed = updateProjectSchema.safeParse(raw)

    if(!parsed.success) {
        return {success:false,error: parsed.error.issues[0].message}
    }

    const project = await db.update(projects)
    .set({
        name: parsed.data.name,
        description: parsed.data.description ?? null
    })
    .where(and(
        eq(projects.id, parsed.data.projectId),
        eq(projects.userId, user.id)
    ))
    .returning({id: projects.id})

    if(!project[0]){
        return {success:false,error:"Project not found"}
    }
    revalidatePath('/projects');
    revalidatePath(`/projects/${parsed.data.projectId}`);

    return{
        success:true,
        error:null
    }
}

// Archive project func

export async function archiveProject({projectId}:{projectId:string}):Promise<ActionState>{
    const user = await requireUser()

    const parsed = archiveProjectSchema.safeParse({projectId})

    if(!parsed.success) {
        return {success:false,error: parsed.error.issues[0].message}
    }

    const project = await db.update(projects)
    .set({
        status: 'archived'
    })
    .where(and(
        eq(projects.id, parsed.data.projectId),
        eq(projects.userId, user.id)
    ))
    .returning({id: projects.id})

    if(!project[0]){
        return {success:false,error:"Project not found"}
    }
    revalidatePath('/projects');
    revalidatePath(`/projects/${parsed.data.projectId}`);

    return{
        success:true,
        error:null
    }   
}

// Delete project func

export async function deleteProject({projectId}:{projectId:string}):Promise<{ outcome: 'deleted' | 'archived' } | { error: string }>{
    const user = await requireUser()

    const parsed = deleteProjectSchema.safeParse({projectId})

    if(!parsed.success) {
        return {error: parsed.error.issues[0].message ?? "Invalid project ID"}
    }

    const [{value: taskCount}] = await db.select({value: count()})
    .from(tasks)
    .where(and(
        eq(tasks.projectId, parsed.data.projectId),
        eq(tasks.userId, user.id)
    ))

    const [{value: sessionCount}] = await db.select({value: count()})
    .from(focusSessions)
    .where(and(
        eq(focusSessions.projectId, parsed.data.projectId),
        eq(focusSessions.userId, user.id)
    ))

    const hasNoChildren = taskCount === 0 && sessionCount === 0;

    if(hasNoChildren){
        const deletedProject = await db.delete(projects)
        .where(and(
            eq(projects.id, parsed.data.projectId),
            eq(projects.userId, user.id)
        ))
        .returning({id: projects.id})

        if(deletedProject.length === 0){
            return {error:"Project not found"}
        }
    }else{
       const archivedProject = await db.update(projects)
        .set({
            status: 'archived'
        })
        .where(and(
            eq(projects.id, parsed.data.projectId),
            eq(projects.userId, user.id)
        ))
        .returning({id: projects.id})

        if(archivedProject.length === 0){
            return {error:"Project not found"}
        }
    }
    revalidatePath('/projects');
    revalidatePath(`/projects/${parsed.data.projectId}`);

    return{
        outcome: hasNoChildren ? 'deleted' : 'archived'
    }
}    


// Permanently delete project func

export async function permanentlyDeleteProject({projectId}:{projectId:string}):Promise<ActionState>{
    const user = await requireUser()

    const parsed = permanentlyDeleteProjectSchema.safeParse({projectId})

    if(!parsed.success) {
        return {success:false,error: parsed.error.issues[0].message}
    }

     try{ 
        await db.transaction(async (tx)=>{
            await tx.delete(focusSessions)
            .where(and(
                eq(focusSessions.projectId, parsed.data.projectId),
                eq(focusSessions.userId, user.id)
            ));

            await tx.delete(tasks)
            .where(and(
                eq(tasks.projectId, parsed.data.projectId),
                eq(tasks.userId, user.id)   
            ));

            const permanentlyDeletedProject = await tx.delete(projects)
            .where(and(
                eq(projects.id, parsed.data.projectId),
                eq(projects.userId, user.id)
            ))
            .returning({id: projects.id})
            
            if(permanentlyDeletedProject.length === 0){
                throw new Error ("PROJECT_NOT_FOUND")
            }
        });
    }catch(err){
        if(err instanceof Error && err.message === "PROJECT_NOT_FOUND"){
            return {success:false,error:"Project not found"}
        }
        throw err
    }
    
    revalidatePath('/projects');
    revalidatePath(`/projects/${parsed.data.projectId}`);
    
    return{
        success:true,
        error:null
    }
}

