import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  try {
    const { id } = await params;
    const { name, description, order } = await req.json();
    if (!name || order === undefined) {
      return NextResponse.json({ error: "Nom et ordre requis" }, { status: 400 });
    }
    const step = await prisma.dossierTemplateStep.create({
      data: { name, description, order, templateId: id },
    });
    return NextResponse.json(step, { status: 201 });
  } catch (error) {
    console.error("Erreur ajout étape:", error);
    return NextResponse.json({ error: "Erreur lors de l'ajout" }, { status: 500 });
  }
}
