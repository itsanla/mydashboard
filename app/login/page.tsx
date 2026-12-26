import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-5">
      <div className="w-full max-w-sm rounded-lg border border-rule bg-sheet p-6 sm:p-8">
        <div aria-hidden className="h-1.5 w-10 bg-marker" />
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">MyDashboard</h1>
        <p className="mt-1 text-pencil">Masuk untuk membuka dashboard.</p>
        <LoginForm />
      </div>
    </main>
  );
}
