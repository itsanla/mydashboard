import { Sidebar } from "../_dashboard/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard flex min-h-screen flex-1 flex-col bg-plum pb-16 font-dash lg:h-screen lg:flex-none lg:flex-row lg:pb-0">
      <Sidebar />
      {/* di PC setinggi layar dan digulung di dalam, supaya kedua sudut kiri selalu terlihat */}
      <div className="flex min-w-0 flex-1 flex-col rounded-t-[2rem] bg-white lg:overflow-y-auto lg:rounded-l-[3rem] lg:rounded-tr-none">
        <div className="flex flex-1 flex-col lg:flex-row">{children}</div>
      </div>
    </div>
  );
}
