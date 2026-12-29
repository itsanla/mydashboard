"use client";

import { X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { addMember, listUsers, type UserList } from "@/app/(dash)/actions";
import { field, primary } from "./ui";

/** Daftar orang baru diambil saat jendela dibuka, supaya halaman tidak menunggu ActiveCollab. */
export function MemberPicker({ taken }: { taken: number[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<UserList>();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<number>();
  const [pending, startTransition] = useTransition();

  async function load() {
    setList(undefined);
    setList(await listUsers().catch(() => ({ error: "Daftar orang tidak bisa diambil." })));
  }

  function open() {
    setQuery("");
    dialog.current?.showModal();
    if (!list?.users) load();
  }

  function pick(id: number) {
    setAdding(id);
    startTransition(() => addMember(id));
  }

  const found = list?.users?.filter((u) => !taken.includes(u.id) && u.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <button type="button" onClick={open} className={primary}>
        Tambah anggota
      </button>
      <dialog
        ref={dialog}
        aria-label="Tambah anggota"
        // klik di latar gelap menutup jendela
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto h-[min(36rem,85dvh)] w-[min(28rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-ink backdrop:bg-ink/50"
      >
        <div className="flex h-full flex-col gap-3 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Tambah anggota</h2>
            <button
              type="button"
              aria-label="Tutup"
              onClick={() => dialog.current?.close()}
              className="flex size-11 cursor-pointer items-center justify-center rounded-xl hover:bg-tile"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <input
            type="search"
            aria-label="Cari nama"
            placeholder="Cari nama"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={field}
          />
          <div className="min-h-0 flex-1 overflow-y-auto" aria-busy={!list}>
            {!list && <p className="py-6 text-center">Memuat daftar...</p>}
            {list?.error && (
              <div role="alert" className="py-6 text-center">
                <p className="mb-3 text-blush-ink">{list.error}</p>
                <button type="button" onClick={load} className={primary}>
                  Coba lagi
                </button>
              </div>
            )}
            {found?.length === 0 && <p className="py-6 text-center">Tidak ada nama yang cocok.</p>}
            <ul>
              {found?.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => pick(u.id)}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-left hover:bg-tile disabled:cursor-wait"
                  >
                    {u.name}
                    {pending && adding === u.id && <span className="text-sm text-pencil">Menambahkan...</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
}
