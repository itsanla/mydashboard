"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";

const input =
  "h-11 rounded-md border border-rule bg-sheet px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-marker";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});

  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Username
        <input
          name="username"
          className={input}
          defaultValue={state.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          className={input}
          autoComplete="current-password"
          required
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-alarm">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-11 cursor-pointer rounded-md bg-marker font-semibold text-sheet hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marker disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
