"use client";

import { useActionState } from "react";
import { connectCollab } from "@/app/(dash)/actions";
import { field, primary } from "./ui";

export function TokenForm() {
  const [state, action, pending] = useActionState(connectCollab, {});

  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="flex min-w-60 flex-1 flex-col gap-1.5 font-semibold">
        Token API (PAT)
        <input name="token" type="password" required autoComplete="off" className={`${field} font-normal`} />
      </label>
      <button type="submit" disabled={pending} className={primary}>
        {pending ? "Memeriksa..." : "Simpan token"}
      </button>
      {state.error && (
        <p role="alert" className="w-full text-blush-ink">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="w-full text-mint-ink">
          {state.ok}
        </p>
      )}
    </form>
  );
}
