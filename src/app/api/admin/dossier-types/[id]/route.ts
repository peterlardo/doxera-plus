import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const body = await req.json();
    const { code, name, description } = body;

    const data: any = {};
    if (code !== undefined) data.code = code;
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;

    const item = await prisma.dossierType.update({ where: { id }, data });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Erreur maj type dossier:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const dossiersCount = await prisma.dossier.count({ where: { dossierTypeId: id } });
    if (dossiersCount > 0) return NextResponse.json({ error: `Type de dossier utilisé par ${dossiersCount} dossier(s)` }, { status: 409 });

    const templatesCount = await prisma.dossierTemplate.count({ where: { dossierTypeId: id } });
    if (templatesCount > 0) return NextResponse.json({ error: `Type de dossier utilisé par ${templatesCount} modèle(s)` }, { status: 409 });

    await prisma.dossierType.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur suppression type dossier:", error);
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 });
  }
}
