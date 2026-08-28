"use client";

import { useEffect, useState } from "react";
import { Archive, RotateCcw, FileText } from "lucide-react";
import { getGedDestinationByKey } from "@/lib/ged-destinations";

const archiveDestination = getGedDestinationByKey("archives");

interface ArchivedDossier {
  id: string;
  reference: string;
  title: string;
  archivedAt: string | null;
  creator?: {
    firstName: string;
    lastName: string;
  } | null;
}

export default function ArchivesPage() {
  const [dossiers, setDossiers] = useState<ArchivedDossier[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchArchives() {
    const res = await fetch("/api/dossiers?archived=true");
    return res.ok ? await res.json() as ArchivedDossier[] : [];
  }

  async function loadArchives() {
    setLoading(true);
    setDossiers(await fetchArchives());
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialArchives() {
      const data = await fetchArchives();
      if (!cancelled) {
        setDossiers(data);
        setLoading(false);
      }
    }

    void loadInitialArchives();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUnarchive(id: string) {
    const res = await fetch(`/api/dossiers/${id}/unarchive`, { method: "POST" });
    if (res.ok) loadArchives();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Archive className="h-6 w-6 text-amber-600" /> Archivage
          </h1>
          <p className="text-sm text-muted">{archiveDestination?.description}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-medium">{dossiers.length} dossier(s) archivé(s)</h3>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted">Chargement...</div>
        ) : dossiers.length === 0 ? (
          <div className="px-4 py-12 text-center text-muted text-sm">
            <Archive className="h-8 w-8 mx-auto mb-2 opacity-50" />
            Aucun dossier archivé
          </div>
        ) : (
          <div className="divide-y divide-border">
            {dossiers.map((d) => (
              <div key={d.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="rounded-full bg-amber-50 p-2 text-amber-600 shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      <span className="text-xs text-muted font-mono mr-2">{d.reference}</span>
                      {d.title}
                    </p>
                    <p className="text-xs text-muted">
                      Archivé le {d.archivedAt ? new Date(d.archivedAt).toLocaleDateString("fr-FR") : "—"}
                      {d.creator && ` par ${d.creator.firstName} ${d.creator.lastName}`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleUnarchive(d.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-600 px-3 py-1.5 text-sm font-medium hover:bg-amber-100 shrink-0"
                >
                  <RotateCcw className="h-4 w-4" /> Désarchiver
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
