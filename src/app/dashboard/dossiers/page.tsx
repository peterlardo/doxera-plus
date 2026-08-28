import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import StatusFilter from "@/components/StatusFilter";

export default async function DossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const params = await searchParams;
  const userId = session?.user?.id;
  const statusFilter = params.status;

  const where: any = { creatorId: userId };
  if (statusFilter && statusFilter !== "TOUS") {
    where.status = statusFilter;
  }
  if (params.q) {
    where.OR = [
      { title: { contains: params.q } },
      { reference: { contains: params.q } },
    ];
  }

  const dossiers = await prisma.dossier.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      priority: { select: { name: true, color: true } },
      _count: { select: { documents: true, transmissions: true } },
    },
  });

  const statuses = ["TOUS", "NOUVEAU", "EN_COURS", "EN_ATTENTE", "CLOS", "ANNULE", "REJETE"];
  const statusLabels: Record<string, string> = {
    TOUS: "Tous", NOUVEAU: "Nouveau", EN_COURS: "En cours",
    EN_ATTENTE: "En attente", CLOS: "Clos", ANNULE: "Annulé", REJETE: "Rejeté",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mes dossiers</h1>
          <p className="text-muted">Gérez vos dossiers électroniques</p>
        </div>
        <Link
          href="/dashboard/dossiers/nouveau"
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-light transition-colors"
        >
          <Plus className="h-4 w-4" /> Nouveau dossier
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <form>
            <input name="q" defaultValue={params.q}
              className="w-full rounded-lg border border-border bg-white pl-10 pr-3 py-2 text-sm outline-none focus:border-primary-light"
              placeholder="Rechercher..." />
          </form>
        </div>
        <Suspense>
          <StatusFilter statuses={statuses} statusLabels={statusLabels} />
        </Suspense>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted bg-zinc-50">
              <th className="px-6 py-3 font-medium">Référence</th>
              <th className="px-6 py-3 font-medium">Titre</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium">Priorité</th>
              <th className="px-6 py-3 font-medium">Documents</th>
              <th className="px-6 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
              {dossiers.map((d) => (
              <tr key={d.id} className="border-b border-border hover:bg-zinc-50">
                <td className="px-6 py-3 font-medium">
                  <Link href={`/dashboard/dossiers/${d.id}`} className="text-primary hover:text-primary-light">{d.reference}</Link>
                </td>
                <td className="px-6 py-3">
                  <Link href={`/dashboard/dossiers/${d.id}`} className="hover:text-primary">{d.title}</Link>
                </td>
                <td className="px-6 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    d.status === "CLOS" ? "bg-green-50 text-green-600" :
                    d.status === "EN_COURS" ? "bg-yellow-50 text-yellow-600" :
                    d.status === "EN_ATTENTE" ? "bg-orange-50 text-orange-600" :
                    d.status === "NOUVEAU" ? "bg-blue-50 text-blue-600" :
                    d.status === "REJETE" ? "bg-red-50 text-red-600" :
                    "bg-zinc-50 text-zinc-600"
                  }`}>
                    {statusLabels[d.status]}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: d.priority.color + "20", color: d.priority.color }}>
                    {d.priority.name}
                  </span>
                </td>
                <td className="px-6 py-3 text-muted">{d._count.documents}</td>
                <td className="px-6 py-3 text-muted">{d.createdAt.toLocaleDateString("fr-FR")}</td>
              </tr>
            ))}
            {dossiers.length === 0 && (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-muted">Aucun dossier trouvé</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
