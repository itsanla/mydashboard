"use client";

import { Trash2 } from "lucide-react";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { field } from "./ui";

export function StatusSelect({
  action,
  value,
  label,
}: {
  action: (form: FormData) => Promise<void>;
  value: Status;
  label: string;
}) {
  return (
    // key: form dipasang ulang saat status berubah, supaya pilihan tidak kembali ke nilai lama
    <form key={value} action={action}>
      <select
        name="status"
        defaultValue={value}
        aria-label={label}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className={`${field} cursor-pointer text-sm font-semibold`}
      >
        {Object.entries(STATUS_LABEL).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </form>
  );
}

export function DeleteButton({
  action,
  question,
  label,
  text,
}: {
  action: () => Promise<void>;
  question: string;
  label: string;
  text?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      <button
        type="submit"
        aria-label={label}
        className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 font-semibold text-blush-ink hover:bg-blush"
      >
        <Trash2 aria-hidden className="size-5" />
        {text}
      </button>
    </form>
  );
}
