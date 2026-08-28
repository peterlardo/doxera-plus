import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const entities = await prisma.entity.findMany({
    include: {
      organizations: {
        include: {
          divisions: {
            include: {
              services: { orderBy: { name: "asc" } },
            },
            orderBy: { name: "asc" },
          },
        },
        orderBy: { name: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(entities);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { code, name, description } = await req.json();
    if (!code || !name) return NextResponse.json({ error: "Code et nom requis" }, { status: 400 });

    const entity = await prisma.entity.create({ data: { code, name, description } });
    return NextResponse.json(entity, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Erreur création entité" }, { status: 500 });
  }
}
