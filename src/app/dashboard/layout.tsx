import Sidebar from "@/components/shell/sidebar";
import Topbar from "@/components/shell/topbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl grid grid-cols-12 gap-4 p-4">
        <div className="col-span-12 md:col-span-3">
          <Sidebar />
        </div>
        <div className="col-span-12 md:col-span-9">
          <Topbar />
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
