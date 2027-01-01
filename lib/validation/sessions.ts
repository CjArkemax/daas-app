import {z} from "zod";
import { MAX_SESSION_SECONDS } from "../timer/constants";

export const saveFocusSessionSchema = z.object({
    clientSessionId: z.uuid(),
    projectId: z.uuid(),
    taskId: z.uuid(),
    sessionType: z.enum(['focus','short_break','long_break']).default("focus"),
    status: z.enum(['completed','cancelled']).default("completed"),
    startedAt: z.iso.datetime(),
    endedAt: z.iso.datetime(),
    plannedSeconds: z.int().positive().max(MAX_SESSION_SECONDS),
    note: z.string().trim().max(500).optional()
})

export type SaveFocusSessionInput = z.infer<typeof saveFocusSessionSchema>


export const updateSessionNoteSchema = z.object({
  clientSessionId: z.uuid(),
  note: z.string().trim().max(500).optional(),
})
export type UpdateSessionNoteInput = z.infer<typeof updateSessionNoteSchema>


export const sessionFiltersSchema = z.object({
  range: z.enum(['today','week','month','custom']).catch('today'),
  projectId:z.uuid().optional().catch(undefined),
  taskId: z.uuid().optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
}).transform((data) => {
  if(data.range === 'custom') {
    if(!data.from || !data.to){
      return{
        ...data,
        range: 'today' as const,
        from: undefined,
        to: undefined
      };
    }
    return data;
  }

  return{
    ...data,
    from: undefined,
    to: undefined,
  }
});
export type SessionFiltersInput = z.infer<typeof sessionFiltersSchema>;


export const deleteSessionSchema = z.object({
  sessionId: z.uuid(),
});
export type DeleteSessionInput = z.infer<typeof deleteSessionSchema>;