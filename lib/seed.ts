import { dateKey, type Db, type Status, type Task } from "./types";

// Data contoh untuk pemakaian pertama; bisa dihapus dari halaman Pengaturan.
export function seed(): Db {
  const groups: [string, Status, number][] = [
    ["a", "selesai", 10],
    ["a", "dikerjakan", 2],
    ["a", "direview", 2],
    ["b", "selesai", 2],
    ["b", "dikerjakan", 3],
    ["b", "direview", 1],
  ];
  let number = 0;
  let open = 0;
  const tasks = groups.flatMap(([projectId, status, count]) =>
    Array.from({ length: count }, (): Task => {
      number += 1;
      const task: Task = { id: `contoh-${number}`, title: `Tugas contoh ${number}`, status, projectId };
      if (status === "selesai") task.doneAt = dateKey(-number);
      // tiga tugas terbuka pertama sengaja lewat tenggat
      else task.due = dateKey(open++ < 3 ? -2 : 5);
      return task;
    }),
  );

  return {
    sample: true,
    displayName: "Aan",
    tasks,
    projects: [
      { id: "a", name: "Proyek A" },
      { id: "b", name: "Proyek B" },
    ],
    colleagues: ["#6b6fb5", "#54485e", "#3f7f77", "#a8506a"].map((color, i) => ({
      id: `rekan-${i}`,
      name: `Rekan ${"ABCD"[i]}`,
      color,
    })),
    notes: [],
    links: [],
    team: [],
  };
}
