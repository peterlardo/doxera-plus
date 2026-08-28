import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";
import ModuleGuard from "@/components/ModuleGuard";
import NotificationDropdown from "@/components/NotificationDropdown";
import HeaderMenu from "@/components/HeaderMenu";
import { User } from "lucide-react";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-background">
        <header className="sticky top-0 z-10 bg-white border-b border-border px-6 py-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">
                {(session.user as any)?.entityName} / {(session.user as any)?.organizationName}
              </p>
              <p className="text-xs text-muted">
                {session.user?.name} — {(session.user as any)?.serviceName}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/dashboard/profil" className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground transition-colors" title="Mon profil">
                <User className="h-[18px] w-[18px]" />
              </Link>
              <NotificationDropdown />
              <HeaderMenu />
            </div>
          </div>
        </header>
        <div className="p-6">
          <ModuleGuard>{children}</ModuleGuard>
        </div>
      </main>
    </div>
  );
}
