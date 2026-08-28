import type { Session } from "next-auth";
import { GED_DESTINATIONS } from "@/lib/ged-destinations";

export interface ModuleDef {
  key: string;
  label: string;
  routes: string[];
  adminOnly?: boolean;
}

export const MODULES: ModuleDef[] = [
  { key: "dashboard", label: "Tableau de bord", routes: ["/dashboard"] },
  { key: "dossiers", label: "Dossiers", routes: ["/dashboard/dossiers"] },
  ...GED_DESTINATIONS.map((destination) => ({
    key: destination.key,
    label: destination.label,
    routes: [destination.href],
    adminOnly: destination.adminOnly,
  })),
  { key: "corbeille", label: "Corbeille", routes: ["/dashboard/corbeille"] },
  { key: "statistiques", label: "Statistiques", routes: ["/dashboard/statistiques"] },
  { key: "groupes", label: "Groupes", routes: ["/dashboard/groupes"], adminOnly: true },
  { key: "journal", label: "Journal", routes: ["/dashboard/journal"], adminOnly: true },
  { key: "entites", label: "Entités", routes: ["/dashboard/entites"], adminOnly: true },
  { key: "modeles", label: "Modèles", routes: ["/dashboard/modeles"], adminOnly: true },
  { key: "parametrage", label: "Paramétrage", routes: ["/dashboard/parametrage"], adminOnly: true },
];

export const ALL_MODULE_KEYS = MODULES.map((m) => m.key);

export function getSessionModules(session: Session | null): string[] | null {
  if (!session?.user) return null;
  const modules = session.user.modules;
  if (!Array.isArray(modules) || modules.length === 0) return null;
  return modules;
}

export function hasModule(session: Session | null, moduleKey: string): boolean {
  const modules = getSessionModules(session);
  if (modules === null) return true;
  return modules.includes(moduleKey);
}

export function isAdmin(session: Session | null): boolean {
  return session?.user.role === "ADMIN";
}

export function moduleForPath(pathname: string): string | null {
  const matches = MODULES.flatMap((module) =>
    module.routes.map((route) => ({ module, route }))
  ).filter(({ route }) => pathname === route || pathname.startsWith(route + "/"));

  matches.sort((a, b) => b.route.length - a.route.length);
  return matches[0]?.module.key ?? null;
}

export function canAccessPath(session: Session | null, pathname: string): boolean {
  const key = moduleForPath(pathname);
  if (!key) return true;
  const def = MODULES.find((m) => m.key === key)!;
  if (def.adminOnly && !isAdmin(session)) return false;
  return hasModule(session, key);
}

export function getAccessibleServiceIds(session: Session | null): string[] | null {
  if (!session?.user) return null;
  if (isAdmin(session)) return null;
  const ids = session.user.serviceAccessIds;
  if (!Array.isArray(ids) || ids.length === 0) return null;
  return ids;
}

export function canAccessService(session: Session | null, serviceId: string | null | undefined): boolean {
  if (!serviceId) return true;
  if (isAdmin(session)) return true;
  const ids = getAccessibleServiceIds(session);
  if (ids === null) return true;
  return ids.includes(serviceId);
}

export function canAccessDossier(
  session: Session | null,
  dossier: {
    serviceId: string | null;
    creatorId: string;
    confidentiality?: { level: number } | null;
    visibility?: { level: number } | null;
  }
): boolean {
  if (isAdmin(session)) return true;
  if (dossier.creatorId === session?.user.id) return true;
  if (!canAccessService(session, dossier.serviceId)) return false;

  const userConf = session?.user.confidentialityLevel;
  if (userConf !== undefined && dossier.confidentiality && dossier.confidentiality.level > userConf) {
    return false;
  }

  const userVis = session?.user.visibilityLevel;
  if (userVis !== undefined && dossier.visibility && dossier.visibility.level > userVis) {
    return false;
  }

  return true;
}

export function requireAnyModule(session: Session | null, moduleKeys: string[]): boolean {
  return moduleKeys.some((k) => hasModule(session, k));
}
