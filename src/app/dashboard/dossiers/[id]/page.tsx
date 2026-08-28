import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import DossierDetailClient from "./DossierDetailClient";

export default async function DossierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return notFound();

  const { id } = await params;

  const dossier = await prisma.dossier.findUnique({
    where: { id, deletedAt: null },
    include: {
      category: { select: { name: true } },
      genre: { select: { name: true } },
      dossierType: { select: { name: true } },
      priority: { select: { name: true, color: true } },
      confidentiality: { select: { name: true, level: true } },
      service: { select: { name: true } },
      creator: { select: { firstName: true, lastName: true } },
      documents: {
        orderBy: { createdAt: "desc" },
        include: { uploadedBy: { select: { firstName: true, lastName: true } } },
      },
      transmissions: {
        orderBy: { createdAt: "desc" },
        include: {
          sender: { select: { firstName: true, lastName: true } },
          receiver: { select: { firstName: true, lastName: true, service: { select: { name: true } } } },
          targetService: { select: { name: true } },
          targetDivision: { select: { name: true } },
        },
      },
      actionLogs: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { firstName: true, lastName: true } } },
      },
      persons: {
        include: {
          user: { select: { firstName: true, lastName: true, service: { select: { name: true } } } },
          role: { select: { name: true } },
        },
      },
    },
  });

  if (!dossier) return notFound();

  const services = await prisma.service.findMany({
    where: { isActive: true },
    include: { division: { include: { organization: true } } },
    orderBy: { name: "asc" },
  });

  const users = await prisma.user.findMany({
    where: { isActive: true, id: { not: session.user.id } },
    include: { service: { select: { name: true } } },
    orderBy: { lastName: "asc" },
  });

  const statusStyles: Record<string, string> = {
    NOUVEAU: "bg-blue-50 text-blue-600",
    EN_COURS: "bg-yellow-50 text-yellow-600",
    EN_ATTENTE: "bg-orange-50 text-orange-600",
    CLOS: "bg-green-50 text-green-600",
    ANNULE: "bg-gray-50 text-gray-500",
    REJETE: "bg-red-50 text-red-600",
  };

  return (
    <DossierDetailClient
      dossier={JSON.parse(JSON.stringify(dossier))}
      services={JSON.parse(JSON.stringify(services))}
      users={JSON.parse(JSON.stringify(users))}
      statusStyles={statusStyles}
      currentUserId={session.user.id}
    />
  );
}
