"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Edit3, Trash2, Check, X, Activity, ChevronRight } from "lucide-react";

interface Step {
  id: string;
  name: string;
  description: string | null;
  order: number;
}

interface Template {
  id: string;
  name: string;
  description: string | null;
  steps: Step[];
  category: { id: string; name: string };
  genre: { id: string; name: string };
  dossierType: { id: string; name: string };
  priority: { id: string; name: string; color: string };
}

interface SelectOption {
  id: string;
  name: string;
}

export default function ModelesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showStepsModal, setShowStepsModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [genres, setGenres] = useState<SelectOption[]>([]);
  const [types, setTypes] = useState<SelectOption[]>([]);
  const [priorities, setPriorities] = useState<SelectOption[]>([]);
  const [error, setError] = useState("");

  const [form, setForm] = useState({ name: "", description: "", categoryId: "", genreId: "", dossierTypeId: "", priorityId: "" });
  const [saving, setSaving] = useState(false);

  // Step editing
  const [stepName, setStepName] = useState("");
  const [stepDescription, setStepDescription] = useState("");
  const [stepOrder, setStepOrder] = useState(0);
  const [editStepId, setEditStepId] = useState<string | null>(null);
  const [stepSaving, setStepSaving] = useState(false);

  useEffect(() => {
    loadTemplates();
    Promise.all([
      fetch("/api/admin/categories").then(r => r.json()),
      fetch("/api/admin/genres").then(r => r.json()),
      fetch("/api/admin/dossier-types").then(r => r.json()),
      fetch("/api/admin/priorities").then(r => r.json()),
    ]).then(([c, g, t, p]) => {
      if (Array.isArray(c)) setCategories(c);
      if (Array.isArray(g)) setGenres(g);
      if (Array.isArray(t)) setTypes(t);
      if (Array.isArray(p)) setPriorities(p);
    }).catch(() => {});
  }, []);

  async function loadTemplates() {
    try {
      const res = await fetch("/api/admin/dossier-templates");
      if (res.ok) setTemplates(await res.json());
    } catch {} finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/dossier-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Erreur"); }
      setShowModal(false);
      setForm({ name: "", description: "", categoryId: "", genreId: "", dossierTypeId: "", priorityId: "" });
      loadTemplates();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTemplate(id: string) {
    if (!confirm("Supprimer ce modèle ?")) return;
    try {
      const res = await fetch(`/api/admin/dossier-templates/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTemplates(t => t.filter(x => x.id !== id));
        if (selectedTemplate?.id === id) setSelectedTemplate(null);
      }
    } catch {}
  }

  // Steps
  async function handleAddStep(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTemplate) return;
    setStepSaving(true);
    setError("");
    try {
      const body = { name: stepName, description: stepDescription || undefined, order: stepOrder };
      const res = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}/steps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Erreur"); }
      setStepName("");
      setStepDescription("");
      setStepOrder(selectedTemplate.steps.length + 1);
      loadTemplates();
      const updated = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}`).then(r => r.json());
      if (updated?.id) setSelectedTemplate(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStepSaving(false);
    }
  }

  async function handleUpdateStep(stepId: string) {
    if (!selectedTemplate) return;
    setStepSaving(true);
    setError("");
    try {
      const body = { name: stepName, description: stepDescription || undefined, order: stepOrder };
      const res = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}/steps/${stepId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Erreur"); }
      setEditStepId(null);
      setStepName("");
      setStepDescription("");
      setStepOrder(0);
      const updated = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}`).then(r => r.json());
      if (updated?.id) {
        setSelectedTemplate(updated);
        setTemplates(t => t.map(x => x.id === updated.id ? updated : x));
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStepSaving(false);
    }
  }

  async function handleDeleteStep(stepId: string) {
    if (!selectedTemplate || !confirm("Supprimer cette étape ?")) return;
    try {
      const res = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}/steps/${stepId}`, { method: "DELETE" });
      if (res.ok) {
        const updated = await fetch(`/api/admin/dossier-templates/${selectedTemplate.id}`).then(r => r.json());
        if (updated?.id) {
          setSelectedTemplate(updated);
          setTemplates(t => t.map(x => x.id === updated.id ? updated : x));
        }
      }
    } catch {}
  }

  function startEditStep(step: Step) {
    setEditStepId(step.id);
    setStepName(step.name);
    setStepDescription(step.description || "");
    setStepOrder(step.order);
  }

  function cancelEditStep() {
    setEditStepId(null);
    setStepName("");
    setStepDescription("");
    setStepOrder(0);
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12 text-muted text-sm">Chargement...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Modèles de dossiers</h1>
          <p className="text-muted text-sm">Gérez les modèles pour la création rapide de dossiers</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
          <Plus className="h-4 w-4" /> Nouveau modèle
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-xl border border-border p-12 text-center">
          <FileText className="h-8 w-8 mx-auto mb-3 text-muted opacity-50" />
          <p className="text-muted text-sm">Aucun modèle pour le moment</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {templates.map((tpl) => (
            <div key={tpl.id}
              className={`bg-white rounded-xl border transition-all ${selectedTemplate?.id === tpl.id ? "border-primary ring-1 ring-primary-light" : "border-border hover:border-zinc-300"}`}>
              <div className="p-4 flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="h-4 w-4 text-muted shrink-0" />
                    <h3 className="font-medium">{tpl.name}</h3>
                    <span className="text-xs text-muted">({tpl.steps.length} étape{(tpl.steps.length > 1 ? "s" : "")})</span>
                  </div>
                  {tpl.description && <p className="text-xs text-muted mb-2">{tpl.description}</p>}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex rounded bg-zinc-50 px-2 py-0.5 text-[10px] text-muted">{tpl.category.name}</span>
                    <span className="inline-flex rounded bg-zinc-50 px-2 py-0.5 text-[10px] text-muted">{tpl.genre.name}</span>
                    <span className="inline-flex rounded bg-zinc-50 px-2 py-0.5 text-[10px] text-muted">{tpl.dossierType.name}</span>
                    <span className="inline-flex rounded bg-zinc-50 px-2 py-0.5 text-[10px] text-muted" style={{ color: tpl.priority.color }}>{tpl.priority.name}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-3">
                  <button onClick={() => setSelectedTemplate(selectedTemplate?.id === tpl.id ? null : tpl)}
                    className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground">
                    <ChevronRight className={`h-4 w-4 transition-transform ${selectedTemplate?.id === tpl.id ? "rotate-90" : ""}`} />
                  </button>
                  <button onClick={() => { setSelectedTemplate(tpl); setShowStepsModal(true); }}
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-muted hover:text-blue-600">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDeleteTemplate(tpl.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {selectedTemplate?.id === tpl.id && tpl.steps.length > 0 && (
                <div className="border-t border-border px-4 py-3 space-y-1.5">
                  <p className="text-[10px] text-muted uppercase tracking-wider font-medium">Étapes</p>
                  {tpl.steps.map((step, idx) => (
                    <div key={step.id} className="flex items-center gap-2 text-sm">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-100 text-[10px] font-medium text-muted">{idx + 1}</span>
                      <span className="font-medium">{step.name}</span>
                      {step.description && <span className="text-xs text-muted">— {step.description}</span>}
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-border px-4 py-2 flex justify-end">
                <button onClick={() => router.push(`/dashboard/dossiers/nouveau?modele=${tpl.id}`)}
                  className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-light font-medium">
                  <Check className="h-3 w-3" /> Appliquer ce modèle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Template Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Nouveau modèle</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-zinc-50"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nom *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light min-h-[60px]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Catégorie *</label>
                  <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
                    <option value="">Sélectionner...</option>
                    {categories.map(c => (<option key={c.id} value={c.id}>{c.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Genre *</label>
                  <select value={form.genreId} onChange={e => setForm(f => ({ ...f, genreId: e.target.value }))}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
                    <option value="">Sélectionner...</option>
                    {genres.map(g => (<option key={g.id} value={g.id}>{g.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Type *</label>
                  <select value={form.dossierTypeId} onChange={e => setForm(f => ({ ...f, dossierTypeId: e.target.value }))}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
                    <option value="">Sélectionner...</option>
                    {types.map(t => (<option key={t.id} value={t.id}>{t.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Priorité *</label>
                  <select value={form.priorityId} onChange={e => setForm(f => ({ ...f, priorityId: e.target.value }))}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
                    <option value="">Sélectionner...</option>
                    {priorities.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={saving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {saving ? "Création..." : "Créer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Steps Modal */}
      {showStepsModal && selectedTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => { setShowStepsModal(false); cancelEditStep(); }}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 shadow-xl max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Étapes — {selectedTemplate.name}</h3>
              <button onClick={() => { setShowStepsModal(false); cancelEditStep(); }} className="p-1 rounded-lg hover:bg-zinc-50"><X className="h-5 w-5" /></button>
            </div>

            {selectedTemplate.steps.length > 0 && (
              <div className="space-y-2 mb-4">
                {selectedTemplate.steps.map((step, idx) => (
                  <div key={step.id} className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 text-sm">
                    <span className="text-muted w-5 text-center shrink-0">{idx + 1}.</span>
                    {editStepId === step.id ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input value={stepName} onChange={e => setStepName(e.target.value)}
                          className="flex-1 rounded border border-border px-2 py-1 text-sm outline-none focus:border-primary-light" />
                        <input value={stepDescription} onChange={e => setStepDescription(e.target.value)}
                          className="flex-1 rounded border border-border px-2 py-1 text-sm outline-none focus:border-primary-light" placeholder="Description" />
                        <input type="number" value={stepOrder} onChange={e => setStepOrder(parseInt(e.target.value) || 0)}
                          className="w-14 rounded border border-border px-2 py-1 text-sm outline-none focus:border-primary-light" />
                        <button type="button" onClick={() => handleUpdateStep(step.id)} disabled={stepSaving}
                          className="p-1 rounded hover:bg-green-50 text-green-600"><Check className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={cancelEditStep}
                          className="p-1 rounded hover:bg-red-50 text-red-600"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    ) : (
                      <>
                        <span className="flex-1 font-medium">{step.name}</span>
                        {step.description && <span className="text-xs text-muted">{step.description}</span>}
                        <span className="text-[10px] text-muted">Ordre {step.order}</span>
                        <button type="button" onClick={() => startEditStep(step)}
                          className="p-1 rounded hover:bg-blue-50 text-muted hover:text-blue-600"><Edit3 className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => handleDeleteStep(step.id)}
                          className="p-1 rounded hover:bg-red-50 text-muted hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddStep} className="border-t border-border pt-4 space-y-3">
              <p className="text-sm font-medium">{editStepId ? "Modifier l'étape" : "Ajouter une étape"}</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="block text-xs text-muted mb-1">Nom *</label>
                  <input value={stepName} onChange={e => setStepName(e.target.value)}
                    className="w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-primary-light" required />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs text-muted mb-1">Description</label>
                  <input value={stepDescription} onChange={e => setStepDescription(e.target.value)}
                    className="w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-primary-light" />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs text-muted mb-1">Ordre</label>
                  <input type="number" value={stepOrder} onChange={e => setStepOrder(parseInt(e.target.value) || 0)}
                    className="w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-primary-light" />
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setShowStepsModal(false); cancelEditStep(); }}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Fermer</button>
                <button type="submit" disabled={stepSaving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {stepSaving ? "Ajout..." : "Ajouter l'étape"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
