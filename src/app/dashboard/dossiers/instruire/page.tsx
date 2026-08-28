"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Inbox, UserCheck, MessageSquare, Info,
  Signature, CheckCircle, AlertTriangle, X,
  Search, Eye, Activity, Mail
} from "lucide-react";
import Link from "next/link";

export default function InstruirePage() {
  const router = useRouter();
  const [transmissions, setTransmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [actionModal, setActionModal] = useState<{ transmission: any; action: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [users, setUsers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [dossierUsers, setDossierUsers] = useState<any[]>([]);
  const [actionComment, setActionComment] = useState("");
  const [actionReceiver, setActionReceiver] = useState("");
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    async function init() {
      const svcRes = await fetch("/api/services");
      if (svcRes.ok) setServices(await svcRes.json());

      const usrRes = await fetch("/api/users");
      if (usrRes.ok) setUsers(await usrRes.json());

      const meRes = await fetch("/api/auth/session");
      if (meRes.ok) {
        const me = await meRes.json();
        if (me?.user?.id) setCurrentUserId(me.user.id);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    fetch("/api/dossiers/received")
      .then(r => r.json())
      .then((data: any) => {
        if (Array.isArray(data)) {
          setTransmissions(data);

          const counts: Record<string, number> = {};
          data.forEach((t: any) => {
            const status = t.dossier.status;
            counts[status] = (counts[status] || 0) + 1;
          });
          setStatusCounts(counts);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [currentUserId]);

  const filteredTransmissions = transmissions.filter(t => {
    if (filter === "nouveau" && t.dossier.status !== "NOUVEAU") return false;
    if (filter === "en_cours" && t.dossier.status !== "EN_COURS") return false;
    if (filter === "en_attente" && t.dossier.status !== "EN_ATTENTE") return false;
    if (filter === "traite" && ["CLOS", "ANNULE", "REJETE"].includes(t.dossier.status)) return false;
    if (search && !t.dossier.title.toLowerCase().includes(search.toLowerCase()) && !t.dossier.reference.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  async function handleQuickAction(transmission: any, action: string) {
    const needsTarget = ["TRANSMIS_POUR_AVIS", "DELEGATION", "COPIE", "RAPPEL"].includes(action);
    if (needsTarget || action === "REJET" || action === "SUSPENSION" || action === "NOTE_INTERNE") {
      setActionModal({ transmission, action });
      setActionComment("");
      setActionReceiver("");
      setError("");
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      const body: any = { action, comment: undefined };
      const res = await fetch(`/api/dossiers/${transmission.dossier.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }

      router.refresh();
      window.location.reload();
    } catch {
      setError("Erreur réseau");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleActionWithDetails(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setError("");

    if (!actionModal) return;

    const { transmission, action } = actionModal;
    const needsTarget = ["TRANSMIS_POUR_AVIS", "DELEGATION", "COPIE", "RAPPEL"].includes(action);

    try {
      const body: any = { action, comment: actionComment || undefined };
      if (needsTarget && actionReceiver) body.receiverId = actionReceiver;

      const res = await fetch(`/api/dossiers/${transmission.dossier.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }

      setActionModal(null);
      router.refresh();
      window.location.reload();
    } catch {
      setError("Erreur réseau");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Bureau de traitement</h1>
          <p className="text-muted">Espace professionnel de traitement des dossiers reçus</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-lg border border-border text-sm outline-none focus:border-primary-light w-64"
              placeholder="Rechercher un dossier..." />
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted mb-1">Nouveaux</p>
          <p className="text-2xl font-bold text-blue-600">{transmissions.filter(t => t.dossier.status === "NOUVEAU").length}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted mb-1">En cours</p>
          <p className="text-2xl font-bold text-amber-600">{transmissions.filter(t => t.dossier.status === "EN_COURS").length}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted mb-1">En attente</p>
          <p className="text-2xl font-bold text-orange-600">{transmissions.filter(t => t.dossier.status === "EN_ATTENTE").length}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted mb-1">Traités</p>
          <p className="text-2xl font-bold text-green-600">{transmissions.filter(t => ["CLOS", "ANNULE", "REJETE"].includes(t.dossier.status)).length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <select value={filter} onChange={e => setFilter(e.target.value)}
          className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer">
          <option value="all">Tous</option>
          <option value="nouveau">Nouveaux</option>
          <option value="en_cours">En cours</option>
          <option value="en_attente">En attente</option>
          <option value="traite">Traités</option>
        </select>
      </div>

      {/* Processing desk */}
      <div className="space-y-3">
        {filteredTransmissions.length === 0 ? (
          <div className="bg-white rounded-xl border border-border p-12 text-center">
            <Inbox className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-muted font-medium">Aucun dossier à traiter</p>
            <p className="text-xs text-muted mt-1">Les dossiers qui vous seront transmis apparaîtront ici</p>
          </div>
        ) : (
          filteredTransmissions.map((t) => {
            const d = t.dossier;
            const isNew = d.status === "NOUVEAU";

            return (
              <div key={t.id}
                className={`bg-white rounded-xl border overflow-hidden transition-colors hover:shadow-sm ${isNew ? "border-blue-200 ring-1 ring-blue-100" : "border-border"}`}>
                {/* Top bar */}
                <div className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={`rounded-full p-2 ${isNew ? "bg-blue-50 text-blue-600" : "bg-zinc-50 text-muted"}`}>
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted font-mono">{d.reference}</span>
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          d.status === "NOUVEAU" ? "bg-blue-50 text-blue-600" :
                          d.status === "EN_COURS" ? "bg-amber-50 text-amber-600" :
                          d.status === "EN_ATTENTE" ? "bg-orange-50 text-orange-600" :
                          d.status === "CLOS" ? "bg-green-50 text-green-600" :
                          d.status === "ANNULE" ? "bg-gray-50 text-gray-600" :
                          "bg-red-50 text-red-600"
                        }`}>
                          {d.status === "NOUVEAU" ? "Nouveau" :
                           d.status === "EN_COURS" ? "En cours" :
                           d.status === "EN_ATTENTE" ? "En attente" :
                           d.status === "CLOS" ? "Clos" :
                           d.status === "ANNULE" ? "Annulé" : "Rejeté"}
                        </span>
                      </div>
                      <Link href={`/dashboard/dossiers/${d.id}`}
                        className="text-sm font-medium hover:text-primary transition-colors block truncate">
                        {d.title}
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-4">
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-muted">{t.sender.firstName} {t.sender.lastName}</p>
                      <p className="text-[10px] text-muted">{new Date(t.createdAt).toLocaleDateString("fr-FR")}</p>
                    </div>
                    <span className="hidden md:inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{ backgroundColor: d.priority.color + "20", color: d.priority.color }}>
                      {d.priority.name}
                    </span>
                  </div>
                </div>

                {/* Quick action bar */}
                <div className="px-4 py-2 bg-zinc-50 border-t border-border flex items-center gap-1 flex-wrap">
                  {isNew ? (
                    <button onClick={() => handleQuickAction(t, "PRIS_EN_CHARGE")}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors">
                      <UserCheck className="h-3 w-3" /> Prendre en charge
                    </button>
                  ) : (
                    <>
                      <button onClick={() => handleQuickAction(t, "ANNOTATION")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-blue-50 hover:text-blue-600 transition-colors">
                        <MessageSquare className="h-3 w-3" /> Annoter
                      </button>
                      <button onClick={() => handleQuickAction(t, "VISA")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-teal-50 hover:text-teal-600 transition-colors">
                        <Signature className="h-3 w-3" /> Viser
                      </button>
                      <button onClick={() => handleQuickAction(t, "DEMANDE_INFOS")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-orange-50 hover:text-orange-600 transition-colors">
                        <Info className="h-3 w-3" /> Demander infos
                      </button>
                      <button onClick={() => handleQuickAction(t, "ACQUITTEMENT")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-sky-50 hover:text-sky-600 transition-colors">
                        <CheckCircle className="h-3 w-3" /> Acquitter
                      </button>
                      <button onClick={() => handleQuickAction(t, "NOTE_INTERNE")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-violet-50 hover:text-violet-600 transition-colors">
                        <MessageSquare className="h-3 w-3" /> Note interne
                      </button>
                      <button onClick={() => handleQuickAction(t, "RAPPEL")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-orange-50 hover:text-orange-600 transition-colors">
                        <AlertTriangle className="h-3 w-3" /> Rappel
                      </button>
                    </>
                  )}
                  <div className="flex-1" />
                  <Link href={`/dashboard/dossiers/${d.id}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium bg-primary text-white hover:bg-primary-light transition-colors">
                    <Eye className="h-3 w-3" /> Ouvrir
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Action modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setActionModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {actionModal.action === "ANNOTATION" && "Ajouter une annotation"}
                {actionModal.action === "VISA" && "Viser le dossier"}
                {actionModal.action === "APPROBATION" && "Approuver le dossier"}
                {actionModal.action === "ACQUITTEMENT" && "Acquitter la réception"}
                {actionModal.action === "NOTE_INTERNE" && "Note interne"}
                {actionModal.action === "SUSPENSION" && "Suspendre le traitement"}
                {actionModal.action === "REJET" && "Rejeter le dossier"}
                {actionModal.action === "RAPPEL" && "Envoyer un rappel"}
                {actionModal.action === "CLASSEMENT" && "Classer le dossier"}
                {!["ANNOTATION","VISA","APPROBATION","ACQUITTEMENT","NOTE_INTERNE","SUSPENSION","REJET","RAPPEL","CLASSEMENT"].includes(actionModal.action) && "Action sur le dossier"}
              </h3>
              <button onClick={() => setActionModal(null)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 p-3 bg-zinc-50 rounded-lg text-sm">
              <p className="font-medium">{actionModal.transmission.dossier.title}</p>
              <p className="text-xs text-muted">
                De {actionModal.transmission.sender.firstName} {actionModal.transmission.sender.lastName}
              </p>
            </div>

            <form onSubmit={handleActionWithDetails} className="space-y-4">
              {["ANNOTATION", "VISA", "APPROBATION", "NOTE_INTERNE", "CLASSEMENT", "SUSPENSION", "REJET"].includes(actionModal.action) && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {actionModal.action === "ANNOTATION" && "Annotation"}
                    {actionModal.action === "VISA" && "Commentaire (optionnel)"}
                    {actionModal.action === "APPROBATION" && "Commentaire d'approbation"}
                    {actionModal.action === "NOTE_INTERNE" && "Note interne"}
                    {actionModal.action === "CLASSEMENT" && "Commentaire de classement"}
                    {actionModal.action === "SUSPENSION" && "Motif de la suspension"}
                    {actionModal.action === "REJET" && "Motif du rejet"}
                  </label>
                  <textarea value={actionComment} onChange={e => setActionComment(e.target.value)}
                    rows={4} required={actionModal.action !== "VISA"}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                    placeholder="Saisissez votre commentaire..." />
                </div>
              )}

              {["RAPPEL"].includes(actionModal.action) && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Destinataire du rappel</label>
                    <select value={actionReceiver} onChange={e => setActionReceiver(e.target.value)}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light">
                      <option value="">Choisir un destinataire...</option>
                      {users.map((u: any) => (
                        <option key={u.id} value={u.id}>{u.firstName} {u.lastName} — {u.service?.name || "N/A"}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Message de rappel</label>
                    <textarea value={actionComment} onChange={e => setActionComment(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                      placeholder="Contenu du rappel..." />
                  </div>
                </>
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setActionModal(null)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">
                  Annuler
                </button>
                <button type="submit" disabled={actionLoading}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {actionLoading ? "Traitement..." : "Confirmer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
