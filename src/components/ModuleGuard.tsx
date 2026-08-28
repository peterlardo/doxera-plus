"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { canAccessPath } from "@/lib/access";

export default function ModuleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "loading") return;
    if (pathname === "/dashboard/profil") return;
    if (!canAccessPath(session, pathname)) {
      router.replace("/dashboard");
    }
  }, [pathname, session, status, router]);

  return <>{children}</>;
}
