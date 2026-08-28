import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule, canAccessDossier } from "@/lib/access";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const dossier = await prisma.dossier.findUnique({ where: { id } });
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const body = await req.json();
    const { receiverId, targetServiceId, targetDivisionId, comment, priority, deadline } = body;

    if (!receiverId && !targetServiceId && !targetDivisionId) {
      return NextResponse.json({ error: "Destinataire requis" }, { status: 400 });
    }

    const transmission = await prisma.transmission.create({
      data: {
        dossierId: id,
        senderId: session.user.id,
        receiverId: receiverId || null,
        targetServiceId: targetServiceId || null,
        targetDivisionId: targetDivisionId || null,
        comment: comment || null,
        priority: priority || "NORMALE",
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    if (dossier.status === "NOUVEAU") {
      await prisma.dossier.update({
        where: { id },
        data: { status: "EN_COURS" },
      });
    }

    const receiverName = receiverId
      ? (await prisma.user.findUnique({ where: { id: receiverId }, select: { firstName: true, lastName: true } }))
      : null;

    await prisma.actionLog.create({
      data: {
        action: "TRANSMISSION",
        description: `Dossier transmis à ${receiverName ? `${receiverName.firstName} ${receiverName.lastName}` : targetServiceId ? "un service" : "une division"}`,
        dossierId: id,
        userId: session.user.id,
      },
    });

    if (receiverId) {
      await prisma.notification.create({
        data: {
          type: "TRANSMISSION",
          title: "Nouveau dossier reçu",
          message: `${session.user.name} vous a transmis le dossier "${dossier.title}"`,
          dossierId: id,
          userId: receiverId,
        },
      });
    }

    return NextResponse.json(transmission, { status: 201 });
  } catch (error) {
    console.error("Erreur transmission:", error);
    return NextResponse.json({ error: "Erreur lors de la transmission" }, { status: 500 });
  }
}
