import {z} from "zod";

export const createTaskSchema = z.object({
    projectId: z.uuid(),
    title: z.string().trim().min(1).max(120),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>

export const completeTaskSchema = z.object({
    taskId: z.uuid(),
})
export type CompleteTaskInput = z.infer<typeof completeTaskSchema>


export const updateTaskSchema = z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    taskId: z.uuid(),
    
})
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>  


export const archiveTaskSchema = z.object({
    taskId: z.uuid(),
})
export type ArchiveTaskInput = z.infer<typeof archiveTaskSchema>  


export const deleteTaskSchema = z.object({
    taskId: z.uuid(),
})
export type DeleteTaskInput = z.infer<typeof deleteTaskSchema>  


export const permanentlyDeleteTaskSchema = z.object({
    taskId: z.uuid(),
})
export type PermanentlyDeleteTaskInput = z.infer<typeof permanentlyDeleteTaskSchema>  

