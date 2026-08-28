import { prisma } from "@/lib/prisma";
import { DossierStatus, Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAccessibleServiceIds, isAdmin } from "@/lib/access";
import { getGedDestinationByKey } from "@/lib/ged-destinations";
import { Search } from "lucide-react";

const rechercheDestination = getGedDestinationByKey("recherche");

export default async function RecherchePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; categoryId?: string; serviceId?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const params = await searchParams;

  const accessibleIds = getAccessibleServiceIds(session);
  const userIsAdmin = isAdmin(session);
  const where: Prisma.DossierWhereInput = { deletedAt: null };
  const andFilters: Prisma.DossierWhereInput[] = [];

  if (!userIsAdmin && accessibleIds) {
    where.OR = [{ creatorId: session?.user?.id }, { serviceId: { in: accessibleIds } }];
  }

  if (!userIsAdmin) {
    const userConfLevel = session?.user.confidentialityLevel;
    const userVisLevel = session?.user.visibilityLevel;
    if (userConfLevel !== undefined) {
      andFilters.push({ confidentiality: { level: { lte: userConfLevel } } });
    }
    if (userVisLevel !== undefined) {
      andFilters.push({
        OR: [{ visibilityId: null }, { visibility: { level: { lte: userVisLevel } } }],
      });
    }
  }

  if (params.q) {
    andFilters.push({
      OR: [
        { title: { contains: params.q } },
        { reference: { contains: params.q } },
      ],
    });
  }
  if (andFilters.length > 0) where.AND = andFilters;
  if (params.status && params.status !== "TOUS" && Object.values(DossierStatus).includes(params.status as DossierStatus)) {
    where.status = params.status as DossierStatus;
  }
  if (params.categoryId) where.categoryId = params.categoryId;
  if (params.serviceId) where.serviceId = params.serviceId;

  const dossiers = params.q || params.status || params.categoryId || params.serviceId
    ? await prisma.dossier.findMany({
        where,
        include: {
          priority: true,
          creator: { select: { firstName: true, lastName: true } },
          service: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recherche</h1>
        <p className="text-muted">{rechercheDestination?.description}</p>
      </div>

      <form className="bg-white rounded-xl border border-border p-4">
        <div className="grid grid-cols-4 gap-3">
          <div className="col-span-2">
            <input name="q" defaultValue={params.q}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light"
              placeholder="Titre, référence..." />
          </div>
          <select name="status" defaultValue={params.status || ""}
            className="rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light">
            <option value="">Tous les statuts</option>
            <option value="NOUVEAU">Nouveau</option>
            <option value="EN_COURS">En cours</option>
            <option value="EN_ATTENTE">En attente</option>
            <option value="CLOS">Clos</option>
          </select>
          <button type="submit"
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-light transition-colors">
            <Search className="h-4 w-4" /> Rechercher
          </button>
        </div>
      </form>

      {dossiers.length > 0 && (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted bg-zinc-50">
                <th className="px-6 py-3 font-medium">Référence</th>
                <th className="px-6 py-3 font-medium">Titre</th>
                <th className="px-6 py-3 font-medium">Service</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 font-medium">Créateur</th>
                <th className="px-6 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map((d) => (
                <tr key={d.id} className="border-b border-border hover:bg-zinc-50">
                  <td className="px-6 py-3 font-medium">{d.reference}</td>
                  <td className="px-6 py-3">{d.title}</td>
                  <td className="px-6 py-3">{d.service.name}</td>
                  <td className="px-6 py-3">{d.status}</td>
                  <td className="px-6 py-3">{d.creator.firstName} {d.creator.lastName}</td>
                  <td className="px-6 py-3 text-muted">{d.createdAt.toLocaleDateString("fr-FR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dossiers.length === 0 && (params.q || params.status) && (
        <div className="text-center py-12 text-muted">Aucun résultat trouvé</div>
      )}
    </div>
  );
}
