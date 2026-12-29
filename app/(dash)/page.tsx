import { loadDb } from "@/lib/db";
import { Overview } from "../_dashboard/overview";
import { Performance } from "../_dashboard/performance";

export default async function DashboardPage() {
  const db = await loadDb();

  return (
    <>
      <Overview db={db} />
      <Performance db={db} />
    </>
  );
}
