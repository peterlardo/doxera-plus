import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const services = await prisma.service.findMany({
    select: { id: true, name: true, code: true, isActive: true, division: { select: { id: true, name: true, organization: { select: { id: true, name: true, entity: { select: { id: true, name: true } } } } } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { code, name, description, divisionId } = await req.json();
    if (!code || !name || !divisionId) return NextResponse.json({ error: "Champs requis" }, { status: 400 });

    const service = await prisma.service.create({ data: { code, name, description, divisionId } });
    return NextResponse.json(service, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Erreur création" }, { status: 500 });
  }
}
