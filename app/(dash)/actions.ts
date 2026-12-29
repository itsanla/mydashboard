"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { clearTeamCache, collabToken, forgetCollab, collabUsers, whoAmI } from "@/lib/collab";
import { updateDb } from "@/lib/db";
import { removeConfig, saveConfig } from "@/lib/itstrack/config";
import { check, isPlatform, PLATFORMS, type PlatformId } from "@/lib/itstrack/platforms";
import { removeCollabToken, saveCollabToken } from "@/lib/secret";
import { requireUser } from "@/lib/session";
import { findChatId, removeTelegram, saveTelegram, sendMessage } from "@/lib/telegram";
import { dateKey, isStatus, type Db } from "@/lib/types";

// Server action bisa dipanggil langsung, jadi sesi diperiksa di sini.
async function mutate(change: (db: Db) => void) {
  await requireUser();
  await updateDb(change);
  revalidatePath("/", "layout");
}

const text = (form: FormData, name: string, max = 200) =>
  String(form.get(name) ?? "").trim().slice(0, max);

const without = <T extends { id: string }>(list: T[], id: string) =>
  list.filter((item) => item.id !== id);

export async function addTask(form: FormData) {
  const title = text(form, "title");
  const projectId = text(form, "projectId");
  const due = text(form, "due");
  if (!title) return;
  await mutate((db) => {
    db.tasks.unshift({
      id: randomUUID(),
      title,
      status: "dikerjakan",
      projectId: db.projects.some((p) => p.id === projectId) ? projectId : undefined,
      due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : undefined,
    });
  });
}

export async function setTaskStatus(id: string, form: FormData) {
  const status = text(form, "status");
  if (!isStatus(status)) return;
  await mutate((db) => {
    const task = db.tasks.find((t) => t.id === id);
    if (!task) return;
    task.status = status;
    task.doneAt = status === "selesai" ? dateKey() : undefined;
  });
}

export async function deleteTask(id: string) {
  await mutate((db) => {
    db.tasks = without(db.tasks, id);
  });
}

export async function addProject(form: FormData) {
  const name = text(form, "name", 60);
  if (!name) return;
  await mutate((db) => {
    db.projects.unshift({ id: randomUUID(), name });
  });
}

export async function deleteProject(id: string) {
  await mutate((db) => {
    db.projects = without(db.projects, id);
    for (const task of db.tasks) if (task.projectId === id) task.projectId = undefined;
  });
}

export async function addColleague(form: FormData) {
  const name = text(form, "name", 40);
  if (!name) return;
  const colors = ["#6b6fb5", "#54485e", "#3f7f77", "#a8506a"];
  await mutate((db) => {
    db.colleagues.push({ id: randomUUID(), name, color: colors[db.colleagues.length % colors.length] });
  });
}

export async function deleteColleague(id: string) {
  await mutate((db) => {
    db.colleagues = without(db.colleagues, id);
  });
}

export async function addNote(form: FormData) {
  const note = text(form, "text", 2000);
  if (!note) return;
  await mutate((db) => {
    db.notes.unshift({ id: randomUUID(), text: note });
  });
}

export async function deleteNote(id: string) {
  await mutate((db) => {
    db.notes = without(db.notes, id);
  });
}

export async function addLink(form: FormData) {
  const input = text(form, "url", 2000);
  if (!input) return;
  // hanya http dan https, supaya tautan javascript: tidak pernah tersimpan
  const url = URL.parse(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  if (!url) return;
  await mutate((db) => {
    db.links.unshift({ id: randomUUID(), title: text(form, "title", 80) || url.hostname, url: url.href });
  });
}

export async function deleteLink(id: string) {
  await mutate((db) => {
    db.links = without(db.links, id);
  });
}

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
