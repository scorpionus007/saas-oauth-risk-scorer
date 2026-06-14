import { Sidebar } from "@/components/Sidebar";
import { AuditDataProvider } from "@/hooks/AuditDataProvider";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuditDataProvider>
      <div className="flex h-screen overflow-hidden" style={{ background: "var(--bg)" }}>
        <Sidebar />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </AuditDataProvider>
  );
}
