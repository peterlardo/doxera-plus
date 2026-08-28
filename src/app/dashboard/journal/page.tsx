"use client";

import { useState, useEffect } from "react";
import {
  Activity, FileText, Send, Upload, Trash2, UserCheck, MessageSquare,
  Info, CornerUpLeft, Shield, Copy, User, ThumbsUp, ThumbsDown,
  GitPullRequest, Crown, ChevronLeft, ChevronRight
} from "lucide-react";

const actionIcons: Record<string, any> = {
  CREATION: FileText, TRANSMISSION: Send, STATUT_UPDATE: Activity,
  DOCUMENT_AJOUTE: Upload, DOCUMENT_SUPPRIME: Trash2,
  PRIS_EN_CHARGE: UserCheck, ANNOTATION: MessageSquare,
  DEMANDE_INFOS: Info, REDIRECTION: CornerUpLeft,
  TRANSMIS_POUR_AVIS: Shield, COPIE: Copy,
  DELEGATION: User, VALIDATION: ThumbsUp,
  WORKFLOW_START: GitPullRequest, WORKFLOW_COMPLETE: Crown,
  VALIDEE: ThumbsUp, REJET: ThumbsDown,
};

const actionColors: Record<string, string> = {
  CREATION: "bg-blue-50 text-blue-600", TRANSMISSION: "bg-purple-50 text-purple-600",
  STATUT_UPDATE: "bg-amber-50 text-amber-600",
  DOCUMENT_AJOUTE: "bg-green-50 text-green-600", DOCUMENT_SUPPRIME: "bg-red-50 text-red-600",
  PRIS_EN_CHARGE: "bg-yellow-50 text-yellow-600", ANNOTATION: "bg-blue-50 text-blue-600",
  DEMANDE_INFOS: "bg-orange-50 text-orange-600", REDIRECTION: "bg-rose-50 text-rose-600",
  TRANSMIS_POUR_AVIS: "bg-purple-50 text-purple-600", COPIE: "bg-cyan-50 text-cyan-600",
  DELEGATION: "bg-indigo-50 text-indigo-600", VALIDATION: "bg-green-50 text-green-600",
  WORKFLOW_START: "bg-indigo-50 text-indigo-600", WORKFLOW_COMPLETE: "bg-amber-50 text-amber-600",
  VALIDEE: "bg-green-50 text-green-600", REJET: "bg-red-50 text-red-600",
};

interface ActionLog {
  id: string;
  action: string;
  description: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; login: string };
  dossier: { id: string; reference: string; title: string } | null;
}

interface LogsResponse {
  logs: ActionLog[];
  total: number;
  page: number;
  totalPages: number;
}

export default function JournalPage() {
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const limit = 50;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (actionFilter) params.set("action", actionFilter);
    fetch(`/api/admin/action-logs?${params}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, actionFilter]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Journal d&apos;audit</h1>
        <p className="text-muted text-sm">Consultez l&apos;historique des actions sur la plateforme</p>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-medium">Actions récentes</h3>
          <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-border px-2 py-1 text-xs outline-none focus:border-primary-light">
            <option value="">Toutes les actions</option>
            <option value="CREATION">Création</option>
            <option value="TRANSMISSION">Transmission</option>
            <option value="STATUT_UPDATE">Changement statut</option>
            <option value="DOCUMENT_AJOUTE">Document ajouté</option>
            <option value="DOCUMENT_SUPPRIME">Document supprimé</option>
            <option value="PRIS_EN_CHARGE">Prise en charge</option>
            <option value="ANNOTATION">Annotation</option>
            <option value="VALIDATION">Validation</option>
            <option value="DELEGATION">Délégation</option>
            <option value="COPIE">Mise en copie</option>
            <option value="REDIRECTION">Réorientation</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Chargement...</div>
        ) : !data || data.logs.length === 0 ? (
          <div className="p-8 text-center text-muted text-sm">
            <Activity className="h-6 w-6 mx-auto mb-2 opacity-50" />
            Aucune action enregistrée
          </div>
        ) : (
          <>
            <div className="divide-y divide-border">
              {data.logs.map((log) => {
                const Icon = actionIcons[log.action] || Activity;
                return (
                  <div key={log.id} className="px-4 py-3 flex items-start gap-3 text-sm">
                    <div className={`rounded-full p-1.5 mt-0.5 shrink-0 ${actionColors[log.action] || "bg-zinc-50 text-zinc-600"}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{log.user.firstName} {log.user.lastName}</span>
                        <span className="text-muted">{log.description}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted mt-0.5">
                        <span>{new Date(log.createdAt).toLocaleString("fr-FR")}</span>
                        {log.dossier && (
                          <a href={`/dashboard/dossiers/${log.dossier.id}`} className="text-primary hover:underline">
                            {log.dossier.reference}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {data.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-border flex items-center justify-between">
                <span className="text-xs text-muted">
                  Page {data.page} sur {data.totalPages} ({data.total} résultat{data.total > 1 ? "s" : ""})
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed">
                    <ChevronLeft className="h-3 w-3" /> Précédente
                  </button>
                  <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed">
                    Suivante <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
