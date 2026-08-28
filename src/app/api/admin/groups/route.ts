import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const groups = await prisma.group.findMany({
    include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { name, description } = await req.json();
    if (!name) return NextResponse.json({ error: "Le nom est requis" }, { status: 400 });

    const group = await prisma.group.create({ data: { name, description } });
    return NextResponse.json(group, { status: 201 });
  } catch (error) {
    console.error("Erreur création groupe:", error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}
