import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DossierStatus } from "@prisma/client";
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
    const { action, comment, receiverId, targetServiceId, targetDivisionId } = body;

    const validActions = [
      "PRIS_EN_CHARGE", "ANNOTATION", "DEMANDE_INFOS", "REDIRECTION",
      "TRANSMIS_POUR_AVIS", "COPIE", "DELEGATION", "VALIDATION",
      "VISA", "APPROBATION", "REJET", "SUSPENSION", "ACQUITTEMENT",
      "RAPPEL", "NOTE_INTERNE", "CLASSEMENT"
    ];

    if (!validActions.includes(action)) {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const actionLabels: Record<string, string> = {
      PRIS_EN_CHARGE: "a pris en charge le dossier",
      ANNOTATION: "a ajouté une annotation",
      DEMANDE_INFOS: "a demandé des informations complémentaires",
      REDIRECTION: "a redirigé le dossier",
      TRANSMIS_POUR_AVIS: "a transmis pour avis",
      COPIE: "a mis en copie",
      DELEGATION: "a délégué le dossier",
      VALIDATION: "a validé le dossier",
      VISA: "a visé le dossier",
      APPROBATION: "a approuvé le dossier",
      REJET: "a rejeté le dossier",
      SUSPENSION: "a suspendu le traitement",
      ACQUITTEMENT: "a acquitté le dossier",
      RAPPEL: "a demandé un rappel",
      NOTE_INTERNE: "a ajouté une note interne",
      CLASSEMENT: "a classé le dossier",
    };

    const notificationMessages: Record<string, string> = {
      PRIS_EN_CHARGE: `${session.user.name} a pris en charge le dossier "${dossier.title}"`,
      ANNOTATION: `${session.user.name} a annoté le dossier "${dossier.title}"`,
      DEMANDE_INFOS: `${session.user.name} demande des informations sur le dossier "${dossier.title}"`,
      REDIRECTION: `Le dossier "${dossier.title}" a été redirigé`,
      TRANSMIS_POUR_AVIS: `${session.user.name} sollicite votre avis sur le dossier "${dossier.title}"`,
      COPIE: `Copie du dossier "${dossier.title}"`,
      DELEGATION: `Le dossier "${dossier.title}" vous a été délégué`,
      VALIDATION: `${session.user.name} a validé le dossier "${dossier.title}"`,
      VISA: `${session.user.name} a visé le dossier "${dossier.title}"`,
      APPROBATION: `${session.user.name} a approuvé le dossier "${dossier.title}"`,
      REJET: `${session.user.name} a rejeté le dossier "${dossier.title}"`,
      SUSPENSION: `Le traitement du dossier "${dossier.title}" a été suspendu`,
      ACQUITTEMENT: `${session.user.name} a acquitté réception du dossier "${dossier.title}"`,
      RAPPEL: `Rappel concernant le dossier "${dossier.title}"`,
      NOTE_INTERNE: `Note interne ajoutée au dossier "${dossier.title}"`,
      CLASSEMENT: `Le dossier "${dossier.title}" a été classé`,
    };

    await prisma.actionLog.create({
      data: {
        action,
        description: `${actionLabels[action]}${comment ? ` : ${comment}` : ""}`,
        dossierId: id,
        userId: session.user.id,
      },
    });

    const statusMap: Record<string, DossierStatus | null> = {
      PRIS_EN_CHARGE: dossier.status === "NOUVEAU" ? DossierStatus.EN_COURS : null,
      DEMANDE_INFOS: DossierStatus.EN_ATTENTE,
      VALIDATION: DossierStatus.CLOS,
      APPROBATION: dossier.status === "NOUVEAU" ? DossierStatus.EN_COURS : null,
      REJET: DossierStatus.REJETE,
      SUSPENSION: DossierStatus.EN_ATTENTE,
    };

    const newStatus = statusMap[action];
    if (newStatus) {
      await prisma.dossier.update({ where: { id }, data: { status: newStatus } });
    }

    let notificationUserId: string | null = null;

    if (action === "PRIS_EN_CHARGE" && dossier.creatorId !== session.user.id) {
      notificationUserId = dossier.creatorId;
    } else if ((action === "DEMANDE_INFOS" || action === "REDIRECTION") && dossier.creatorId !== session.user.id) {
      notificationUserId = dossier.creatorId;
    } else if ((action === "TRANSMIS_POUR_AVIS" || action === "DELEGATION" || action === "COPIE") && receiverId) {
      notificationUserId = receiverId;
    } else if (action === "REJET" && dossier.creatorId !== session.user.id) {
      notificationUserId = dossier.creatorId;
    } else if (action === "RAPPEL" && dossier.creatorId !== session.user.id) {
      notificationUserId = dossier.creatorId;
    } else if (action === "ACQUITTEMENT" && dossier.creatorId !== session.user.id) {
      notificationUserId = dossier.creatorId;
    }

    if (notificationUserId) {
      await prisma.notification.create({
        data: {
          type: action,
          title: actionLabels[action].charAt(0).toUpperCase() + actionLabels[action].slice(1),
          message: notificationMessages[action] || "",
          dossierId: id,
          userId: notificationUserId,
        },
      });
    }

    return NextResponse.json({ success: true, action }, { status: 201 });
  } catch (error) {
    console.error("Erreur action:", error);
    return NextResponse.json({ error: "Erreur lors de l'action" }, { status: 500 });
  }
}
