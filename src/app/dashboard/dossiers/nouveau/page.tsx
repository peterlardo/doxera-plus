import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DossierForm from "./DossierForm";

export default async function NouveauDossierPage() {
  const session = await getServerSession(authOptions);

  const [categories, genres, types, priorities, confidentialites, services] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true } }),
    prisma.genre.findMany({ where: { isActive: true } }),
    prisma.dossierType.findMany({ where: { isActive: true } }),
    prisma.priority.findMany({ where: { isActive: true }, orderBy: { level: "asc" } }),
    prisma.confidentialityLevel.findMany({ where: { isActive: true }, orderBy: { level: "asc" } }),
    prisma.service.findMany({
      where: { isActive: true },
      include: { division: { include: { organization: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Nouveau dossier</h1>
        <p className="text-muted">Créez un dossier électronique</p>
      </div>

      <Suspense fallback={<div className="bg-white rounded-xl border border-border p-6 text-center text-muted text-sm">Chargement...</div>}>
        <DossierForm
          categories={categories}
          genres={genres}
          types={types}
          priorities={priorities}
          confidentialites={confidentialites}
          services={services}
          userId={session?.user?.id!}
          userServiceId={session?.user?.serviceId!}
        />
      </Suspense>
    </div>
  );
}
