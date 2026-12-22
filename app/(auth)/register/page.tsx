import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-semibold">Create your account</h1>
        <RegisterForm />
        <p className="my-4 text-xl text-center text-muted-foreground">or</p>
        <GoogleSignInButton/>
      </div>
    </div>
  );
}