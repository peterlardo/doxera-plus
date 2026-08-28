import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule, canAccessDossier } from "@/lib/access";

function escapeHtml(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  const { id } = await params;
  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "csv";

  const dossier = await prisma.dossier.findUnique({
    where: { id },
    include: {
      creator: true,
      category: true,
      genre: true,
      dossierType: true,
      priority: true,
      documents: true,
      persons: { include: { user: true, role: true } },
    },
  });
  if (!dossier || dossier.deletedAt) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (!canAccessDossier(session, dossier)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  if (format === "csv") {
    const rows = [
      ["Référence", "Titre", "Statut", "Catégorie", "Genre", "Type", "Priorité", "Créateur", "Créé le", "Description"],
      [dossier.reference, dossier.title, dossier.status, dossier.category.name, dossier.genre.name, dossier.dossierType.name, dossier.priority.name, `${dossier.creator.firstName} ${dossier.creator.lastName}`, dossier.createdAt.toISOString(), dossier.description || ""],
    ];
    dossier.documents.forEach(doc => {
      rows.push(["", `Document: ${doc.originalName}`, "", "", "", "", "", "", doc.createdAt.toISOString(), doc.description || ""]);
    });
    const csv = rows.map(r => r.map(c => `"${(c || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    return new NextResponse("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="dossier-${dossier.reference}.csv"`,
      },
    });
  }

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(dossier.reference)}</title>
<style>
body { font-family: Arial, sans-serif; margin: 2cm; }
h1 { color: #1e3a5f; font-size: 18px; border-bottom: 2px solid #1e3a5f; padding-bottom: 8px; }
table { width: 100%; border-collapse: collapse; margin: 12px 0; }
th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; font-size: 12px; }
th { background: #f0f4f8; font-weight: 600; }
.section { margin: 20px 0; }
.label { font-weight: 600; color: #555; }
</style></head><body>
<h1>${escapeHtml(dossier.reference)} — ${escapeHtml(dossier.title)}</h1>
<div class="section">
<table>
<tr><th colspan="2">Informations générales</th></tr>
<tr><td class="label">Statut</td><td>${escapeHtml(dossier.status)}</td></tr>
<tr><td class="label">Catégorie</td><td>${escapeHtml(dossier.category.name)}</td></tr>
<tr><td class="label">Genre</td><td>${escapeHtml(dossier.genre.name)}</td></tr>
<tr><td class="label">Type</td><td>${escapeHtml(dossier.dossierType.name)}</td></tr>
<tr><td class="label">Priorité</td><td>${escapeHtml(dossier.priority.name)}</td></tr>
<tr><td class="label">Créateur</td><td>${escapeHtml(dossier.creator.firstName)} ${escapeHtml(dossier.creator.lastName)}</td></tr>
<tr><td class="label">Date création</td><td>${new Date(dossier.createdAt).toLocaleDateString("fr-FR")}</td></tr>
</table>
</div>
${dossier.description ? `<div class="section"><strong>Description :</strong><p>${escapeHtml(dossier.description)}</p></div>` : ""}
<div class="section">
<h1>Pièces jointes (${dossier.documents.length})</h1>
${dossier.documents.length > 0 ? `<table><tr><th>Fichier</th><th>Taille</th><th>Date</th></tr>${dossier.documents.map(d => `<tr><td>${escapeHtml(d.originalName)}</td><td>${(d.fileSize / 1024).toFixed(1)} Ko</td><td>${new Date(d.createdAt).toLocaleDateString("fr-FR")}</td></tr>`).join("")}</table>` : "<p>Aucun document</p>"}
</div>
</body></html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="dossier-${dossier.reference}.html"`,
    },
  });
}
