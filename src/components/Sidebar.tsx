"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard, FolderPlus, FolderOpen,
  BarChart3, Settings, Users, LogOut, ChevronLeft, ChevronRight,
  Send, Archive, TreePine,
  FileText as FileTemplate, Upload, Tags, ScanLine, Search, FileClock,
  Eye, Share2, MessageSquare, GitBranch, ShieldCheck, ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hasModule, isAdmin as sessionIsAdmin } from "@/lib/access";
import { GED_DESTINATIONS } from "@/lib/ged-destinations";
import { useState } from "react";

interface MenuItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  module: string;
  adminOnly?: boolean;
}

interface MenuGroup {
  key: string;
  label: string;
  items: MenuItem[];
}

const destinationIcons: Record<string, typeof LayoutDashboard> = {
  acquisition: Upload,
  organisation: Tags,
  numerisation: ScanLine,
  recherche: Search,
  versions: FileClock,
  previsualisation: Eye,
  partage: Share2,
  collaboration: MessageSquare,
  workflows: GitBranch,
  securite: ShieldCheck,
  archives: Archive,
  administration: Users,
};

const destinationItems = GED_DESTINATIONS.map((destination) => ({
  href: destination.href,
  label: destination.label,
  icon: destinationIcons[destination.key],
  module: destination.key,
  adminOnly: destination.adminOnly,
}));

function destinationItem(key: string) {
  return destinationItems.find((item) => item.module === key)!;
}

const topMenuItems: MenuItem[] = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, module: "dashboard" },
];

const menuGroups: MenuGroup[] = [
  {
    key: "dossiers",
    label: "Dossiers",
    items: [
  { href: "/dashboard/dossiers/nouveau", label: "Nouveau dossier", icon: FolderPlus, module: "dossiers" },
  { href: "/dashboard/dossiers", label: "Mes dossiers", icon: FolderOpen, module: "dossiers" },
  { href: "/dashboard/dossiers/instruire", label: "Dossiers reçus", icon: Send, module: "dossiers" },
  { href: "/dashboard/dossiers/suivi", label: "Dossiers en traitement", icon: Archive, module: "dossiers" },
    ],
  },
  {
    key: "capture",
    label: "Capture & classement",
    items: [
      destinationItem("acquisition"),
      destinationItem("organisation"),
      destinationItem("numerisation"),
    ],
  },
  {
    key: "documents",
    label: "Documents",
    items: [
      destinationItem("recherche"),
      destinationItem("versions"),
      destinationItem("previsualisation"),
      destinationItem("partage"),
      destinationItem("collaboration"),
    ],
  },
  {
    key: "processus",
    label: "Processus & conformité",
    items: [
      destinationItem("workflows"),
      destinationItem("securite"),
      destinationItem("archives"),
    ],
  },
  {
    key: "pilotage",
    label: "Pilotage",
    items: [
      { href: "/dashboard/statistiques", label: "Statistiques", icon: BarChart3, module: "statistiques" },
    ],
  },
  {
    key: "admin",
    label: "Administration",
    items: [
      destinationItem("administration"),
      { href: "/dashboard/groupes", label: "Groupes", icon: Users, adminOnly: true, module: "groupes" },
      { href: "/dashboard/journal", label: "Journal d'audit", icon: ClipboardList, adminOnly: true, module: "journal" },
      { href: "/dashboard/entites", label: "Entités", icon: TreePine, adminOnly: true, module: "entites" },
      { href: "/dashboard/modeles", label: "Modèles", icon: FileTemplate, adminOnly: true, module: "modeles" },
      { href: "/dashboard/parametrage", label: "Paramétrage", icon: Settings, adminOnly: true, module: "parametrage" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const isAdmin = sessionIsAdmin(session);

  function canShowItem(item: MenuItem) {
    if (item.adminOnly && !isAdmin) return false;
    return hasModule(session, item.module);
  }

  function itemMatchesPath(item: MenuItem) {
    return pathname === item.href || pathname.startsWith(item.href + "/");
  }

  function toggleGroup(groupKey: string) {
    setOpenGroups((current) =>
      current.includes(groupKey)
        ? current.filter((key) => key !== groupKey)
        : [...current, groupKey]
    );
  }

  const visibleTopItems = topMenuItems.filter(canShowItem);
  const visibleGroups = menuGroups
    .map((group) => ({ ...group, items: group.items.filter(canShowItem) }))
    .filter((group) => group.items.length > 0);
  const allVisibleItems = [
    ...visibleTopItems,
    ...visibleGroups.flatMap((group) => group.items),
  ];
  const activeHref = allVisibleItems
    .filter(itemMatchesPath)
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  function renderMenuLink(item: MenuItem) {
    const Icon = item.icon;
    const isActive = item.href === activeHref;

    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
          isActive
            ? "bg-primary-light/20 text-white"
            : "text-white/70 hover:bg-sidebar-hover hover:text-white",
          collapsed && "justify-center px-2"
        )}
        title={collapsed ? item.label : undefined}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  }

  return (
    <aside className={cn(
      "flex flex-col bg-sidebar text-white transition-all duration-300",
      collapsed ? "w-16" : "w-64"
    )}>
      <div className={cn(
        "flex items-center gap-3 h-16 border-b border-white/10",
        collapsed ? "justify-center px-2" : "px-4"
      )}>
        <Image
          src="/doxera_logo_transparent.png"
          alt="Doxera+"
          width={132}
          height={44}
          className={cn(
            "shrink-0 object-contain brightness-0 invert",
            collapsed ? "h-7 w-12" : "h-11 w-auto"
          )}
          priority
        />
        {!collapsed && (
          <div className="min-w-0">
            <h1 className="font-bold text-sm">DOXERA+</h1>
            <p className="text-xs text-white/60 truncate">Gestion documentaire</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {collapsed ? (
          allVisibleItems.map(renderMenuLink)
        ) : (
          <>
            {visibleTopItems.map(renderMenuLink)}
            {visibleGroups.map((group) => {
              const hasActiveItem = group.items.some((item) => item.href === activeHref);
              const isOpen = hasActiveItem || openGroups.includes(group.key);

              return (
                <div key={group.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={isOpen}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase text-white/55 transition-colors hover:bg-sidebar-hover hover:text-white",
                      hasActiveItem && "text-white"
                    )}
                  >
                    <ChevronRight className={cn("h-4 w-4 shrink-0 transition-transform", isOpen && "rotate-90")} />
                    <span className="min-w-0 flex-1 truncate text-left">{group.label}</span>
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] leading-none text-white/70">
                      {group.items.length}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="space-y-1 pl-3">
                      {group.items.map(renderMenuLink)}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </nav>

      <div className="border-t border-white/10 p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/70 hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-5 w-5 mx-auto" /> : <><ChevronLeft className="h-5 w-5" /> <span>Réduire</span></>}
        </button>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/70 hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span className="truncate">Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
}
