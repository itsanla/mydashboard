export type Db = {
  /** anggota yang dipantau, id user ActiveCollab */
  team: { id: number; name: string }[];
};

/** Tanggal hari ini menurut WIB, berbentuk YYYY-MM-DD. */
export function dateKey() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(Date.now());
}
