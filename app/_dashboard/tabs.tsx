"use client";

import Link, { useLinkStatus } from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Isi tombol berkedip selama halaman tujuannya dimuat. */
function Pending({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span aria-busy={pending} className={pending ? "animate-pulse" : undefined}>
      {children}
    </span>
  );
}

export function Tabs({ tabs }: { tabs: { label: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label="Kelompok task" className="mt-8 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          replace
          scroll={false}
          aria-current={tab.current ? "page" : undefined}
          className={`flex h-11 items-center rounded-xl px-4 font-semibold ${
            tab.current ? "bg-plum text-white" : "bg-tile hover:bg-track"
          }`}
        >
          <Pending>{tab.label}</Pending>
        </Link>
      ))}
    </nav>
  );
}

function Step({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  const style = "flex size-11 items-center justify-center rounded-xl bg-tile";
  if (!href) {
    return (
      <span aria-hidden className={`${style} opacity-40`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} replace scroll={false} aria-label={label} className={`${style} hover:bg-track`}>
      <Pending>{children}</Pending>
    </Link>
  );
}

export function Pager({ range, previous, next }: { range: string; previous: string | null; next: string | null }) {
  return (
    <div className="mt-4 flex items-center justify-end gap-3">
      <p className="text-sm">{range}</p>
      <Step href={previous} label="Halaman sebelumnya">
        <ChevronLeft aria-hidden className="size-5" />
      </Step>
      <Step href={next} label="Halaman selanjutnya">
        <ChevronRight aria-hidden className="size-5" />
      </Step>
    </div>
  );
}
