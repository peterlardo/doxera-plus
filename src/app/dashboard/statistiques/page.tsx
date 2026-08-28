import { prisma } from "@/lib/prisma";

export default async function StatistiquesPage() {
  const [nouveaux, enCours, enAttente, clos, annules, rejetes, totalUsers] = await Promise.all([
    prisma.dossier.count({ where: { status: "NOUVEAU" } }),
    prisma.dossier.count({ where: { status: "EN_COURS" } }),
    prisma.dossier.count({ where: { status: "EN_ATTENTE" } }),
    prisma.dossier.count({ where: { status: "CLOS" } }),
    prisma.dossier.count({ where: { status: "ANNULE" } }),
    prisma.dossier.count({ where: { status: "REJETE" } }),
    prisma.user.count(),
  ]);

  const overdueDossiers = await prisma.dossier.count({
    where: { deadline: { lt: new Date() }, status: { notIn: ["CLOS", "ANNULE"] } },
  });

  const stats = [
    { label: "Nouveaux", value: nouveaux, color: "bg-blue-500" },
    { label: "En cours", value: enCours, color: "bg-yellow-500" },
    { label: "En attente", value: enAttente, color: "bg-orange-500" },
    { label: "Clos", value: clos, color: "bg-green-500" },
    { label: "Annulés", value: annules, color: "bg-zinc-500" },
    { label: "Rejetés", value: rejetes, color: "bg-red-500" },
  ];

  const total = nouveaux + enCours + enAttente + clos + annules + rejetes;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Statistiques</h1>
        <p className="text-muted">Aperçu de l'activité documentaire</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-2xl font-bold">{total}</p>
          <p className="text-sm text-muted">Total dossiers</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-2xl font-bold text-red-600">{overdueDossiers}</p>
          <p className="text-sm text-muted">Dossiers en retard</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-2xl font-bold">{totalUsers}</p>
          <p className="text-sm text-muted">Utilisateurs</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-2xl font-bold">{clos}</p>
          <p className="text-sm text-muted">Dossiers clos</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="font-semibold mb-4">Répartition par statut</h2>
        <div className="space-y-3">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="flex justify-between text-sm mb-1">
                <span>{s.label}</span>
                <span className="text-muted">{s.value} ({total > 0 ? Math.round(s.value / total * 100) : 0}%)</span>
              </div>
              <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${s.color} transition-all`}
                  style={{ width: `${total > 0 ? s.value / total * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
