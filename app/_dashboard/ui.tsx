import type { ReactNode } from "react";

export const field = "h-11 min-w-0 rounded-xl border-2 border-line bg-white px-3 text-base";
export const primary =
  "h-11 cursor-pointer rounded-xl bg-plum px-5 font-semibold text-white hover:bg-ink";
export const clickable = "transition hover:-translate-y-0.5 hover:shadow-lg";

export function Page({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="min-w-0 flex-1 px-5 py-7 lg:px-12 lg:py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-[2.125rem] leading-tight font-extrabold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-3xl bg-tile px-5 py-10 text-center">{children}</p>;
}
