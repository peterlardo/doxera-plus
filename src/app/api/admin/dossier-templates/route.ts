import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  const templates = await prisma.dossierTemplate.findMany({
    include: { steps: { orderBy: { order: "asc" } }, category: true, genre: true, dossierType: true, priority: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(templates);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  try {
    const { name, description, categoryId, genreId, dossierTypeId, priorityId } = await req.json();
    if (!name || !categoryId || !genreId || !dossierTypeId || !priorityId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
    }
    const template = await prisma.dossierTemplate.create({
      data: { name, description, categoryId, genreId, dossierTypeId, priorityId },
    });
    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Erreur création modèle:", error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}
