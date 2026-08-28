import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAccessibleServiceIds, isAdmin } from "@/lib/access";
import Link from "next/link";
import { Suspense } from "react";
import { FolderOpen, Clock, CheckCircle, AlertTriangle, FileText, Users, CalendarRange } from "lucide-react";
import SearchBar from "./SearchBar";
import DashboardFilters from "@/components/DashboardFilters";

const PAGE_SIZE = 5;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; priority?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const params = await searchParams;
  const currentPage = Math.max(1, parseInt(params.page || "1"));
  const statusFilter = params.status;
  const priorityFilter = params.priority;

  const today = new Date();
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const accessibleIds = getAccessibleServiceIds(session);
  const userIsAdmin = isAdmin(session);

  const baseWhere: any = { deletedAt: null };
  if (!userIsAdmin && accessibleIds) {
    baseWhere.serviceId = { in: accessibleIds };
  }

  if (!userIsAdmin) {
    const userConfLevel = (session?.user as any)?.confidentialityLevel as number | undefined;
    const userVisLevel = (session?.user as any)?.visibilityLevel as number | undefined;
    const accessFilters: any[] = [];
    if (userConfLevel !== undefined) {
      accessFilters.push({ confidentiality: { level: { lte: userConfLevel } } });
    }
    if (userVisLevel !== undefined) {
      accessFilters.push({
        OR: [{ visibilityId: null }, { visibility: { level: { lte: userVisLevel } } }],
      });
    }
    if (accessFilters.length > 0) {
      baseWhere.AND = accessFilters;
    }
  }

  const totalDossiers = await prisma.dossier.count({ where: baseWhere });
  const enCours = await prisma.dossier.count({ where: { ...baseWhere, status: "EN_COURS" } });
  const enAttente = await prisma.dossier.count({ where: { ...baseWhere, status: "EN_ATTENTE" } });
  const clos = await prisma.dossier.count({ where: { ...baseWhere, status: "CLOS" } });
  const nouveaux = await prisma.dossier.count({ where: { ...baseWhere, status: "NOUVEAU" } });
  const totalUsers = await prisma.user.count();
  const echeancesImminentes = await prisma.dossier.count({
    where: { ...baseWhere, deadline: { lte: nextWeek, gte: today }, status: { notIn: ["CLOS", "ANNULE", "REJETE"] } },
  });
  const echeancesDepassees = await prisma.dossier.count({
    where: { ...baseWhere, deadline: { lt: today }, status: { notIn: ["CLOS", "ANNULE", "REJETE"] } },
  });

  const stats = [
    { label: "Nouveaux dossiers", value: nouveaux, icon: FileText, color: "text-blue-600 bg-blue-50" },
    { label: "En cours", value: enCours, icon: Clock, color: "text-yellow-600 bg-yellow-50" },
    { label: "En attente", value: enAttente, icon: AlertTriangle, color: "text-orange-600 bg-orange-50" },
    { label: "Clos", value: clos, icon: CheckCircle, color: "text-green-600 bg-green-50" },
    { label: "Total dossiers", value: totalDossiers, icon: FolderOpen, color: "text-indigo-600 bg-indigo-50" },
    { label: "Échéances (7j)", value: echeancesImminentes, icon: CalendarRange, color: "text-rose-600 bg-rose-50" },
    { label: "En retard", value: echeancesDepassees, icon: AlertTriangle, color: "text-red-600 bg-red-50" },
    { label: "Utilisateurs", value: totalUsers, icon: Users, color: "text-purple-600 bg-purple-50" },
  ];

  const echeances = await prisma.dossier.findMany({
    where: { ...baseWhere, deadline: { not: null }, status: { notIn: ["CLOS", "ANNULE", "REJETE"] } },
    orderBy: { deadline: "asc" },
    take: 5,
    include: {
      creator: { select: { firstName: true, lastName: true } },
      priority: { select: { name: true, color: true } },
    },
  });

  const recentWhere: any = { ...baseWhere };
  if (statusFilter && statusFilter !== "ALL") {
    recentWhere.status = statusFilter;
  }
  if (priorityFilter && priorityFilter !== "ALL") {
    recentWhere.priorityId = priorityFilter;
  }

  const [recentDossiers, totalRecent, priorities] = await Promise.all([
    prisma.dossier.findMany({
      where: recentWhere,
      take: PAGE_SIZE,
      skip: (currentPage - 1) * PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      include: {
        creator: { select: { firstName: true, lastName: true } },
        priority: { select: { id: true, name: true, color: true } },
        service: { select: { name: true } },
      },
    }),
    prisma.dossier.count({ where: recentWhere }),
    prisma.priority.findMany({ orderBy: { level: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalRecent / PAGE_SIZE));

  const statuses = ["ALL", "NOUVEAU", "EN_COURS", "EN_ATTENTE", "CLOS", "ANNULE", "REJETE"];
  const statusLabels: Record<string, string> = {
    ALL: "Tous", NOUVEAU: "Nouveau", EN_COURS: "En cours",
    EN_ATTENTE: "En attente", CLOS: "Clos", ANNULE: "Annulé", REJETE: "Rejeté",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tableau de bord</h1>
          <p className="text-muted">Bienvenue, {session?.user?.name}</p>
        </div>
        <SearchBar />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-border p-4 flex items-center gap-4">
            <div className={`rounded-lg p-3 ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-muted">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">Dossiers récents</h2>
          <Suspense>
            <DashboardFilters
              statuses={statuses} statusLabels={statusLabels}
              priorities={priorities} currentParams={params}
            />
          </Suspense>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-6 py-3 font-medium">Référence</th>
                <th className="px-6 py-3 font-medium">Titre</th>
                <th className="px-6 py-3 font-medium">Créateur</th>
                <th className="px-6 py-3 font-medium">Service</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 font-medium">Priorité</th>
                <th className="px-6 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentDossiers.map((d) => (
                <tr key={d.id} className="border-b border-border hover:bg-zinc-50">
                  <td className="px-6 py-3 font-medium">
                    <Link href={`/dashboard/dossiers/${d.id}`} className="text-primary hover:text-primary-light">{d.reference}</Link>
                  </td>
                  <td className="px-6 py-3">
                    <Link href={`/dashboard/dossiers/${d.id}`} className="hover:text-primary">{d.title}</Link>
                  </td>
                  <td className="px-6 py-3">{d.creator.firstName} {d.creator.lastName}</td>
                  <td className="px-6 py-3">{d.service.name}</td>
                  <td className="px-6 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      d.status === "CLOS" ? "bg-green-50 text-green-600" :
                      d.status === "EN_COURS" ? "bg-yellow-50 text-yellow-600" :
                      d.status === "EN_ATTENTE" ? "bg-orange-50 text-orange-600" :
                      d.status === "NOUVEAU" ? "bg-blue-50 text-blue-600" :
                      d.status === "REJETE" ? "bg-red-50 text-red-600" :
                      "bg-zinc-50 text-zinc-600"
                    }`}>
                      {statusLabels[d.status] || d.status}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{ backgroundColor: d.priority.color + "20", color: d.priority.color }}>
                      {d.priority.name}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-muted">
                    {d.createdAt.toLocaleDateString("fr-FR")}
                  </td>
                </tr>
              ))}
              {recentDossiers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-muted">
                    Aucun dossier pour le moment
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-border flex items-center justify-between text-sm">
            <span className="text-muted">
              {totalRecent} dossier{totalRecent > 1 ? "s" : ""} au total
            </span>
            <div className="flex items-center gap-1">
              {currentPage > 1 && (
                <Link
                  href={`/dashboard?page=${currentPage - 1}${statusFilter ? `&status=${statusFilter}` : ""}${priorityFilter ? `&priority=${priorityFilter}` : ""}`}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-zinc-50"
                >
                  ← Précédent
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/dashboard?page=${p}${statusFilter ? `&status=${statusFilter}` : ""}${priorityFilter ? `&priority=${priorityFilter}` : ""}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    p === currentPage
                      ? "bg-primary text-white"
                      : "border border-border hover:bg-zinc-50"
                  }`}
                >
                  {p}
                </Link>
              ))}
              {currentPage < totalPages && (
                <Link
                  href={`/dashboard?page=${currentPage + 1}${statusFilter ? `&status=${statusFilter}` : ""}${priorityFilter ? `&priority=${priorityFilter}` : ""}`}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-zinc-50"
                >
                  Suivant →
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-rose-500" />
            Échéances à venir
            {echeancesDepassees > 0 && (
              <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                {echeancesDepassees} en retard
              </span>
            )}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-6 py-3 font-medium">Titre</th>
                <th className="px-6 py-3 font-medium">Créateur</th>
                <th className="px-6 py-3 font-medium">Échéance</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 font-medium">Priorité</th>
              </tr>
            </thead>
            <tbody>
              {echeances.map((d) => {
                const isOverdue = d.deadline && d.deadline < today;
                const isSoon = d.deadline && d.deadline >= today && d.deadline <= nextWeek;
                return (
                  <tr key={d.id} className="border-b border-border hover:bg-zinc-50">
                    <td className="px-6 py-3 font-medium">
                      <Link href={`/dashboard/dossiers/${d.id}`} className="hover:text-primary">{d.title}</Link>
                    </td>
                    <td className="px-6 py-3 text-muted">{d.creator.firstName} {d.creator.lastName}</td>
                    <td className="px-6 py-3">
                      <span className={`inline-flex items-center gap-1 font-medium ${
                        isOverdue ? "text-red-600" : isSoon ? "text-orange-600" : "text-muted"
                      }`}>
                        <AlertTriangle className="h-3 w-3" />
                        {d.deadline ? d.deadline.toLocaleDateString("fr-FR") : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        d.status === "NOUVEAU" ? "bg-blue-50 text-blue-600" :
                        d.status === "EN_COURS" ? "bg-yellow-50 text-yellow-600" :
                        d.status === "EN_ATTENTE" ? "bg-orange-50 text-orange-600" : ""
                      }`}>{d.status.replace("_", " ")}</span>
                    </td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{ backgroundColor: d.priority.color + "20", color: d.priority.color }}>
                        {d.priority.name}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {echeances.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted">
                    Aucune échéance à venir
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
