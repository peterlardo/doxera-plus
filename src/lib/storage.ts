import { put, del } from "@vercel/blob";
import { writeFile, readFile, mkdir, unlink } from "fs/promises";
import path from "path";

const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;

export async function storeFile(
  dossierId: string,
  fileName: string,
  file: File
): Promise<{ url: string; filePath: string }> {
  if (USE_BLOB) {
    const blob = await put(`dossiers/${dossierId}/${fileName}`, file, {
      access: "public",
      addRandomSuffix: true,
    });
    return { url: blob.url, filePath: blob.url };
  }

  const uploadsDir = path.join(process.cwd(), "uploads", dossierId);
  await mkdir(uploadsDir, { recursive: true });
  const filePath = path.join(uploadsDir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);
  return { url: `/api/documents/${fileName}`, filePath };
}

export async function deleteFile(filePath: string): Promise<void> {
  if (USE_BLOB) {
    await del(filePath);
    return;
  }
  await unlink(filePath).catch(() => {});
}

export async function getFileBlob(filePath: string): Promise<Blob> {
  const buf = await readFile(filePath);
  return new Blob([buf]);
}
