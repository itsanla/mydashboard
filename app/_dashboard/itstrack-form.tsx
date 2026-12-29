"use client";

import { useActionState } from "react";
import { connectItstrack } from "@/app/(dash)/actions";
import type { PlatformId } from "@/lib/itstrack/platforms";
import { field, primary } from "./ui";

export function ItstrackForm({ platform, url, org }: { platform: PlatformId; url: string; org?: string }) {
  const [state, action, pending] = useActionState(connectItstrack.bind(null, platform), {});

  return (
    <form action={action} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="flex min-w-60 flex-1 flex-col gap-1.5 font-semibold">
        Alamat
        <input key={url} name="url" type="url" required defaultValue={url} className={`${field} font-normal`} />
      </label>
      {org !== undefined && (
        <label className="flex w-32 flex-col gap-1.5 font-semibold">
          Organisasi
          <input key={org} name="org" required defaultValue={org} className={`${field} font-normal`} />
        </label>
      )}
      <label className="flex min-w-60 flex-1 flex-col gap-1.5 font-semibold">
        Token
        <input name="token" type="password" required autoComplete="off" className={`${field} font-normal`} />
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
