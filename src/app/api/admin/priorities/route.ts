import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const items = await prisma.priority.findMany({ orderBy: { level: "asc" } });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const body = await req.json();
    const { code, name, level, color, description } = body;
    if (!code || !name || level === undefined) return NextResponse.json({ error: "Code, nom et niveau requis" }, { status: 400 });

    const existing = await prisma.priority.findUnique({ where: { code } });
    if (existing) return NextResponse.json({ error: "Ce code existe déjà" }, { status: 409 });

    const item = await prisma.priority.create({ data: { code, name, level: parseInt(level), color: color || "#6b7280", description } });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Erreur création priorité:", error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}
