"use client";

import { Trash2 } from "lucide-react";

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
