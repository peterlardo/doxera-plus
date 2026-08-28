import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; userId: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id, userId } = await params;

    await prisma.groupMember.deleteMany({
      where: { groupId: id, userId },
    });

    return NextResponse.json({ message: "Membre retiré" });
  } catch {
    return NextResponse.json({ error: "Erreur lors du retrait" }, { status: 500 });
  }
}
