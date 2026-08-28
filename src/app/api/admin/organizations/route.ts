import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { code, name, description, entityId } = await req.json();
    if (!code || !name || !entityId) return NextResponse.json({ error: "Champs requis" }, { status: 400 });

    const org = await prisma.organization.create({ data: { code, name, description, entityId } });
    return NextResponse.json(org, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Erreur création" }, { status: 500 });
  }
}
