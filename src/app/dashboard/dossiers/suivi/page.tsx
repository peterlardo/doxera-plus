import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Activity, Search } from "lucide-react";
import Link from "next/link";
import SuiviFilters from "@/components/SuiviFilters";

export default async function SuiviPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; priority?: string; category?: string; genre?: string; q?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const params = await searchParams;
  const userId = session?.user?.id;

  const where: any = { creatorId: userId, status: { notIn: ["CLOS", "ANNULE"] } };

  if (params.status && params.status !== "TOUS") {
    where.status = params.status;
  }
  if (params.priority && params.priority !== "ALL") {
    where.priorityId = params.priority;
  }
  if (params.category && params.category !== "ALL") {
    where.categoryId = params.category;
  }
  if (params.genre && params.genre !== "ALL") {
    where.genreId = params.genre;
  }
  if (params.q) {
    where.OR = [
      { title: { contains: params.q } },
      { reference: { contains: params.q } },
    ];
  }

  const [dossiers, priorities, categories, genres] = await Promise.all([
    prisma.dossier.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        priority: { select: { id: true, name: true, color: true } },
        category: { select: { id: true, name: true } },
        genre: { select: { id: true, name: true } },
        transmissions: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: { receiver: { select: { firstName: true, lastName: true } } },
        },
      },
    }),
    prisma.priority.findMany({ orderBy: { level: "asc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
  ]);

  const statuses = ["TOUS", "NOUVEAU", "EN_COURS", "EN_ATTENTE"];
  const statusLabels: Record<string, string> = {
    TOUS: "Tous", NOUVEAU: "Nouveau", EN_COURS: "En cours", EN_ATTENTE: "En attente",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dossiers en traitement</h1>
        <p className="text-muted">Suivez l&apos;évolution de vos dossiers</p>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <form>
            <input name="q" defaultValue={params.q || ""}
              className="w-full rounded-lg border border-border bg-white pl-10 pr-3 py-2 text-sm outline-none focus:border-primary-light"
              placeholder="Rechercher..." />
          </form>
        </div>
        <Suspense>
          <SuiviFilters
            statuses={statuses} statusLabels={statusLabels}
            priorities={priorities} categories={categories} genres={genres}
            currentParams={params}
          />
        </Suspense>
      </div>

      <div className="grid gap-4">
        {dossiers.map((d) => {
          const lastTransmission = d.transmissions[0];
          return (
            <div key={d.id} className="bg-white rounded-xl border border-border p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted font-mono">{d.reference}</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-zinc-50 text-zinc-600">
                    {d.category.name}
                  </span>
                  <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-zinc-50 text-zinc-600">
                    {d.genre.name}
                  </span>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    d.status === "EN_COURS" ? "bg-yellow-50 text-yellow-600" :
                    d.status === "EN_ATTENTE" ? "bg-orange-50 text-orange-600" :
                    "bg-blue-50 text-blue-600"
                  }`}>{d.status.replace("_", " ")}</span>
                </div>
              </div>
              <Link href={`/dashboard/dossiers/${d.id}`}>
                <h3 className="font-medium mb-1 hover:text-primary transition-colors">{d.title}</h3>
              </Link>
              <div className="flex items-center gap-4 text-xs text-muted">
                <span className="inline-flex rounded-full px-2 py-0.5 font-medium"
                  style={{ backgroundColor: d.priority.color + "20", color: d.priority.color }}>
                  {d.priority.name}
                </span>
                {lastTransmission && (
                  <span>Dernier traitement: {lastTransmission.receiver?.firstName} {lastTransmission.receiver?.lastName}</span>
                )}
                <span>Mis à jour: {d.updatedAt.toLocaleDateString("fr-FR")}</span>
              </div>
            </div>
          );
        })}
        {dossiers.length === 0 && (
          <div className="bg-white rounded-xl border border-border p-12 text-center text-muted">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            Aucun dossier en cours de traitement
          </div>
        )}
      </div>
    </div>
  );
}
