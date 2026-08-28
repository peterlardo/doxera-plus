import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasModule } from "@/lib/access";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!hasModule(session, "dossiers")) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const userId = session.user.id;

  const transmissions = await prisma.transmission.findMany({
    where: {
      receiverId: userId,
      dossier: { deletedAt: null },
    },
    orderBy: { createdAt: "desc" },
    include: {
      dossier: {
        include: {
          priority: { select: { name: true, color: true } },
          _count: { select: { documents: true } },
        },
      },
      sender: { select: { firstName: true, lastName: true } },
    },
  });

  return NextResponse.json(transmissions);
}
