"use server";

import { revalidatePath } from "next/cache";
import { clearTeamCache, collabToken, forgetCollab, collabUsers, whoAmI } from "@/lib/collab";
import { updateDb } from "@/lib/db";
import { removeConfig, saveConfig } from "@/lib/itstrack/config";
import { check, isPlatform, PLATFORMS, type PlatformId } from "@/lib/itstrack/platforms";
import { removeCollabToken, saveCollabToken } from "@/lib/secret";
import { requireUser } from "@/lib/session";
import { findChatId, removeTelegram, saveTelegram, sendMessage } from "@/lib/telegram";
import type { Db } from "@/lib/types";

// Server action bisa dipanggil langsung, jadi sesi diperiksa di sini.
async function mutate(change: (db: Db) => void) {
  await requireUser();
  await updateDb(change);
  revalidatePath("/", "layout");
}

const text = (form: FormData, name: string, max = 200) =>
  String(form.get(name) ?? "").trim().slice(0, max);

export type FormState = { error?: string; ok?: string };

export async function connectCollab(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const token = text(form, "token", 400);
  if (!token) return { error: "Token masih kosong." };

  let name: string;
  try {
    name = await whoAmI(token);
  } catch (error) {
    return { error: (error as Error).message };
  }

  await saveCollabToken(token);
  forgetCollab();
  revalidatePath("/", "layout");
  return { ok: `Terhubung sebagai ${name}.` };
}

export async function disconnectCollab() {
  await requireUser();
  await removeCollabToken();
  forgetCollab();
  revalidatePath("/", "layout");
}

export async function refreshTeam() {
  await requireUser();
  clearTeamCache();
  revalidatePath("/monitor", "layout");
}

export type UserList = { users?: { id: number; name: string }[]; error?: string };

export async function listUsers(): Promise<UserList> {
  await requireUser();
  const connection = await collabToken();
  if (!connection) return { error: "ActiveCollab belum terhubung." };
  try {
    return { users: await collabUsers(connection.token) };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function addMember(id: number) {
  await requireUser();
  const connection = await collabToken();
  if (!connection) return;
  // nama diambil dari ActiveCollab, bukan dari isian
  const user = (await collabUsers(connection.token)).find((u) => u.id === id);
  if (!user) return;
  await mutate((db) => {
    if (!db.team.some((m) => m.id === user.id)) db.team.push(user);
  });
}

export async function removeMember(id: number) {
  await mutate((db) => {
    db.team = db.team.filter((m) => m.id !== id);
  });
}

export async function connectItstrack(platform: PlatformId, _: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  // argumen server action datang dari klien
  if (!isPlatform(platform)) return { error: "Platform tidak dikenal." };
  const url = URL.parse(text(form, "url", 200));
  if (url?.protocol !== "https:") return { error: "Alamat harus diawali https://" };
  const config = { url: url.origin, org: text(form, "org", 100), token: text(form, "token", 400) };
  if (!config.token) return { error: "Token masih kosong." };

  try {
    await check(platform, config);
  } catch (error) {
    return { error: (error as Error).message };
  }

  saveConfig(platform, config);
  revalidatePath("/pengaturan");
  return { ok: `${PLATFORMS[platform].label} tersimpan.` };
}

export async function disconnectItstrack(platform: PlatformId) {
  await requireUser();
  if (!isPlatform(platform)) return;
  removeConfig(platform);
  revalidatePath("/pengaturan");
}

export async function connectTelegram(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const token = text(form, "token", 100);
  let chatId = text(form, "chatId", 20);
  // token masuk ke alamat permintaan, jadi bentuknya diperiksa dulu
  if (!/^\d+:[\w-]+$/.test(token)) return { error: "Token bot tidak valid. Salin dari @BotFather." };
  if (chatId && !/^-?\d+$/.test(chatId)) return { error: "Chat ID hanya berisi angka." };

  try {
    chatId ||= await findChatId(token);
    if (!chatId) return { error: "Kirim pesan apa saja ke bot itu dulu, lalu simpan lagi." };
    await sendMessage({ token, chatId }, "MyDashboard terhubung. Task tim yang belum selesai di hari tenggat akan dikabarkan jam 16.00 WIB.");
  } catch (error) {
    return { error: (error as Error).message };
  }

  saveTelegram({ token, chatId });
  revalidatePath("/pengaturan");
  return { ok: "Tersimpan, pesan uji sudah dikirim." };
}

export async function disconnectTelegram() {
  await requireUser();
  removeTelegram();
  revalidatePath("/pengaturan");
}
