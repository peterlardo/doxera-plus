import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const items = await prisma.confidentialityLevel.findMany({ orderBy: { level: "asc" } });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const body = await req.json();
    const { level, name, description, color } = body;
    if (level === undefined || !name) return NextResponse.json({ error: "Niveau et nom requis" }, { status: 400 });

    const existing = await prisma.confidentialityLevel.findUnique({ where: { level: parseInt(level) } });
    if (existing) return NextResponse.json({ error: "Ce niveau existe déjà" }, { status: 409 });

    const item = await prisma.confidentialityLevel.create({ data: { level: parseInt(level), name, description, color: color || "#6b7280" } });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Erreur création niveau confidentialité:", error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}
