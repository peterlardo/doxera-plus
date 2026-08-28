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

  const dossier = await prisma.dossier.findUnique({
    where: { id },
    include: {
      category: { select: { name: true } },
      genre: { select: { name: true } },
      dossierType: { select: { name: true } },
      priority: { select: { name: true, color: true } },
      confidentiality: { select: { name: true, level: true } },
      visibility: { select: { name: true, level: true } },
      service: { select: { name: true } },
      creator: { select: { firstName: true, lastName: true } },
      documents: {
        orderBy: { createdAt: "desc" },
        include: { uploadedBy: { select: { firstName: true, lastName: true } } },
      },
      transmissions: {
        orderBy: { createdAt: "desc" },
        include: {
          sender: { select: { firstName: true, lastName: true } },
          receiver: { select: { firstName: true, lastName: true, service: { select: { name: true } } } },
          targetService: { select: { name: true } },
        },
      },
      actionLogs: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { firstName: true, lastName: true } } },
      },
      persons: {
        include: {
          user: { select: { firstName: true, lastName: true, service: { select: { name: true } } } },
          role: { select: { name: true } },
        },
      },
    },
  });

  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  return NextResponse.json(dossier);
}
