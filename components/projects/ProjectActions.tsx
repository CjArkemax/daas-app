"use client"

import { useState } from "react";
import { EditProjectDialog } from "./EditProjectDialog";
import { DeleteProjectDialog } from "./DeleteProjectDialog";
import { Button } from "../ui/button";

type ProjectActionsProps = {
    project: { id: string; name: string; description: string | null }
    impact: { taskCount: number; sessionCount: number; totalSeconds: number }
}

export function ProjectActions ({ project, impact }:ProjectActionsProps){
    const [editOpen, setEditOpen] = useState(false); 
    const [deleteOpen, setDeleteOpen] = useState(false);

    return(
        <>

        <div className="flex items-center gap-2">
        <Button 
            type="button"
            variant="outline"
            onClick={()=> setEditOpen(true)}>
            Edit
        </Button>
        <Button 
            type="button"
            variant="destructive"
            onClick={()=> setDeleteOpen(true)}>
            Delete
        </Button>
        </div>
            <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen}/>
            <DeleteProjectDialog project={project} impact={impact} open={deleteOpen} onOpenChange={setDeleteOpen}/>

        </>
    )
}
