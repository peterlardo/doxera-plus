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
    const { level, name, description, color } = body;

    const data: any = {};
    if (level !== undefined) data.level = parseInt(level);
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (color !== undefined) data.color = color;

    const item = await prisma.confidentialityLevel.update({ where: { id }, data });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Erreur maj niveau confidentialité:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const dossiersCount = await prisma.dossier.count({ where: { confidentialityId: id } });
    if (dossiersCount > 0) return NextResponse.json({ error: `Niveau de confidentialité utilisé par ${dossiersCount} dossier(s)` }, { status: 409 });

    await prisma.confidentialityLevel.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur suppression niveau confidentialité:", error);
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 });
  }
}
