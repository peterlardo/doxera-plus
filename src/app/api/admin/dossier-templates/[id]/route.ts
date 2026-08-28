import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/access";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!isAdmin(session)) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  const { id } = await params;
  const template = await prisma.dossierTemplate.findUnique({
    where: { id },
    include: { steps: { orderBy: { order: "asc" } }, category: true, genre: true, dossierType: true, priority: true },
  });
  if (!template) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  return NextResponse.json(template);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  try {
    const { id } = await params;
    const body = await req.json();
    const data: any = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.description !== undefined) data.description = body.description;
    if (body.categoryId !== undefined) data.categoryId = body.categoryId;
    if (body.genreId !== undefined) data.genreId = body.genreId;
    if (body.dossierTypeId !== undefined) data.dossierTypeId = body.dossierTypeId;
    if (body.priorityId !== undefined) data.priorityId = body.priorityId;
    const template = await prisma.dossierTemplate.update({ where: { id }, data });
    return NextResponse.json(template);
  } catch (error) {
    console.error("Erreur maj modèle:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  try {
    const { id } = await params;
    await prisma.dossierTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur suppression modèle:", error);
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 });
  }
}
