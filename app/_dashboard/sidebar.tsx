"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, ChartPie, FolderKanban, LogOut, Settings, UsersRound, Wrench } from "lucide-react";
import { logout } from "@/app/actions";
import avatar from "./avatar.webp";

const menu = [
  { href: "/", label: "Dashboard", icon: ChartPie },
  { href: "/tugas", label: "Tugas", icon: Archive },
  { href: "/proyek", label: "Proyek", icon: FolderKanban },
  { href: "/monitor", label: "Monitor Team", short: "Tim", icon: UsersRound },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex items-center justify-between px-5 py-4 text-white lg:sticky lg:top-0 lg:h-screen lg:w-[15.125rem] lg:shrink-0 lg:flex-col lg:justify-start lg:self-start lg:px-0 lg:pt-[8.9rem] lg:pb-[3.5rem]">
      <Link href="/pengaturan" aria-label="Buka pengaturan profil" className="rounded-full">
        <Image
          src={avatar}
          alt="Foto profil"
          priority
          className="size-12 rounded-full object-cover shadow-[0_8px_20px_rgb(0_0_0/0.3)] lg:size-[6.25rem]"
        />
      </Link>
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-10 bg-plum lg:static lg:mt-[4.3rem] lg:w-full lg:pl-[3.25rem]"
      >
        <ul className="flex justify-around py-2 lg:flex-col lg:gap-[1.06rem] lg:py-0">
          {menu.map(({ href, label, short, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}
                className="flex min-h-11 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold hover:text-sun aria-[current=page]:text-sun lg:flex-row lg:justify-start lg:gap-[0.8rem] lg:text-[1.125rem]"
              >
                <Icon aria-hidden className="size-5 lg:size-[1.4rem]" />
                <span className="lg:hidden">{short ?? label}</span>
                <span className="hidden lg:inline">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <form action={logout} className="lg:mt-auto lg:w-full lg:pl-[3.25rem]">
        <button
          type="submit"
          className="flex min-h-11 cursor-pointer items-center gap-[0.8rem] font-semibold hover:text-sun lg:text-[1.125rem]"
        >
          <LogOut aria-hidden className="size-[1.4rem]" />
          Keluar
        </button>
      </form>
    </aside>
  );
}
