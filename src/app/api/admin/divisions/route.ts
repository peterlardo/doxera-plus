import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { code, name, description, organizationId } = await req.json();
    if (!code || !name || !organizationId) return NextResponse.json({ error: "Champs requis" }, { status: 400 });

    const div = await prisma.division.create({ data: { code, name, description, organizationId } });
    return NextResponse.json(div, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Erreur création" }, { status: 500 });
  }
}
