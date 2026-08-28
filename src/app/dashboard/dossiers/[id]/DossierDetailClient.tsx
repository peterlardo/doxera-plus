"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  FileText, Download, Trash2, Send, Upload, Plus,
  Activity, Clock, User, Building2, AlertTriangle, X, CheckCircle,
  MessageSquare, Info, CornerUpLeft, Copy, UserCheck, Shield, FileCheck,
  GitPullRequest, ThumbsUp, ThumbsDown, Crown, Signature, Archive
} from "lucide-react";

interface DossierDetailClientProps {
  dossier: any;
  services: any[];
  users: any[];
  statusStyles: Record<string, string>;
  currentUserId: string;
}

export default function DossierDetailClient({ dossier, services, users, statusStyles, currentUserId }: DossierDetailClientProps) {
  const router = useRouter();
  const [showUpload, setShowUpload] = useState(false);
  const [showTransmit, setShowTransmit] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [transmitting, setTransmitting] = useState(false);
  const [error, setError] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [showActionModal, setShowActionModal] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [workflow, setWorkflow] = useState<any>(null);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [wfStepName, setWfStepName] = useState("");
  const [wfValidatorId, setWfValidatorId] = useState("");
  const [wfSteps, setWfSteps] = useState<{ name: string; validatorId: string }[]>([]);
  const [wfSaving, setWfSaving] = useState(false);
  const [wfStepAction, setWfStepAction] = useState<{ stepId: string; action: string } | null>(null);

  const reference = dossier.reference;
  const d = dossier;

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploading(true);
    setError("");

    const formData = new FormData(e.currentTarget);

    try {
      const res = await fetch(`/api/dossiers/${d.id}/documents`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur lors de l'upload");
        return;
      }

      setShowUpload(false);
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setUploading(false);
    }
  }

  async function handleTransmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTransmitting(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const body: any = {
      comment: formData.get("comment") as string,
      priority: formData.get("priority") as string || "NORMALE",
    };

    const receiverId = formData.get("receiverId") as string;
    const targetServiceId = formData.get("targetServiceId") as string;

    if (receiverId) body.receiverId = receiverId;
    else if (targetServiceId) body.targetServiceId = targetServiceId;

    if (!body.receiverId && !body.targetServiceId) {
      setError("Veuillez choisir un destinataire");
      setTransmitting(false);
      return;
    }

    try {
      const res = await fetch(`/api/dossiers/${d.id}/transmissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur lors de la transmission");
        return;
      }

      setShowTransmit(false);
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setTransmitting(false);
    }
  }

  async function handleDeleteDocument(docId: string) {
    if (!confirm("Supprimer ce document ?")) return;

    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch {}
  }

  useEffect(() => {
    fetch(`/api/dossiers/${d.id}/workflow`).then(r => r.ok && r.json()).then(w => setWorkflow(w)).catch(() => {});
  }, [d.id]);

  function addWfStep() {
    if (!wfStepName.trim()) return;
    setWfSteps(s => [...s, { name: wfStepName.trim(), validatorId: wfValidatorId }]);
    setWfStepName("");
    setWfValidatorId("");
  }

  function removeWfStep(i: number) {
    setWfSteps(s => s.filter((_, idx) => idx !== i));
  }

  async function startWorkflow(e: React.FormEvent) {
    e.preventDefault();
    setWfSaving(true);
    setError("");
    try {
      const name = (e.currentTarget as HTMLFormElement).querySelector("[name=wfName]") as HTMLInputElement;
      const res = await fetch(`/api/dossiers/${d.id}/workflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.value, steps: wfSteps }),
      });
      if (!res.ok) { const err = await res.json(); setError(err.error || "Erreur"); return; }
      const w = await res.json();
      setWorkflow(w);
      setShowWorkflowModal(false);
      setWfSteps([]);
      router.refresh();
    } catch { setError("Erreur réseau"); }
    finally { setWfSaving(false); }
  }

  async function handleWfStepAction(stepId: string, action: string) {
    const comment = action === "REJECT" ? prompt("Motif du rejet :") : "";
    if (action === "REJECT" && comment === null) return;

    try {
      const res = await fetch(`/api/dossiers/${d.id}/workflow`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId, action, comment: comment || undefined }),
      });
      if (res.ok) {
        const w = await res.json();
        setWorkflow(w);
        router.refresh();
      }
    } catch {}
  }

  async function handleAction(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const action = form.get("actionType") as string;
    const comment = form.get("comment") as string;
    const receiverId = form.get("receiverId") as string;
    const targetServiceId = form.get("targetServiceId") as string;

    const needsTarget = ["TRANSMIS_POUR_AVIS", "DELEGATION", "COPIE", "RAPPEL"].includes(action);
    if (needsTarget && !receiverId && !targetServiceId) {
      setError("Veuillez choisir un destinataire");
      setActionLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/dossiers/${d.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, comment, receiverId: receiverId || undefined, targetServiceId: targetServiceId || undefined }),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }

      setShowActionModal(null);
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleStatusUpdate(newStatus: string) {
    const comment = newStatus === "CLOS" || newStatus === "ANNULE" || newStatus === "REJETE"
      ? prompt("Motif :") : "";

    if (newStatus === "CLOS" || newStatus === "ANNULE" || newStatus === "REJETE") {
      if (comment === null) return;
    }

    try {
      const res = await fetch(`/api/dossiers/${d.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, comment: comment || undefined }),
      });

      if (res.ok) router.refresh();
    } catch {}
  }

  const isCreator = d.creatorId === currentUserId;
  const canEdit = isCreator || d.transmissions?.some((t: any) => t.receiverId === currentUserId);

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="text-xs text-muted font-mono">{reference}</span>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[d.status] || ""}`}>
              {d.status.replace("_", " ")}
            </span>
          </div>
          <h1 className="text-2xl font-bold">{d.title}</h1>
          <p className="text-sm text-muted">
            Créé par {d.creator.firstName} {d.creator.lastName} le {new Date(d.createdAt).toLocaleDateString("fr-FR")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Export */}
          <div className="relative">
            <button onClick={() => setShowExport(!showExport)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">
              <Download className="h-4 w-4" /> Exporter
            </button>
            {showExport && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowExport(false)} />
                <div className="absolute right-0 top-full mt-1 z-50 bg-white rounded-xl border border-border shadow-lg py-1 min-w-[160px]">
                  <a href={`/api/dossiers/${d.id}/export?format=csv`} download
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50"
                    onClick={() => setShowExport(false)}>
                    <Download className="h-4 w-4 text-muted" /> Exporter CSV
                  </a>
                  <a href={`/api/dossiers/${d.id}/export?format=pdf`} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50"
                    onClick={() => setShowExport(false)}>
                    <FileText className="h-4 w-4 text-muted" /> Exporter PDF
                  </a>
                </div>
              </>
            )}
          </div>
          {canEdit && (
            <>
              <button onClick={() => setShowUpload(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">
                <Upload className="h-4 w-4" /> Pièce jointe
              </button>
              <button onClick={() => setShowTransmit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
                <Send className="h-4 w-4" /> Transmettre
              </button>
              {d.status === "CLOS" && !d.archivedAt && (
                <button onClick={async () => {
                  const res = await fetch(`/api/dossiers/${d.id}/archive`, { method: "POST" });
                  if (res.ok) router.refresh();
                }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-amber-50">
                  <Archive className="h-4 w-4" /> Archiver
                </button>
              )}
              {d.archivedAt && (
                <button onClick={async () => {
                  const res = await fetch(`/api/dossiers/${d.id}/unarchive`, { method: "POST" });
                  if (res.ok) router.refresh();
                }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-amber-50">
                  <Archive className="h-4 w-4" /> Désarchiver
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Building2 className="h-3.5 w-3.5" /> Catégorie
          </div>
          <p className="text-sm font-medium">{d.category.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <FileText className="h-3.5 w-3.5" /> Genre
          </div>
          <p className="text-sm font-medium">{d.genre.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <AlertTriangle className="h-3.5 w-3.5" /> Priorité
          </div>
          <p className="text-sm font-medium" style={{ color: d.priority.color }}>
            {d.priority.name}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Clock className="h-3.5 w-3.5" /> Confidentialité
          </div>
          <p className="text-sm font-medium">{d.confidentiality.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Building2 className="h-3.5 w-3.5" /> Service
          </div>
          <p className="text-sm font-medium">{d.service.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <FileText className="h-3.5 w-3.5" /> Type
          </div>
          <p className="text-sm font-medium">{d.dossierType.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Clock className="h-3.5 w-3.5" /> Échéance
          </div>
          <p className="text-sm font-medium">{d.deadline ? new Date(d.deadline).toLocaleDateString("fr-FR") : "—"}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <User className="h-3.5 w-3.5" /> Participants
          </div>
          <p className="text-sm font-medium">{d.persons?.length || 0} personne(s)</p>
        </div>
      </div>

      {/* Description */}
      {d.description && (
        <div className="bg-white rounded-xl border border-border p-4">
          <h3 className="text-sm font-medium mb-1">Description</h3>
          <p className="text-sm text-muted whitespace-pre-wrap">{d.description}</p>
        </div>
      )}

      {/* Documents */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-medium">Pièces jointes ({d.documents?.length || 0})</h3>
          {canEdit && (
            <button onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-light font-medium">
              <Plus className="h-3 w-3" /> Ajouter
            </button>
          )}
        </div>
        <div className="divide-y divide-border">
          {d.documents?.length > 0 ? (
            d.documents.map((doc: any) => (
              <div key={doc.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-5 w-5 text-muted shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{doc.originalName}</p>
                    <p className="text-xs text-muted">
                      {(doc.fileSize / 1024).toFixed(1)} Ko
                      {doc.uploadedBy && ` — ${doc.uploadedBy.firstName} ${doc.uploadedBy.lastName}`}
                      {doc.description && ` — ${doc.description}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a href={`/api/documents/${doc.id}`} download
                    className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground">
                    <Download className="h-4 w-4" />
                  </a>
                  {canEdit && (
                    <button onClick={() => handleDeleteDocument(doc.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-muted text-sm">
              <Upload className="h-6 w-6 mx-auto mb-2 opacity-50" />
              Aucune pièce jointe
            </div>
          )}
        </div>
      </div>

      {/* Transmissions */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-medium">Transmissions ({d.transmissions?.length || 0})</h3>
          {canEdit && (
            <button onClick={() => setShowTransmit(true)}
              className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-light font-medium">
              <Send className="h-3 w-3" /> Transmettre
            </button>
          )}
        </div>
        <div className="divide-y divide-border">
          {d.transmissions?.length > 0 ? (
            d.transmissions.map((t: any) => (
              <div key={t.id} className="px-4 py-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">
                      {t.receiver
                        ? `${t.receiver.firstName} ${t.receiver.lastName}`
                        : t.targetService?.name || t.targetDivision?.name || "Destinataire inconnu"}
                    </span>
                    {t.receiver?.service?.name && (
                      <span className="text-xs text-muted">({t.receiver.service.name})</span>
                    )}
                  </div>
                  <span className="text-xs text-muted">{new Date(t.createdAt).toLocaleDateString("fr-FR")}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span>De : {t.sender.firstName} {t.sender.lastName}</span>
                  {t.comment && <span>— {t.comment}</span>}
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-muted text-sm">
              <Send className="h-6 w-6 mx-auto mb-2 opacity-50" />
              Aucune transmission
            </div>
          )}
        </div>
      </div>

      {/* Circuit de validation */}
      {d.status !== "CLOS" && d.status !== "ANNULE" && d.status !== "REJETE" && (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-medium flex items-center gap-2">
              <GitPullRequest className="h-4 w-4" /> Circuit de validation
            </h3>
            {!workflow && (
              <button onClick={() => { setShowWorkflowModal(true); setWfSteps([]); setError(""); }}
                className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-light font-medium">
                <Plus className="h-3 w-3" /> Démarrer un circuit
              </button>
            )}
          </div>
          {!workflow ? (
            <div className="px-4 py-6 text-center text-sm text-muted">
              <GitPullRequest className="h-6 w-6 mx-auto mb-2 opacity-50" />
              Aucun circuit de validation démarré
            </div>
          ) : (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{workflow.name}</span>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    workflow.status === "VALIDE" ? "bg-green-50 text-green-600" :
                    workflow.status === "REJETE" ? "bg-red-50 text-red-600" :
                    "bg-blue-50 text-blue-600"
                  }`}>
                    {workflow.status === "EN_COURS" ? "En cours" : workflow.status === "VALIDE" ? "Validé" : "Rejeté"}
                  </span>
                </div>
                {workflow.completedAt && (
                  <span className="text-xs text-muted">Terminé le {new Date(workflow.completedAt).toLocaleDateString("fr-FR")}</span>
                )}
              </div>

              <div className="space-y-2">
                {workflow.steps?.map((step: any, idx: number) => {
                  const stepStatusColors: Record<string, string> = {
                    EN_ATTENTE: "border-zinc-200 text-zinc-400",
                    EN_COURS: "border-blue-400 bg-blue-50 text-blue-600",
                    VALIDE: "border-green-400 bg-green-50 text-green-600",
                    REJETE: "border-red-400 bg-red-50 text-red-600",
                  };
                  return (
                    <div key={step.id} className={`relative flex items-start gap-3 p-3 rounded-lg border ${stepStatusColors[step.status] || ""} ${step.status === "EN_COURS" ? "ring-1 ring-blue-200" : ""}`}>
                      <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold border-2 shrink-0 ${stepStatusColors[step.status] || "border-zinc-300 text-zinc-500"}`}>
                        {step.status === "VALIDE" ? <ThumbsUp className="h-3.5 w-3.5" /> :
                         step.status === "REJETE" ? <ThumbsDown className="h-3.5 w-3.5" /> : idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{step.name}</span>
                            {step.validator && (
                              <span className="text-xs text-muted">— {step.validator.firstName} {step.validator.lastName}</span>
                            )}
                          </div>
                          {step.validatedAt && (
                            <span className="text-[10px] text-muted shrink-0">
                              {new Date(step.validatedAt).toLocaleString("fr-FR")}
                            </span>
                          )}
                        </div>
                        {step.comment && <p className="text-xs text-muted mt-0.5">{step.comment}</p>}
                        {step.validatedAt && step.ipAddress && step.status === "VALIDE" && (
                          <p className="text-[10px] text-muted mt-0.5 flex items-center gap-1">
                            <Signature className="h-3 w-3" /> Signé depuis {step.ipAddress}
                          </p>
                        )}
                        {step.status === "EN_COURS" && step.validatorId === currentUserId && (
                          <div className="flex gap-2 mt-2">
                            <button onClick={() => handleWfStepAction(step.id, "VALIDATE")}
                              className="inline-flex items-center gap-1 rounded-lg bg-green-50 text-green-600 px-2.5 py-1 text-xs font-medium hover:bg-green-100">
                              <ThumbsUp className="h-3 w-3" /> Valider
                            </button>
                            <button onClick={() => handleWfStepAction(step.id, "REJECT")}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-50 text-red-600 px-2.5 py-1 text-xs font-medium hover:bg-red-100">
                              <ThumbsDown className="h-3 w-3" /> Rejeter
                            </button>
                          </div>
                        )}
                        {step.status === "EN_ATTENTE" && (
                          <p className="text-[10px] text-muted mt-0.5">En attente de validation</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Traitement du dossier */}
      {canEdit && d.status !== "CLOS" && d.status !== "ANNULE" && d.status !== "REJETE" && (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-medium">Traitement du dossier</h3>
            <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[d.status] || ""}`}>
              {d.status.replace("_", " ")}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <p className="text-xs text-muted">Opérations disponibles sur ce dossier</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {d.status === "NOUVEAU" && (
                <button onClick={() => { setShowActionModal("PRIS_EN_CHARGE"); setError(""); }}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-yellow-50 hover:border-yellow-200 transition-colors">
                  <div className="rounded-full bg-yellow-50 p-2 text-yellow-600">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium text-center">Prendre en charge</span>
                </button>
              )}

              <button onClick={() => { setShowActionModal("ANNOTATION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-blue-50 hover:border-blue-200 transition-colors">
                <div className="rounded-full bg-blue-50 p-2 text-blue-600">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Annoter</span>
              </button>

              <button onClick={() => { setShowActionModal("DEMANDE_INFOS"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-orange-50 hover:border-orange-200 transition-colors">
                <div className="rounded-full bg-orange-50 p-2 text-orange-600">
                  <Info className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Demander infos</span>
              </button>

              <button onClick={() => { setShowActionModal("TRANSMIS_POUR_AVIS"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-purple-50 hover:border-purple-200 transition-colors">
                <div className="rounded-full bg-purple-50 p-2 text-purple-600">
                  <Shield className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Transmettre pour avis</span>
              </button>

              <button onClick={() => { setShowActionModal("DELEGATION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-indigo-50 hover:border-indigo-200 transition-colors">
                <div className="rounded-full bg-indigo-50 p-2 text-indigo-600">
                  <User className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Déléguer</span>
              </button>

              <button onClick={() => { setShowActionModal("COPIE"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-cyan-50 hover:border-cyan-200 transition-colors">
                <div className="rounded-full bg-cyan-50 p-2 text-cyan-600">
                  <Copy className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Mettre en copie</span>
              </button>

              <button onClick={() => { setShowActionModal("REDIRECTION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-rose-50 hover:border-rose-200 transition-colors">
                <div className="rounded-full bg-rose-50 p-2 text-rose-600">
                  <CornerUpLeft className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Réorienter</span>
              </button>

              <button onClick={() => { setShowActionModal("VALIDATION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-green-50 hover:border-green-200 transition-colors">
                <div className="rounded-full bg-green-50 p-2 text-green-600">
                  <FileCheck className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Valider</span>
              </button>

              <button onClick={() => { setShowActionModal("VISA"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-teal-50 hover:border-teal-200 transition-colors">
                <div className="rounded-full bg-teal-50 p-2 text-teal-600">
                  <Signature className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Viser</span>
              </button>

              <button onClick={() => { setShowActionModal("APPROBATION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-emerald-50 hover:border-emerald-200 transition-colors">
                <div className="rounded-full bg-emerald-50 p-2 text-emerald-600">
                  <ThumbsUp className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Approuver</span>
              </button>

              <button onClick={() => { setShowActionModal("ACQUITTEMENT"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-sky-50 hover:border-sky-200 transition-colors">
                <div className="rounded-full bg-sky-50 p-2 text-sky-600">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Acquitter</span>
              </button>

              <button onClick={() => { setShowActionModal("NOTE_INTERNE"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-violet-50 hover:border-violet-200 transition-colors">
                <div className="rounded-full bg-violet-50 p-2 text-violet-600">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Note interne</span>
              </button>

              <button onClick={() => { setShowActionModal("SUSPENSION"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-amber-50 hover:border-amber-200 transition-colors">
                <div className="rounded-full bg-amber-50 p-2 text-amber-600">
                  <Clock className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Suspendre</span>
              </button>

              <button onClick={() => { setShowActionModal("REJET"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-red-50 hover:border-red-200 transition-colors">
                <div className="rounded-full bg-red-50 p-2 text-red-600">
                  <X className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Rejeter</span>
              </button>

              <button onClick={() => { setShowActionModal("RAPPEL"); setError(""); }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border p-3 hover:bg-orange-50 hover:border-orange-200 transition-colors">
                <div className="rounded-full bg-orange-50 p-2 text-orange-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center">Rappel</span>
              </button>
            </div>

            {/* Status management */}
            <div className="border-t border-border pt-3">
              <p className="text-xs text-muted mb-2">Changer le statut</p>
              <div className="flex flex-wrap gap-2">
                {d.status === "EN_COURS" && (
                  <button onClick={() => handleStatusUpdate("EN_ATTENTE")}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-zinc-50">
                    <Clock className="h-3 w-3" /> Mettre en attente
                  </button>
                )}
                {d.status === "EN_ATTENTE" && (
                  <button onClick={() => handleStatusUpdate("EN_COURS")}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-zinc-50">
                    <Activity className="h-3 w-3" /> Reprendre
                  </button>
                )}
                {d.status !== "ANNULE" && (
                  <button onClick={() => {
                    const comment = prompt("Motif d'annulation :");
                    if (comment !== null) {
                      fetch(`/api/dossiers/${d.id}/status`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: "ANNULE", comment: comment || undefined }),
                      }).then(r => { if (r.ok) router.refresh(); });
                    }
                  }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50">
                    <X className="h-3 w-3" /> Annuler
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Historique des actions */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-medium">Historique des actions</h3>
        </div>
        <div className="divide-y divide-border">
          {d.actionLogs?.length > 0 ? (
            d.actionLogs.map((log: any) => {
              const actionIcons: Record<string, any> = {
                CREATION: FileText, TRANSMISSION: Send, STATUT_UPDATE: Activity,
                DOCUMENT_AJOUTE: Upload, DOCUMENT_SUPPRIME: Trash2,
                PRIS_EN_CHARGE: UserCheck, ANNOTATION: MessageSquare,
                DEMANDE_INFOS: Info, REDIRECTION: CornerUpLeft,
                TRANSMIS_POUR_AVIS: Shield, COPIE: Copy,
                DELEGATION: User, VALIDATION: ThumbsUp,
                VISA: Signature, APPROBATION: ThumbsUp,
                REJET: ThumbsDown, SUSPENSION: Clock,
                ACQUITTEMENT: CheckCircle, RAPPEL: AlertTriangle,
                NOTE_INTERNE: MessageSquare, CLASSEMENT: Archive,
                WORKFLOW_START: GitPullRequest, WORKFLOW_COMPLETE: Crown,
                VALIDEE: ThumbsUp, REJET_ACTION: ThumbsDown,
              };
              const actionColors: Record<string, string> = {
                CREATION: "bg-blue-50 text-blue-600", TRANSMISSION: "bg-purple-50 text-purple-600",
                STATUT_UPDATE: "bg-amber-50 text-amber-600",
                DOCUMENT_AJOUTE: "bg-green-50 text-green-600", DOCUMENT_SUPPRIME: "bg-red-50 text-red-600",
                PRIS_EN_CHARGE: "bg-yellow-50 text-yellow-600", ANNOTATION: "bg-blue-50 text-blue-600",
                DEMANDE_INFOS: "bg-orange-50 text-orange-600", REDIRECTION: "bg-rose-50 text-rose-600",
                TRANSMIS_POUR_AVIS: "bg-purple-50 text-purple-600", COPIE: "bg-cyan-50 text-cyan-600",
                DELEGATION: "bg-indigo-50 text-indigo-600", VALIDATION: "bg-green-50 text-green-600",
                VISA: "bg-teal-50 text-teal-600", APPROBATION: "bg-emerald-50 text-emerald-600",
                REJET: "bg-red-50 text-red-600", SUSPENSION: "bg-amber-50 text-amber-600",
                ACQUITTEMENT: "bg-sky-50 text-sky-600", RAPPEL: "bg-orange-50 text-orange-600",
                NOTE_INTERNE: "bg-violet-50 text-violet-600", CLASSEMENT: "bg-zinc-50 text-zinc-600",
                WORKFLOW_START: "bg-indigo-50 text-indigo-600", WORKFLOW_COMPLETE: "bg-amber-50 text-amber-600",
                VALIDEE: "bg-green-50 text-green-600", REJET_ACTION: "bg-red-50 text-red-600",
              };
              const Icon = actionIcons[log.action] || Activity;
              return (
                <div key={log.id} className="px-4 py-3 flex items-start gap-3 text-sm">
                  <div className={`rounded-full p-1.5 mt-0.5 shrink-0 ${actionColors[log.action] || "bg-zinc-50 text-zinc-600"}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{log.user.firstName} {log.user.lastName}</span>
                      <span className="text-muted">{log.description}</span>
                    </div>
                    <span className="text-[11px] text-muted">{new Date(log.createdAt).toLocaleString("fr-FR")}</span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="px-4 py-8 text-center text-muted text-sm">Aucune activité</div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowUpload(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Ajouter une pièce jointe</h3>
              <button onClick={() => setShowUpload(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Fichier</label>
                <input type="file" name="file" required
                  className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:text-white hover:file:bg-primary-light" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description (optionnelle)</label>
                <input type="text" name="description"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                  placeholder="Description du document" />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowUpload(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">
                  Annuler
                </button>
                <button type="submit" disabled={uploading}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {uploading ? "Upload..." : "Ajouter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Modal */}
      {showActionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowActionModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {showActionModal === "PRIS_EN_CHARGE" && "Prendre en charge"}
                {showActionModal === "ANNOTATION" && "Ajouter une annotation"}
                {showActionModal === "DEMANDE_INFOS" && "Demander des informations complémentaires"}
                {showActionModal === "REDIRECTION" && "Réorienter le dossier"}
                {showActionModal === "TRANSMIS_POUR_AVIS" && "Transmettre pour avis"}
                {showActionModal === "COPIE" && "Mettre en copie"}
                {showActionModal === "DELEGATION" && "Déléguer le traitement"}
                {showActionModal === "VALIDATION" && "Valider le dossier"}
                {showActionModal === "VISA" && "Viser le dossier"}
                {showActionModal === "APPROBATION" && "Approuver le dossier"}
                {showActionModal === "ACQUITTEMENT" && "Acquitter la réception"}
                {showActionModal === "NOTE_INTERNE" && "Ajouter une note interne"}
                {showActionModal === "SUSPENSION" && "Suspendre le traitement"}
                {showActionModal === "REJET" && "Rejeter le dossier"}
                {showActionModal === "RAPPEL" && "Envoyer un rappel"}
              </h3>
              <button onClick={() => setShowActionModal(null)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAction} className="space-y-4">
              <input type="hidden" name="actionType" value={showActionModal} />

              {["ANNOTATION", "DEMANDE_INFOS", "REDIRECTION", "VALIDATION", "VISA", "APPROBATION"].includes(showActionModal) && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {showActionModal === "ANNOTATION" && "Annotation"}
                    {showActionModal === "DEMANDE_INFOS" && "Informations demandées"}
                    {showActionModal === "REDIRECTION" && "Motif de la réorientation"}
                    {showActionModal === "VALIDATION" && "Commentaire de validation"}
                    {showActionModal === "VISA" && "Commentaire (optionnel)"}
                    {showActionModal === "APPROBATION" && "Commentaire d'approbation"}
                  </label>
                  <textarea name="comment" rows={4} required={showActionModal !== "VISA"}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                    placeholder="Saisissez votre commentaire..." />
                </div>
              )}

              {["REJET", "SUSPENSION", "NOTE_INTERNE", "CLASSEMENT"].includes(showActionModal) && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {showActionModal === "REJET" && "Motif du rejet"}
                    {showActionModal === "SUSPENSION" && "Motif de la suspension"}
                    {showActionModal === "NOTE_INTERNE" && "Note interne"}
                    {showActionModal === "CLASSEMENT" && "Commentaire de classement"}
                  </label>
                  <textarea name="comment" rows={4} required
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                    placeholder="Saisissez votre commentaire..." />
                </div>
              )}

              {["TRANSMIS_POUR_AVIS", "DELEGATION", "COPIE", "RAPPEL"].includes(showActionModal) && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Destinataire</label>
                    <select name="receiverId"
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                      <option value="">Choisir un utilisateur...</option>
                      {users.map((u: any) => (
                        <option key={u.id} value={u.id}>
                          {u.firstName} {u.lastName} — {u.service?.name || "N/A"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Ou un service</label>
                    <select name="targetServiceId"
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                      <option value="">Choisir un service...</option>
                      {services.map((s: any) => (
                        <option key={s.id} value={s.id}>
                          {s.division.organization.name} / {s.division.name} / {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Commentaire</label>
                    <textarea name="comment" rows={3}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                      placeholder="Instructions ou commentaires..." />
                  </div>
                </>
              )}

              {["PRIS_EN_CHARGE"].includes(showActionModal) && (
                <p className="text-sm text-muted">Confirmez-vous la prise en charge de ce dossier ?</p>
              )}

              {["ACQUITTEMENT"].includes(showActionModal) && (
                <p className="text-sm text-muted">Confirmez-vous l'acquittement de la réception de ce dossier ?</p>
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowActionModal(null)}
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

      {/* Workflow Modal */}
      {showWorkflowModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowWorkflowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 shadow-xl max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Démarrer un circuit de validation</h3>
              <button onClick={() => setShowWorkflowModal(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={startWorkflow} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nom du circuit</label>
                <input type="text" name="wfName" required
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                  placeholder="Ex: Validation hiérarchique" />
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-xs text-muted mb-2">Étapes de validation</p>
                {wfSteps.map((s, i) => (
                  <div key={i} className="flex items-center gap-2 mb-2 p-2 rounded-lg bg-zinc-50 text-sm">
                    <span className="text-muted w-5 text-center">{i + 1}.</span>
                    <span className="flex-1">{s.name}</span>
                    {s.validatorId && (
                      <span className="text-xs text-muted">{users.find((u: any) => u.id === s.validatorId)?.firstName} {users.find((u: any) => u.id === s.validatorId)?.lastName}</span>
                    )}
                    <button type="button" onClick={() => removeWfStep(i)} className="p-0.5 rounded hover:bg-red-50 text-muted hover:text-red-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <input type="text" value={wfStepName} onChange={e => setWfStepName(e.target.value)}
                    className="flex-1 rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                    placeholder="Nom de l'étape" />
                  <select value={wfValidatorId} onChange={e => setWfValidatorId(e.target.value)}
                    className="rounded-lg border border-border px-2 py-1.5 text-sm outline-none focus:border-primary-light">
                    <option value="">Tout validateur</option>
                    {users.map((u: any) => (
                      <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>
                    ))}
                  </select>
                  <button type="button" onClick={addWfStep}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-light shrink-0">
                    Ajouter
                  </button>
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowWorkflowModal(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={wfSaving || wfSteps.length === 0}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {wfSaving ? "Création..." : "Démarrer le circuit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transmit Modal */}
      {showTransmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowTransmit(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Transmettre le dossier</h3>
              <button onClick={() => setShowTransmit(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleTransmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Destinataire</label>
                <select name="receiverId" className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                  <option value="">Choisir un utilisateur...</option>
                  {users.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName} {u.lastName} — {u.service?.name || "N/A"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ou transmettre à un service</label>
                <select name="targetServiceId" className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                  <option value="">Choisir un service...</option>
                  {services.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.division.organization.name} / {s.division.name} / {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Commentaire</label>
                <textarea name="comment" rows={3}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                  placeholder="Instructions ou commentaires..." />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowTransmit(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">
                  Annuler
                </button>
                <button type="submit" disabled={transmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  <Send className="h-4 w-4" />
                  {transmitting ? "Envoi..." : "Transmettre"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
