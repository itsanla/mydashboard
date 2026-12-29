"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { field } from "./ui";

export function MonthSelect({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <select
      // key: ikut bulan di alamat, misalnya saat tombol kembali dipakai
      key={value}
      defaultValue={value}
      aria-label="Bulan"
      aria-busy={pending}
      onChange={(event) => {
        const month = event.currentTarget.value;
        startTransition(() => router.replace(`/monitor?bulan=${month}`, { scroll: false }));
      }}
      className={`${field} cursor-pointer font-semibold`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
