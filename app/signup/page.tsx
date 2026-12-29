import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Create account · Shelved" };

export default function SignUpPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <div className="mx-auto max-w-80 md:pt-16">
        <h1 className="text-3xl font-light tracking-tight">Create account</h1>
        <p className="mt-3 text-muted">
          You need an account to create lists. Everyone can see your name on
          your profile, but not your email.
        </p>
        <LoginForm isNew />
      </div>
    </main>
  );
}
