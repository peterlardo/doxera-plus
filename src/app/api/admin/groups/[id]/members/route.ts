import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "userId requis" }, { status: 400 });

    const member = await prisma.groupMember.create({
      data: { groupId: id, userId },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });

    return NextResponse.json(member, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Cet utilisateur est déjà membre du groupe" }, { status: 409 });
    }
    console.error("Erreur ajout membre:", error);
    return NextResponse.json({ error: "Erreur lors de l'ajout" }, { status: 500 });
  }
}
