import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user || (session.user as { role?: string }).role !== "ADMIN") {
    return NextResponse.json({ error: "Accès administrateur requis" }, { status: 403 });
  }

  const [
    entities,
    organizations,
    divisions,
    services,
    users,
    categories,
    genres,
    dossierTypes,
    priorities,
    confidentialityLevels,
    visibilityLevels,
    personRoles,
    groups,
    groupMembers,
    dossierTemplates,
    dossierTemplateSteps,
    dossiers,
    dossierPersons,
    documents,
    transmissions,
    actionLogs,
    notifications,
    dossierWorkflows,
    dossierWorkflowSteps,
  ] = await Promise.all([
    prisma.entity.findMany(),
    prisma.organization.findMany(),
    prisma.division.findMany(),
    prisma.service.findMany(),
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        login: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        role: true,
        profile: true,
        confidentialityLevel: true,
        visibilityLevel: true,
        createdAt: true,
        updatedAt: true,
        serviceId: true,
      },
    }),
    prisma.category.findMany(),
    prisma.genre.findMany(),
    prisma.dossierType.findMany(),
    prisma.priority.findMany(),
    prisma.confidentialityLevel.findMany(),
    prisma.visibilityLevel.findMany(),
    prisma.personRole.findMany(),
    prisma.group.findMany(),
    prisma.groupMember.findMany(),
    prisma.dossierTemplate.findMany(),
    prisma.dossierTemplateStep.findMany(),
    prisma.dossier.findMany(),
    prisma.dossierPerson.findMany(),
    prisma.document.findMany(),
    prisma.transmission.findMany(),
    prisma.actionLog.findMany(),
    prisma.notification.findMany(),
    prisma.dossierWorkflow.findMany(),
    prisma.dossierWorkflowStep.findMany(),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    source: "lisa-ged",
    note: "Password hashes, sessions, accounts and verification tokens are intentionally excluded.",
    data: {
      entities,
      organizations,
      divisions,
      services,
      users,
      categories,
      genres,
      dossierTypes,
      priorities,
      confidentialityLevels,
      visibilityLevels,
      personRoles,
      groups,
      groupMembers,
      dossierTemplates,
      dossierTemplateSteps,
      dossiers,
      dossierPersons,
      documents,
      transmissions,
      actionLogs,
      notifications,
      dossierWorkflows,
      dossierWorkflowSteps,
    },
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="doxera-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
