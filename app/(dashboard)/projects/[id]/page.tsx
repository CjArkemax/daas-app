import { getProjectById } from "@/lib/analytics/projects";
import { listTasksForProject } from "@/lib/analytics/tasks";
import { requireUser } from "@/lib/auth/requireUser";
import { notFound } from "next/navigation";
import NewTaskForm from "./_components/new-task-form";
import Link from "next/link";
import { TaskCompleteButton } from "./_components/task-complete-button";
import { completeTask } from "@/actions/tasks";
import StartTimerButtons from "@/components/timer/StartTimerButtons";
import { getProjectDeletionImpact, getTaskDeletionImpact } from "@/lib/analytics/impact";
import { ProjectActions } from "@/components/projects/ProjectActions";
import { TaskActions } from "@/components/tasks/TaskActions";



export default async function ProjectPage({params}:{params:Promise<{id:string}>}){
    const user = await requireUser();
    const {id} = await params;

    const project = await getProjectById(user.id,id);
    // console.log(project);
    if(!project){
        notFound()
    }
    const projectImpact = await getProjectDeletionImpact(user.id, project.id)


    const taskList = await listTasksForProject(user.id ,id);
    // console.log(taskList);
    const pending = taskList.filter((t)=>(t.status === 'pending'))
    const completed = taskList.filter((t)=>(t.status === 'completed'))

    const taskImpacts = new Map(
  await Promise.all(
    taskList.map(async (t) => [t.id, await getTaskDeletionImpact(user.id, t.id)] as const)
  )
)

    return (
        <div className="p-8">
            <Link href="/projects" className="text-sm text-muted-foreground">
            ← Back to projects
            </Link>

            <div className="flex items-center justify-between my-4">
                <h1 className="text-2xl">{project.name}</h1>
                <ProjectActions project={project} impact={projectImpact} />
            </div>

            <NewTaskForm projectId={project.id} />

            {taskList.length === 0 && <p>No tasks yet.</p>}

            {pending.length > 0 && (
            <ul className="space-y-2 mt-6">
                {pending.map((task) => (
                    <li key={task.id}>
                        <div className="flex items-center justify-between gap-2">
                            <span>{task.title}</span>
                            <div className="flex items-center gap-1">
                                <StartTimerButtons
                                    projectId={project.id}
                                    projectName={project.name}
                                    taskId={task.id}
                                    taskTitle={task.title}
                                />
                                <form action={completeTask}>
                                    <input type="hidden" name="taskId" value={task.id} />
                                    <TaskCompleteButton />
                                </form>
                                <TaskActions task={task} impact={taskImpacts.get(task.id)!} />
                            </div>
                        </div>
                    </li>
                    ))}
            </ul>
            )}

            {completed.length > 0 && (
            <ul className="space-y-2 mt-4">
                {completed.map((task) => (
                <li key={task.id} className="text-muted-foreground">
                    <div className="flex items-center justify-between gap-2">
                        <span className="line-through">{task.title}</span>
                        <div className="flex items-center gap-1">
                            <TaskActions task={task} impact={taskImpacts.get(task.id)!} />
                        </div>
                    </div>
                </li>
                ))}
            </ul>
            )}
        </div>
);

}