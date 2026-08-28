import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const group = await prisma.group.findUnique({
    where: { id },
    include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } } },
  });

  if (!group) return NextResponse.json({ error: "Groupe introuvable" }, { status: 404 });
  return NextResponse.json(group);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const { name, description } = await req.json();
    if (!name) return NextResponse.json({ error: "Le nom est requis" }, { status: 400 });

    const group = await prisma.group.update({
      where: { id },
      data: { name, description },
    });

    return NextResponse.json(group);
  } catch {
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;

    const transmissionCount = await prisma.transmission.count({
      where: { targetGroupId: id },
    });

    if (transmissionCount > 0) {
      return NextResponse.json({ error: "Ce groupe est utilisé dans des transmissions" }, { status: 409 });
    }

    await prisma.group.delete({ where: { id } });
    return NextResponse.json({ message: "Groupe supprimé" });
  } catch {
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 });
  }
}
