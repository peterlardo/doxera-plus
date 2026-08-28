import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const users = await prisma.user.findMany({
    select: {
      id: true, login: true, email: true, firstName: true, lastName: true, phone: true,
      isActive: true, role: true, confidentialityLevel: true, visibilityLevel: true, createdAt: true,
      service: { select: { id: true, name: true, division: { select: { id: true, name: true, organization: { select: { id: true, name: true, entity: { select: { id: true, name: true } } } } } } } },
      modules: true,
      serviceAccess: { select: { serviceId: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const body = await req.json();
    const { login, email, password, firstName, lastName, phone, role, serviceId, confidentialityLevel, visibilityLevel, modules, serviceAccessIds } = body;

    if (!login || !email || !password || !firstName || !lastName || !serviceId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({ where: { OR: [{ login }, { email }] } });
    if (existing) return NextResponse.json({ error: "Login ou email déjà utilisé" }, { status: 409 });

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        login,
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phone: phone || null,
        role: role || "USER",
        serviceId,
        confidentialityLevel: confidentialityLevel || 1,
        visibilityLevel: visibilityLevel || 5,
        modules: Array.isArray(modules) ? modules : Prisma.JsonNull,
        serviceAccess: Array.isArray(serviceAccessIds) && serviceAccessIds.length > 0
          ? { create: [...new Set(serviceAccessIds.filter((sid: string) => sid !== serviceId))].map((sid: string) => ({ serviceId: sid })) }
          : undefined,
      },
    });

    return NextResponse.json({ id: user.id, login: user.login, email: user.email, firstName: user.firstName, lastName: user.lastName }, { status: 201 });
  } catch (error) {
    console.error("Erreur création user:", error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}
