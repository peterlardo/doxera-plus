import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAnyModule, getAccessibleServiceIds, isAdmin } from "@/lib/access";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!requireAnyModule(session, ["corbeille"])) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const accessibleIds = getAccessibleServiceIds(session);
  const where: any = { deletedAt: { not: null } };
  if (accessibleIds !== null) where.serviceId = { in: accessibleIds };

  const dossiers = await prisma.dossier.findMany({
    where,
    include: { creator: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { deletedAt: "desc" },
  });

  return NextResponse.json(dossiers);
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!requireAnyModule(session, ["corbeille"])) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: "ID requis" }, { status: 400 });

    const dossier = await prisma.dossier.findUnique({ where: { id }, select: { deletedAt: true, serviceId: true } });
    if (!dossier) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    if (!dossier.deletedAt) return NextResponse.json({ error: "Le dossier n'est pas dans la corbeille" }, { status: 400 });

    if (!isAdmin(session)) {
      const accessibleIds = getAccessibleServiceIds(session);
      if (accessibleIds && !accessibleIds.includes(dossier.serviceId)) {
        return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
      }
    }

    await prisma.document.deleteMany({ where: { dossierId: id } });
    await prisma.transmission.deleteMany({ where: { dossierId: id } });
    await prisma.dossierPerson.deleteMany({ where: { dossierId: id } });
    await prisma.actionLog.deleteMany({ where: { dossierId: id } });
    await prisma.notification.deleteMany({ where: { dossierId: id } });
    await prisma.dossier.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur suppression définitive:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
