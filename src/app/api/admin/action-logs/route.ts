import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "50");
  const action = url.searchParams.get("action");
  const userId = url.searchParams.get("userId");
  const dossierId = url.searchParams.get("dossierId");

  const where: any = {};
  if (action) where.action = action;
  if (userId) where.userId = userId;
  if (dossierId) where.dossierId = dossierId;

  const [logs, total] = await Promise.all([
    prisma.actionLog.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, login: true } },
        dossier: { select: { id: true, reference: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.actionLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, totalPages: Math.ceil(total / limit) });
}
