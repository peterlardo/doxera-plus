import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const body = await req.json();
    const { login, email, password, firstName, lastName, phone, role, serviceId, confidentialityLevel, visibilityLevel, isActive, modules, serviceAccessIds } = body;

    const data: any = {};
    if (login) data.login = login;
    if (email) data.email = email;
    if (firstName) data.firstName = firstName;
    if (lastName) data.lastName = lastName;
    if (phone !== undefined) data.phone = phone;
    if (role) data.role = role;
    if (serviceId) data.serviceId = serviceId;
    if (confidentialityLevel) data.confidentialityLevel = confidentialityLevel;
    if (visibilityLevel) data.visibilityLevel = visibilityLevel;
    if (isActive !== undefined) data.isActive = isActive;
    if (modules !== undefined) data.modules = Array.isArray(modules) ? modules : Prisma.JsonNull;
    if (password && password.length >= 6) {
      data.password = await bcrypt.hash(password, 12);
    }

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id }, data });
      if (serviceAccessIds !== undefined) {
        const ids: string[] = Array.isArray(serviceAccessIds)
          ? [...new Set((serviceAccessIds as string[]).filter((sid) => sid !== serviceId))]
          : [];
        await tx.userServiceAccess.deleteMany({ where: { userId: id } });
        if (ids.length > 0) {
          await tx.userServiceAccess.createMany({ data: ids.map((sid) => ({ userId: id, serviceId: sid })) });
        }
      }
      return updated;
    });

    return NextResponse.json({ id: user.id, login: user.login, email: user.email, firstName: user.firstName, lastName: user.lastName, isActive: user.isActive });
  } catch (error) {
    console.error("Erreur maj user:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  try {
    const { id } = await params;
    const user = await prisma.user.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ id: user.id, isActive: false });
  } catch (error) {
    return NextResponse.json({ error: "Erreur lors de la désactivation" }, { status: 500 });
  }
}
