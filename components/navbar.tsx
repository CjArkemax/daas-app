import { getCachedUser } from "@/lib/auth/cached-user";
import Link from "next/link";
import { LogoutButton } from "./logout-button";

export default async function NavBar(){
 const user = await getCachedUser();
  if (!user) return null;
    return(
        <nav className="grid grid-cols-3 items-center px-4 py-2">
            <Link href="/dashboard" className="justify-self-start font-semibold tracking-tight">
                DAAS
            </Link>
            <div className="flex justify-center gap-6 justify-self-center">
                <Link href="/dashboard">Dashboard</Link>
                <Link href="/projects">Projects</Link>
                <Link href="/sessions">Sessions</Link>
            </div>
            <div className="justify-self-end">
                <LogoutButton />
            </div>
        </nav>
    )
}