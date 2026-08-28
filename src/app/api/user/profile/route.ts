import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  try {
    const { firstName, lastName, phone } = await req.json();
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { firstName, lastName, phone },
      select: { id: true, firstName: true, lastName: true, email: true, login: true, phone: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}
