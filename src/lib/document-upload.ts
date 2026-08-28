import { prisma } from "@/lib/prisma";
import { storeFile } from "@/lib/storage";
import { ALLOWED_DOCUMENT_TYPES, MAX_DOCUMENT_FILE_SIZE } from "@/lib/document-types";

export function validateDocumentFile(file: File) {
  if (file.size > MAX_DOCUMENT_FILE_SIZE) {
    return "Fichier trop volumineux (max 50 Mo)";
  }

  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
    return "Type de fichier non autorisé";
  }

  return null;
}

export async function uploadDocumentToDossier({
  dossierId,
  file,
  description,
  uploadedById,
  actionDescription = `Document ajouté : ${file.name}`,
}: {
  dossierId: string;
  file: File;
  description: string | null;
  uploadedById: string;
  actionDescription?: string;
}) {
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = `${Date.now()}-${sanitizedName}`;

  const { url, filePath } = await storeFile(dossierId, uniqueName, file);

  const document = await prisma.document.create({
    data: {
      fileName: uniqueName,
      originalName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      filePath,
      description,
      dossierId,
      uploadedById,
    },
  });

  await prisma.actionLog.create({
    data: {
      action: "DOCUMENT_AJOUTE",
      description: actionDescription,
      dossierId,
      userId: uploadedById,
    },
  });

  return { ...document, url };
}
