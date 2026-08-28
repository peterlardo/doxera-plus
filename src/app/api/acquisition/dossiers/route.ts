import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAccessibleServiceIds, hasModule, isAdmin } from "@/lib/access";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "acquisition")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const where: Prisma.DossierWhereInput = {
    deletedAt: null,
    archivedAt: null,
  };

  if (!isAdmin(session)) {
    const accessibleIds = getAccessibleServiceIds(session);
    if (accessibleIds === null) {
      where.creatorId = session.user.id;
    } else {
      where.OR = [{ creatorId: session.user.id }, { serviceId: { in: accessibleIds } }];
    }

    const accessFilters: Prisma.DossierWhereInput[] = [];
    const userConfLevel = session.user.confidentialityLevel;
    const userVisLevel = session.user.visibilityLevel;

    if (userConfLevel !== undefined) {
      accessFilters.push({ confidentiality: { level: { lte: userConfLevel } } });
    }
    if (userVisLevel !== undefined) {
      accessFilters.push({
        OR: [{ visibilityId: null }, { visibility: { level: { lte: userVisLevel } } }],
      });
    }
    if (accessFilters.length > 0) where.AND = accessFilters;
  }

  const dossiers = await prisma.dossier.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      reference: true,
      title: true,
      status: true,
      createdAt: true,
      service: { select: { name: true } },
      _count: { select: { documents: true } },
    },
  });

  return NextResponse.json(dossiers);
}
