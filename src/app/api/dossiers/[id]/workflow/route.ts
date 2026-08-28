import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule, canAccessDossier } from "@/lib/access";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const dossier = await prisma.dossier.findUnique({ where: { id } });
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const workflow = await prisma.dossierWorkflow.findUnique({
    where: { dossierId: id },
    include: {
      steps: { orderBy: { order: "asc" } },
    },
  });

  return NextResponse.json(workflow);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const dossier = await prisma.dossier.findUnique({ where: { id } });
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const existing = await prisma.dossierWorkflow.findUnique({ where: { dossierId: id } });
  if (existing) return NextResponse.json({ error: "Un workflow existe déjà sur ce dossier" }, { status: 409 });

  try {
    const { name, steps } = await req.json();
    if (!name || !steps || steps.length === 0) {
      return NextResponse.json({ error: "Nom et étapes requis" }, { status: 400 });
    }

    const workflow = await prisma.dossierWorkflow.create({
      data: {
        name,
        dossierId: id,
        steps: {
          create: steps.map((s: any, i: number) => ({
            order: i + 1,
            name: s.name,
            validatorId: s.validatorId || null,
            deadlineDays: s.deadlineDays || null,
          })),
        },
      },
      include: { steps: { orderBy: { order: "asc" } } },
    });

    await prisma.actionLog.create({
      data: {
        action: "WORKFLOW_START",
        description: `a démarré le circuit de validation "${name}" (${steps.length} étape(s))`,
        dossierId: id,
        userId: session.user.id,
      },
    });

    return NextResponse.json(workflow, { status: 201 });
  } catch (error) {
    console.error("Erreur workflow:", error);
    return NextResponse.json({ error: "Erreur création workflow" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const dossier = await prisma.dossier.findUnique({ where: { id } });
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { stepId, action, comment } = await req.json();
    if (!stepId || !action) return NextResponse.json({ error: "stepId et action requis" }, { status: 400 });

    const step = await prisma.dossierWorkflowStep.findUnique({
      where: { id: stepId },
      include: { workflow: true },
    });
    if (!step || step.workflow.dossierId !== id) return NextResponse.json({ error: "Étape introuvable" }, { status: 404 });

    const currentUser = session.user.id;

    if (action === "VALIDATE") {
      await prisma.dossierWorkflowStep.update({
        where: { id: stepId },
        data: {
          status: "VALIDE",
          validatedAt: new Date(),
          comment: comment || null,
          ipAddress: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1",
          validatorId: currentUser,
        },
      });

      await prisma.actionLog.create({
        data: {
          action: "VALIDEE",
          description: `a validé l'étape "${step.name}"${comment ? ` : ${comment}` : ""}`,
          dossierId: id,
          userId: currentUser,
        },
      });

      await prisma.notification.create({
        data: {
          type: "VALIDATION",
          title: "Étape validée",
          message: `${session.user.name} a validé l'étape "${step.name}"`,
          dossierId: id,
          userId: (await prisma.dossier.findUnique({ where: { id } }))!.creatorId,
        },
      });

      const remaining = await prisma.dossierWorkflowStep.findMany({
        where: { workflow: { dossierId: id }, status: { not: "VALIDE" } },
        orderBy: { order: "asc" },
      });

      if (remaining.length === 0) {
        await prisma.dossierWorkflow.update({
          where: { dossierId: id },
          data: { status: "VALIDE", completedAt: new Date() },
        });

        await prisma.dossier.update({ where: { id }, data: { status: "CLOS" } });

        await prisma.actionLog.create({
          data: {
            action: "WORKFLOW_COMPLETE",
            description: `Circuit de validation complété — dossier clôturé`,
            dossierId: id,
            userId: currentUser,
          },
        });
      } else {
        await prisma.dossierWorkflowStep.update({
          where: { id: remaining[0].id },
          data: { status: "EN_COURS" },
        });
      }
    } else if (action === "REJECT") {
      await prisma.dossierWorkflowStep.update({
        where: { id: stepId },
        data: { status: "REJETE", comment: comment || null, validatedAt: new Date(), ipAddress: req.headers.get("x-forwarded-for") || "127.0.0.1", validatorId: currentUser },
      });

      await prisma.dossierWorkflow.update({
        where: { dossierId: id },
        data: { status: "REJETE", completedAt: new Date() },
      });

      await prisma.actionLog.create({
        data: {
          action: "REJET",
          description: `a rejeté l'étape "${step.name}"${comment ? ` : ${comment}` : ""}`,
          dossierId: id,
          userId: currentUser,
        },
      });
    }

    const workflow = await prisma.dossierWorkflow.findUnique({
      where: { dossierId: id },
      include: { steps: { orderBy: { order: "asc" } } },
    });

    return NextResponse.json(workflow);
  } catch (error) {
    console.error("Erreur mise à jour workflow:", error);
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}
