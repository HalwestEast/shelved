import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in · Shelved" };

export default function LoginPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <div className="mx-auto max-w-80 md:pt-16">
        <h1 className="text-3xl font-light tracking-tight">Log in</h1>
        <p className="mt-3 text-muted">You need an account to create lists.</p>
        <LoginForm />
      </div>
    </main>
  );
}
