"use client";

export default function TimerMinimized({
    remaining,
    taskTitle,
    onExpand,
    isPaused
}:{
    remaining: string;     
    taskTitle: string;
    onExpand: () => void;
    isPaused:boolean
}){
    return(
    <button onClick={onExpand} className="fixed bottom-4 right-4 border rounded-md px-3 py-2 bg-background text-sm">
        {isPaused && <span className="mr-1">⏸</span>}
        <span className={isPaused ? "text-muted-foreground" : undefined}>{remaining}</span>
        {" · "}{taskTitle}
    </button>
    )
}