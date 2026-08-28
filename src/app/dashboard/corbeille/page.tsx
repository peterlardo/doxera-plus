"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, RotateCcw, FileText, X } from "lucide-react";

export default function CorbeillePage() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function loadTrash() {
    setLoading(true);
    const res = await fetch("/api/dossiers/trash");
    if (res.ok) setDossiers(await res.json());
    setLoading(false);
  }

  useEffect(() => { loadTrash(); }, []);

  async function handleRestore(id: string) {
    const res = await fetch(`/api/dossiers/${id}/restore`, { method: "POST" });
    if (res.ok) loadTrash();
  }

  async function handlePermanentDelete(id: string) {
    const res = await fetch("/api/dossiers/trash", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setConfirmDelete(null);
      loadTrash();
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trash2 className="h-6 w-6 text-red-500" /> Corbeille
          </h1>
          <p className="text-sm text-muted">Dossiers supprimés, en attente de restoration définitive</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-medium">{dossiers.length} dossier(s) dans la corbeille</h3>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted">Chargement...</div>
        ) : dossiers.length === 0 ? (
          <div className="px-4 py-12 text-center text-muted text-sm">
            <Trash2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
            La corbeille est vide
          </div>
        ) : (
          <div className="divide-y divide-border">
            {dossiers.map((d) => (
              <div key={d.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="rounded-full bg-red-50 p-2 text-red-500 shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      <span className="text-xs text-muted font-mono mr-2">{d.reference}</span>
                      {d.title}
                    </p>
                    <p className="text-xs text-muted">
                      Supprimé le {d.deletedAt ? new Date(d.deletedAt).toLocaleDateString("fr-FR") : "—"}
                      {d.creator && ` par ${d.creator.firstName} ${d.creator.lastName}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRestore(d.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-green-50 text-green-600 px-3 py-1.5 text-sm font-medium hover:bg-green-100"
                  >
                    <RotateCcw className="h-4 w-4" /> Restaurer
                  </button>
                  {confirmDelete === d.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handlePermanentDelete(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 text-white px-3 py-1.5 text-sm font-medium hover:bg-red-700"
                      >
                        Confirmer
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 text-zinc-600 px-2 py-1.5 text-sm font-medium hover:bg-zinc-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(d.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 text-red-600 px-3 py-1.5 text-sm font-medium hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" /> Supprimer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
