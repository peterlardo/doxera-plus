import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFileBlob, deleteFile } from "@/lib/storage";
import { hasModule, canAccessDossier } from "@/lib/access";

const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });

  const dossier = await prisma.dossier.findUnique({ where: { id: document.dossierId }, select: { serviceId: true, creatorId: true } });
  if (!dossier || !canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  if (USE_BLOB) {
    return NextResponse.redirect(document.filePath);
  }

  try {
    const blob = await getFileBlob(document.filePath);
    return new NextResponse(blob, {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `attachment; filename="${document.originalName}"`,
        "Content-Length": String(blob.size),
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable sur le disque" }, { status: 404 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;

  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });

  const dossier = await prisma.dossier.findUnique({ where: { id: document.dossierId }, select: { serviceId: true, creatorId: true } });
  if (!dossier || !canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  await deleteFile(document.filePath);

  await prisma.document.delete({ where: { id } });

  await prisma.actionLog.create({
    data: {
      action: "DOCUMENT_SUPPRIME",
      description: `Document supprimé : ${document.originalName}`,
      dossierId: document.dossierId,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true });
}
