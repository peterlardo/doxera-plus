import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadDocumentToDossier, validateDocumentFile } from "@/lib/document-upload";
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
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const description = formData.get("description") as string | null;

    if (!file) return NextResponse.json({ error: "Fichier requis" }, { status: 400 });

    const validationError = validateDocumentFile(file);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

    const document = await uploadDocumentToDossier({
      dossierId: id,
      file,
      description,
      uploadedById: session.user.id,
    });

    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    console.error("Erreur upload document:", error);
    return NextResponse.json({ error: "Erreur lors de l'upload" }, { status: 500 });
  }
}
