import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule, canAccessDossier } from "@/lib/access";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const existing = await prisma.dossier.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, existing)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const body = await req.json();
    const { status, comment } = body;

    const validStatuses = ["NOUVEAU", "EN_COURS", "EN_ATTENTE", "CLOS", "ANNULE", "REJETE"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const dossier = await prisma.dossier.update({
      where: { id },
      data: {
        status,
        ...(status === "CLOS" || status === "ANNULE" || status === "REJETE" ? { closureComment: comment } : {}),
      },
    });

    await prisma.actionLog.create({
      data: {
        action: "STATUT_UPDATE",
        description: `Statut mis à jour : ${status}${comment ? ` - ${comment}` : ""}`,
        dossierId: id,
        userId: session.user.id,
      },
    });

    if (status === "EN_COURS" && dossier.creatorId !== session.user.id) {
      await prisma.notification.create({
        data: {
          type: "PRISE_EN_CHARGE",
          title: "Dossier pris en charge",
          message: `${session.user.name} a commencé à traiter le dossier "${dossier.title}"`,
          dossierId: id,
          userId: dossier.creatorId,
        },
      });
    }

    return NextResponse.json(dossier);
  } catch (error) {
    console.error("Erreur mise à jour statut:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}
