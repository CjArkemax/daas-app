import {z} from "zod";


export const createStepSchema = z.object({
    taskId: z.uuid(),
    title: z.string().trim().min(1).max(200)
})

export type CreateStepInput = z.infer<typeof createStepSchema>


export const toggleStepSchema = z.object({
    stepId: z.uuid()
})

export type ToggleStepInput = z.infer<typeof toggleStepSchema>


export const reorderStepsSchema = z.object({
    taskId: z.uuid(),
    orderedStepIds: z.array(z.uuid()).min(1).max(200)
})
export type ReorderStepsInput = z.infer<typeof reorderStepsSchema>


export const deleteStepSchema = z.object({
    stepId: z.uuid()
})

export type DeleteStepInput = z.infer<typeof deleteStepSchema>
