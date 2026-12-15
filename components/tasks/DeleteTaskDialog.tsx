"use client"

import { useEffect, useState, useTransition } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { archiveTask, deleteTask, permanentlyDeleteTask } from "@/actions/tasks";
import { formatDuration } from "@/lib/timer/format";
import { Button } from "../ui/button";

type DeleteTaskDialogProps = {
  task: { id: string; title: string }
  impact: { sessionCount: number; totalSeconds: number }  
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteTaskDialog ({ task, impact, open, onOpenChange}:DeleteTaskDialogProps){
const [stage, setStage] = useState<1 | 2>(1);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition()
    const isEmpty = impact.sessionCount === 0

    useEffect(() => {
        if(open){
            setStage(1);
            setError(null);
        }
    },[open])

     return (
    <>
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                {stage === 1 && isEmpty ?
                (<>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete task?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled = {isPending}>Cancel</AlertDialogCancel>
                        <AlertDialogAction disabled = {isPending} onClick={
                            (e) => {e.preventDefault();
                                startTransition(async () => {
                                    const r = await deleteTask({taskId:task.id});
                                    if("error" in r){
                                        setError(r.error)
                                    }else{
                                        onOpenChange(false)
                                    }
                                })
                            }
                        }>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </>)
                : stage === 1 ? (
                    <>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Archive or delete?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {impact.sessionCount} sessions · {formatDuration(impact.totalSeconds)}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                        <Button disabled={isPending} type="button" variant="outline" onClick={() => setStage(2)}>Permanently delete...</Button>
                        <AlertDialogAction disabled = {isPending} onClick={
                            (e) => {e.preventDefault();
                                startTransition(async () => {
                                    const r = await archiveTask({taskId:task.id});
                                    if(r.success){
                                        onOpenChange(false)
                                    }else{
                                        setError(r.error)
                                    }
                                })
                            }
                        }>Archive</AlertDialogAction>
                    </AlertDialogFooter>
                    </>
                ) : (
                    <>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Permanently delete task?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {impact.sessionCount} sessions · {formatDuration(impact.totalSeconds)} · This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <AlertDialogFooter>
                        <Button disabled={isPending} type="button" variant="outline" onClick={() => {setStage(1); setError(null)}}>Cancel</Button>
                        <AlertDialogAction disabled = {isPending} onClick={
                            (e) => {e.preventDefault();
                                startTransition(async () => {
                                    const r = await permanentlyDeleteTask({taskId:task.id});
                                    if(r.success){
                                        onOpenChange(false)
                                    }else{
                                        setError(r.error)
                                    }
                                })
                            }
                        }>Permanently Delete</AlertDialogAction>
                    </AlertDialogFooter>
                    </>
                )}
            </AlertDialogContent>
        </AlertDialog>
    </>
  )

}