import {z} from "zod";


export const createProjectSchema = z.object({
    name: z.string().trim().min(1).max(60),
})
export type CreateProjectInput = z.infer<typeof createProjectSchema>


export const updateProjectSchema = z.object({
    name: z.string().trim().min(1).max(60),
    description: z.string().trim().max(500).optional(),
    projectId: z.uuid(),
})
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>


export const archiveProjectSchema = z.object({
    projectId: z.uuid(),
})
export type ArchiveProjectInput = z.infer<typeof archiveProjectSchema>


export const deleteProjectSchema = z.object({
    projectId: z.uuid(),
})
export type DeleteProjectInput = z.infer<typeof deleteProjectSchema>


export const permanentlyDeleteProjectSchema = z.object({
    projectId: z.uuid(),
})
export type PermanentlyDeleteProjectInput = z.infer<typeof permanentlyDeleteProjectSchema>

