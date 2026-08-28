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
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  if (dossier.status !== "CLOS") return NextResponse.json({ error: "Seuls les dossiers clos peuvent être archivés" }, { status: 400 });

  await prisma.dossier.update({
    where: { id },
    data: { archivedAt: new Date() },
  });

  await prisma.actionLog.create({
    data: {
      action: "ARCHIVAGE",
      description: "a archivé le dossier",
      dossierId: id,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true });
}
