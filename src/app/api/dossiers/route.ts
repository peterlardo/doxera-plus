import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule, getAccessibleServiceIds, canAccessService, isAdmin } from "@/lib/access";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (!hasModule(session, "dossiers")) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { title, description, serviceId, categoryId, genreId, dossierTypeId, priorityId, confidentialityId, visibilityId, deadline } = body;

    if (!title?.trim() || !serviceId || !categoryId || !genreId || !dossierTypeId || !priorityId || !confidentialityId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
    }

    if (!canAccessService(session, serviceId)) {
      return NextResponse.json({ error: "Service non autorisé" }, { status: 403 });
    }

    const relatedRecords = await Promise.all([
      prisma.service.findUnique({ where: { id: serviceId }, select: { id: true } }),
      prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }),
      prisma.genre.findUnique({ where: { id: genreId }, select: { id: true } }),
      prisma.dossierType.findUnique({ where: { id: dossierTypeId }, select: { id: true } }),
      prisma.priority.findUnique({ where: { id: priorityId }, select: { id: true } }),
      prisma.confidentialityLevel.findUnique({ where: { id: confidentialityId }, select: { id: true } }),
    ]);
    const missingRelatedRecord = relatedRecords.some((record) => !record);
    if (missingRelatedRecord) {
      return NextResponse.json({ error: "Une référence de classement est invalide ou n'existe plus" }, { status: 400 });
    }

    const parsedDeadline = deadline ? new Date(deadline) : null;
    if (parsedDeadline && Number.isNaN(parsedDeadline.getTime())) {
      return NextResponse.json({ error: "La date limite est invalide" }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const lastDossier = await prisma.dossier.findFirst({
      where: { reference: { startsWith: `LISA-${year}-` } },
      orderBy: { reference: "desc" },
      select: { reference: true },
    });
    const nextNum = lastDossier
      ? parseInt(lastDossier.reference.split("-")[2]) + 1
      : 1;
    const reference = `LISA-${year}-${nextNum.toString().padStart(5, "0")}`;

    const dossier = await prisma.dossier.create({
      data: {
        title: title.trim(),
        description,
        reference,
        serviceId,
        categoryId,
        genreId,
        dossierTypeId,
        priorityId,
        confidentialityId,
        visibilityId: visibilityId || null,
        creatorId: session.user.id,
        deadline: parsedDeadline,
      },
    });

    await prisma.actionLog.create({
      data: {
        action: "CREATION",
        description: "Dossier créé",
        dossierId: dossier.id,
        userId: session.user.id,
      },
    });

    return NextResponse.json(dossier, { status: 201 });
  } catch (error) {
    console.error("Erreur création dossier:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "La référence du dossier existe déjà, veuillez réessayer" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (!hasModule(session, "dossiers")) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const archived = searchParams.get("archived");

  const accessibleIds = getAccessibleServiceIds(session);
  const where: any = { deletedAt: null };
  if (accessibleIds === null) {
    where.creatorId = session.user.id;
  } else {
    where.OR = [{ creatorId: session.user.id }, { serviceId: { in: accessibleIds } }];
  }
  if (status && status !== "TOUS") where.status = status;
  if (archived === "true") {
    where.archivedAt = { not: null };
  } else {
    where.archivedAt = null;
  }

  if (!isAdmin(session)) {
    const userConfLevel = (session.user as any)?.confidentialityLevel as number | undefined;
    const userVisLevel = (session.user as any)?.visibilityLevel as number | undefined;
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
      where.AND = accessFilters;
    }
  }

  const dossiers = await prisma.dossier.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      priority: { select: { name: true, color: true } },
      _count: { select: { documents: true, transmissions: true } },
    },
  });

  return NextResponse.json(dossiers);
}
