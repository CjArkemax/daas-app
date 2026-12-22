import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-semibold">Welcome back</h1>
        <LoginForm />
        <p className="my-4 text-xl text-center text-muted-foreground">or</p>
        <GoogleSignInButton/>
      </div>
    </div>
  );
}