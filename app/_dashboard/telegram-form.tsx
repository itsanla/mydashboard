"use client";

import { useActionState } from "react";
import { connectTelegram } from "@/app/(dash)/actions";
import { field, primary } from "./ui";

export function TelegramForm({ chatId }: { chatId?: string }) {
  const [state, action, pending] = useActionState(connectTelegram, {});

  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="flex min-w-60 flex-1 flex-col gap-1.5 font-semibold">
        Token bot
        <input name="token" type="password" required autoComplete="off" className={`${field} font-normal`} />
      </label>
      <label className="flex w-48 flex-col gap-1.5 font-semibold">
        Chat ID
        <input key={chatId} name="chatId" inputMode="numeric" defaultValue={chatId} placeholder="otomatis" className={`${field} font-normal`} />
      </label>
      <button type="submit" disabled={pending} className={primary}>
        {pending ? "Memeriksa..." : "Simpan"}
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
