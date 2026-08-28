import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Début du seed...");

  const password = await bcrypt.hash("admin123", 10);

  const entity = await prisma.entity.create({
    data: { code: "ENT-001", name: "État Central", description: "Entité principale" },
  });

  const org = await prisma.organization.create({
    data: { code: "ORG-001", name: "Administration Centrale", description: "Organisation principale", entityId: entity.id },
  });

  const div = await prisma.division.create({
    data: { code: "DIV-001", name: "Division des Services Généraux", description: "Division principale", organizationId: org.id },
  });

  const div2 = await prisma.division.create({
    data: { code: "DIV-002", name: "Division des Ressources Humaines", description: "RH", organizationId: org.id },
  });

  const service1 = await prisma.service.create({
    data: { code: "SVC-001", name: "Service Courrier", description: "Gestion du courrier", divisionId: div.id },
  });

  const service2 = await prisma.service.create({
    data: { code: "SVC-002", name: "Service Finances", description: "Gestion financière", divisionId: div.id },
  });

  const service3 = await prisma.service.create({
    data: { code: "SVC-003", name: "Service RH", description: "Ressources humaines", divisionId: div2.id },
  });

  const admin = await prisma.user.create({
    data: {
      email: "admin@lisa.ged",
      login: "admin",
      password,
      firstName: "Admin",
      lastName: "Système",
      role: "ADMIN",
      serviceId: service1.id,
      confidentialityLevel: 9,
      visibilityLevel: 9,
    },
  });

  const user1 = await prisma.user.create({
    data: {
      email: "jean.dupont@lisa.ged",
      login: "jdupont",
      password,
      firstName: "Jean",
      lastName: "Dupont",
      role: "USER",
      serviceId: service1.id,
      confidentialityLevel: 5,
      visibilityLevel: 5,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: "marie.martin@lisa.ged",
      login: "mmartin",
      password,
      firstName: "Marie",
      lastName: "Martin",
      role: "SUPERVISOR",
      serviceId: service2.id,
      confidentialityLevel: 7,
      visibilityLevel: 7,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      email: "pierre.durand@lisa.ged",
      login: "pdurand",
      password,
      firstName: "Pierre",
      lastName: "Durand",
      role: "USER",
      serviceId: service3.id,
      confidentialityLevel: 5,
      visibilityLevel: 5,
    },
  });

  await prisma.category.createMany({
    data: [
      { code: "ADM", name: "Administratif", description: "Documents administratifs" },
      { code: "FIN", name: "Financier", description: "Documents financiers" },
      { code: "JUR", name: "Juridique", description: "Documents juridiques" },
      { code: "TEC", name: "Technique", description: "Documents techniques" },
      { code: "RH", name: "Ressources Humaines", description: "Documents RH" },
    ],
  });

  await prisma.genre.createMany({
    data: [
      { code: "COUR", name: "Courrier", description: "Courrier entrant/sortant" },
      { code: "RAPP", name: "Rapport", description: "Rapports et comptes rendus" },
      { code: "CONT", name: "Contrat", description: "Contrats et conventions" },
      { code: "FACT", name: "Facture", description: "Factures et notes de frais" },
      { code: "NOTE", name: "Note", description: "Notes et circulaires" },
    ],
  });

  await prisma.dossierType.createMany({
    data: [
      { code: "SIMPLE", name: "Simple", description: "Dossier standard" },
      { code: "URGENT", name: "Urgent", description: "Traitement prioritaire" },
      { code: "CONF", name: "Confidentiel", description: "Dossier à accès restreint" },
    ],
  });

  await prisma.priority.createMany({
    data: [
      { code: "FAIBLE", name: "Faible", level: 1, color: "#6b7280" },
      { code: "NORMALE", name: "Normale", level: 2, color: "#3b82f6" },
      { code: "HAUTE", name: "Haute", level: 3, color: "#f59e0b" },
      { code: "URGENTE", name: "Urgente", level: 4, color: "#ef4444" },
      { code: "CRITIQUE", name: "Critique", level: 5, color: "#dc2626" },
    ],
  });

  await prisma.confidentialityLevel.createMany({
    data: [
      { level: 1, name: "Public", description: "Information publique", color: "#22c55e" },
      { level: 2, name: "Interne", description: "Usage interne", color: "#3b82f6" },
      { level: 3, name: "Restreint", description: "Accès restreint", color: "#f59e0b" },
      { level: 4, name: "Confidentiel", description: "Information confidentielle", color: "#ef4444" },
      { level: 5, name: "Secret", description: "Information sensible", color: "#dc2626" },
    ],
  });

  await prisma.visibilityLevel.createMany({
    data: [
      { level: 1, name: "Moi uniquement" },
      { level: 2, name: "Mon service" },
      { level: 3, name: "Ma division" },
      { level: 4, name: "Mon organisation" },
      { level: 5, name: "Mon entité" },
    ],
  });

  await prisma.personRole.createMany({
    data: [
      { code: "PROP", name: "Propriétaire", description: "Propriétaire du dossier" },
      { code: "RED", name: "Rédacteur", description: "Peut modifier le dossier" },
      { code: "LECT", name: "Lecteur", description: "Peut consulter le dossier" },
      { code: "VALID", name: "Validateur", description: "Peut valider le dossier" },
    ],
  });

  console.log("✅ Seed terminé avec succès !");
  console.log("   👤 Comptes créés :");
  console.log("   admin / admin123 (Administrateur)");
  console.log("   jdupont / admin123 (Utilisateur)");
  console.log("   mmartin / admin123 (Superviseur)");
  console.log("   pdurand / admin123 (Utilisateur)");
}

main()
  .catch((e) => {
    console.error("❌ Erreur seed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
