"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Search, Trash2, Users, ClipboardList, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { hasModule } from "@/lib/access";

const menuItems = [
  { href: "/dashboard/recherche", label: "Recherche", icon: Search, module: "recherche" },
  { href: "/dashboard/corbeille", label: "Corbeille", icon: Trash2, module: "corbeille" },
  { href: "/dashboard/groupes", label: "Groupes", icon: Users, adminOnly: true, module: "groupes" },
  { href: "/dashboard/journal", label: "Journal d'audit", icon: ClipboardList, adminOnly: true, module: "journal" },
];

export default function HeaderMenu() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isAdmin = (session?.user as any)?.role === "ADMIN";

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const visibleItems = menuItems.filter(m => {
    if (m.adminOnly && !isAdmin) return false;
    return hasModule(session, m.module);
  });

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground transition-colors"
        title="Plus d'options">
        {open ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl border border-border shadow-lg z-50 overflow-hidden">
          <div className="p-1.5 space-y-0.5">
            {visibleItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-zinc-700 hover:bg-zinc-50"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
