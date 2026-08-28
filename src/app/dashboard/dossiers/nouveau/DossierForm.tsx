"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, FileText, ListChecks } from "lucide-react";

interface SelectOption {
  id: string;
  name: string;
  code?: string;
  level?: number;
  division?: { name: string; organization: { name: string } };
}

interface Props {
  categories: SelectOption[];
  genres: SelectOption[];
  types: SelectOption[];
  priorities: SelectOption[];
  confidentialites: SelectOption[];
  services: SelectOption[];
  userId: string;
  userServiceId: string;
}

export default function DossierForm({ categories, genres, types, priorities, confidentialites, services, userId, userServiceId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [templateInfo, setTemplateInfo] = useState<{ name: string; steps: { name: string; description: string | null }[] } | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    serviceId: userServiceId,
    categoryId: "",
    genreId: "",
    dossierTypeId: "",
    priorityId: "",
    confidentialityId: "",
    deadline: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!form.serviceId) {
        throw new Error("Sélectionnez un service d'origine");
      }

      const res = await fetch("/api/dossiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erreur lors de la création");
      }

      router.push("/dashboard/dossiers");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  useEffect(() => {
    const modeleId = searchParams.get("modele");
    if (!modeleId) return;
    fetch(`/api/admin/dossier-templates/${modeleId}`)
      .then(r => r.ok ? r.json() : null)
      .then(tpl => {
        if (!tpl) return;
        setTemplateInfo({ name: tpl.name, steps: tpl.steps || [] });
        setForm(f => ({
          ...f,
          categoryId: tpl.categoryId || "",
          genreId: tpl.genreId || "",
          dossierTypeId: tpl.dossierTypeId || "",
          priorityId: tpl.priorityId || "",
        }));
      })
      .catch(() => {});
  }, [searchParams]);

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-border p-6 space-y-5">
      {templateInfo && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm">
          <div className="flex items-center gap-2 font-medium text-blue-700 mb-1">
            <FileText className="h-4 w-4" /> Modèle : {templateInfo.name}
          </div>
          {templateInfo.steps.length > 0 && (
            <div className="flex items-center gap-1 text-blue-600">
              <ListChecks className="h-3.5 w-3.5" />
              <span>{templateInfo.steps.length} étape{templateInfo.steps.length > 1 ? "s" : ""} : </span>
              {templateInfo.steps.map((s, i) => (
                <span key={i} className="text-xs">{s.name}{i < templateInfo.steps.length - 1 ? ", " : ""}</span>
              ))}
            </div>
          )}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">{error}</div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">Titre du dossier *</label>
        <input value={form.title} onChange={(e) => update("title", e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light"
          placeholder="Objet du dossier" required />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea value={form.description} onChange={(e) => update("description", e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light min-h-[80px]"
          placeholder="Description du dossier" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Service d'origine *</label>
          <select value={form.serviceId} onChange={(e) => update("serviceId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Catégorie *</label>
          <select value={form.categoryId} onChange={(e) => update("categoryId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Genre *</label>
          <select value={form.genreId} onChange={(e) => update("genreId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {genres.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Type *</label>
          <select value={form.dossierTypeId} onChange={(e) => update("dossierTypeId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {types.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Priorité *</label>
          <select value={form.priorityId} onChange={(e) => update("priorityId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {priorities.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Niveau de confidentialité *</label>
          <select value={form.confidentialityId} onChange={(e) => update("confidentialityId", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" required>
            <option value="">Sélectionner...</option>
            {confidentialites.map((c) => (<option key={c.id} value={c.id}>Niveau {c.level} - {c.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date limite</label>
          <input type="date" value={form.deadline} onChange={(e) => update("deadline", e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light" />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={() => router.back()}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-zinc-50 transition-colors">
          Annuler
        </button>
        <button type="submit" disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50 transition-colors">
          <Save className="h-4 w-4" /> {loading ? "Création..." : "Créer le dossier"}
        </button>
      </div>
    </form>
  );
}
