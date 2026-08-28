import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canAccessDossier, hasModule } from "@/lib/access";
import { uploadDocumentToDossier, validateDocumentFile } from "@/lib/document-upload";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "acquisition")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const formData = await req.formData();
    const dossierId = formData.get("dossierId");
    const file = formData.get("file");
    const descriptionValue = formData.get("description");

    if (typeof dossierId !== "string" || !dossierId) {
      return NextResponse.json({ error: "Dossier cible requis" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Fichier requis" }, { status: 400 });
    }

    const validationError = validateDocumentFile(file);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

    const dossier = await prisma.dossier.findUnique({
      where: { id: dossierId },
      select: {
        id: true,
        deletedAt: true,
        archivedAt: true,
        serviceId: true,
        creatorId: true,
        confidentiality: { select: { level: true } },
        visibility: { select: { level: true } },
      },
    });

    if (!dossier || dossier.deletedAt || dossier.archivedAt) {
      return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    }
    if (!canAccessDossier(session, dossier)) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const description = typeof descriptionValue === "string" && descriptionValue.trim()
      ? descriptionValue.trim()
      : null;

    const document = await uploadDocumentToDossier({
      dossierId,
      file,
      description,
      uploadedById: session.user.id,
      actionDescription: `Document acquis : ${file.name}`,
    });

    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    console.error("Erreur acquisition document:", error);
    return NextResponse.json({ error: "Erreur lors de l'import" }, { status: 500 });
  }
}
