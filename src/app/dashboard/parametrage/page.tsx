"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Folder, FileText, Tag, AlertTriangle, Shield, Eye, Users, Hash, Palette } from "lucide-react";

type TabId = "categories" | "genres" | "dossier-types" | "priorities" | "confidentiality-levels" | "visibility-levels" | "person-roles";

interface BaseItem {
  id: string;
  code?: string;
  level?: number;
  name: string;
  description?: string;
  color?: string;
  isActive: boolean;
}

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "categories", label: "Catégories", icon: <Folder className="h-4 w-4" /> },
  { id: "genres", label: "Genres", icon: <FileText className="h-4 w-4" /> },
  { id: "dossier-types", label: "Types de dossier", icon: <Tag className="h-4 w-4" /> },
  { id: "priorities", label: "Priorités", icon: <AlertTriangle className="h-4 w-4" /> },
  { id: "confidentiality-levels", label: "Confidentialité", icon: <Shield className="h-4 w-4" /> },
  { id: "visibility-levels", label: "Visibilité", icon: <Eye className="h-4 w-4" /> },
  { id: "person-roles", label: "Rôles", icon: <Users className="h-4 w-4" /> },
];

const apiPaths: Record<TabId, string> = {
  categories: "/api/admin/categories",
  genres: "/api/admin/genres",
  "dossier-types": "/api/admin/dossier-types",
  priorities: "/api/admin/priorities",
  "confidentiality-levels": "/api/admin/confidentiality-levels",
  "visibility-levels": "/api/admin/visibility-levels",
  "person-roles": "/api/admin/person-roles",
};

interface Field {
  key: string;
  label: string;
  type: "text" | "number" | "color";
  required?: boolean;
}

const fieldsConfig: Record<TabId, Field[]> = {
  categories: [
    { key: "code", label: "Code", type: "text", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "description", label: "Description", type: "text" },
  ],
  genres: [
    { key: "code", label: "Code", type: "text", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "description", label: "Description", type: "text" },
  ],
  "dossier-types": [
    { key: "code", label: "Code", type: "text", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "description", label: "Description", type: "text" },
  ],
  priorities: [
    { key: "code", label: "Code", type: "text", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "level", label: "Niveau", type: "number", required: true },
    { key: "color", label: "Couleur", type: "color" },
    { key: "description", label: "Description", type: "text" },
  ],
  "confidentiality-levels": [
    { key: "level", label: "Niveau", type: "number", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "color", label: "Couleur", type: "color" },
    { key: "description", label: "Description", type: "text" },
  ],
  "visibility-levels": [
    { key: "level", label: "Niveau", type: "number", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "description", label: "Description", type: "text" },
  ],
  "person-roles": [
    { key: "code", label: "Code", type: "text", required: true },
    { key: "name", label: "Nom", type: "text", required: true },
    { key: "description", label: "Description", type: "text" },
  ],
};

function modalEditTitle() {
  return "Modifier l'élément";
}

function modalCreateTitle() {
  return "Nouvel élément";
}

export default function ParametragePage() {
  const [activeTab, setActiveTab] = useState<TabId>("categories");
  const [items, setItems] = useState<Record<TabId, BaseItem[]>>({
    categories: [], genres: [], "dossier-types": [], priorities: [],
    "confidentiality-levels": [], "visibility-levels": [], "person-roles": [],
  });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editItem, setEditItem] = useState<BaseItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<BaseItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});

  async function loadTab(tab: TabId) {
    try {
      const res = await fetch(apiPaths[tab]);
      if (res.status === 403) return;
      const data = await res.json();
      setItems(prev => ({ ...prev, [tab]: data }));
    } catch {}
  }

  useEffect(() => {
    async function loadAll() {
      setLoading(true);
      await Promise.all(tabs.map(t => loadTab(t.id)));
      setLoading(false);
    }
    loadAll();
  }, []);

  function openCreate() {
    setEditItem(null);
    setForm({});
    setError("");
    setShowModal(true);
  }

  function openEdit(item: BaseItem) {
    setEditItem(item);
    const f: Record<string, string> = {};
    fieldsConfig[activeTab].forEach(field => {
      const val = (item as any)[field.key];
      f[field.key] = val !== undefined && val !== null ? String(val) : "";
    });
    setForm(f);
    setError("");
    setShowModal(true);
  }

  function openDelete(item: BaseItem) {
    setDeleteItem(item);
    setError("");
    setShowDelete(true);
  }

  function switchTab(tab: TabId) {
    setActiveTab(tab);
    if (items[tab].length === 0) loadTab(tab);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const url = editItem ? `${apiPaths[activeTab]}/${editItem.id}` : apiPaths[activeTab];
      const method = editItem ? "PUT" : "POST";

      const body: Record<string, any> = {};
      fieldsConfig[activeTab].forEach(field => {
        const val = form[field.key];
        if (field.type === "number") {
          body[field.key] = val ? parseInt(val) : undefined;
        } else {
          body[field.key] = val || undefined;
        }
      });

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }

      setShowModal(false);
      loadTab(activeTab);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteItem) return;
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`${apiPaths[activeTab]}/${deleteItem.id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }
      setShowDelete(false);
      setDeleteItem(null);
      loadTab(activeTab);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  function tableHeaders(tab: TabId): string[] {
    const headers: Record<TabId, string[]> = {
      categories: ["Code", "Nom", "Description"],
      genres: ["Code", "Nom", "Description"],
      "dossier-types": ["Code", "Nom", "Description"],
      priorities: ["Code", "Nom", "Niveau", "Couleur", "Description"],
      "confidentiality-levels": ["Niveau", "Nom", "Couleur", "Description"],
      "visibility-levels": ["Niveau", "Nom", "Description"],
      "person-roles": ["Code", "Nom", "Description"],
    };
    return headers[tab];
  }

  function renderCell(tab: TabId, item: BaseItem, header: string): React.ReactNode {
    switch (tab) {
      case "priorities":
        if (header === "Couleur") return <span className="inline-block h-5 w-5 rounded-full border" style={{ backgroundColor: item.color || "#6b7280" }} />;
        if (header === "Niveau") return item.level;
        if (header === "Code") return item.code;
        if (header === "Nom") return item.name;
        if (header === "Description") return item.description || "-";
        break;
      case "confidentiality-levels":
        if (header === "Couleur") return <span className="inline-block h-5 w-5 rounded-full border" style={{ backgroundColor: item.color || "#6b7280" }} />;
        if (header === "Niveau") return item.level;
        if (header === "Nom") return item.name;
        if (header === "Description") return item.description || "-";
        break;
      case "visibility-levels":
        if (header === "Niveau") return item.level;
        if (header === "Nom") return item.name;
        if (header === "Description") return item.description || "-";
        break;
      default:
        if (header === "Code") return item.code;
        if (header === "Nom") return item.name;
        if (header === "Description") return item.description || "-";
    }
    return "-";
  }

  const currentItems = items[activeTab];

  if (loading) return <div className="text-center py-12 text-muted">Chargement...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Paramétrage</h1>
          <p className="text-muted">Configuration des référentiels</p>
        </div>
        <button onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
          <Plus className="h-4 w-4" /> Ajouter
        </button>
      </div>

      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => switchTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-foreground"
            }`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted bg-zinc-50">
              {tableHeaders(activeTab).map(h => (
                <th key={h} className={`px-6 py-3 font-medium ${h === "Description" ? "hidden lg:table-cell" : ""}`}>{h}</th>
              ))}
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.length === 0 ? (
              <tr>
                <td colSpan={tableHeaders(activeTab).length + 1} className="px-6 py-12 text-center text-muted">
                  Aucun élément. Cliquez sur "Ajouter" pour créer le premier.
                </td>
              </tr>
            ) : (
              currentItems.map(item => (
                <tr key={item.id} className="border-b border-border hover:bg-zinc-50">
                  {tableHeaders(activeTab).map(h => (
                    <td key={h} className={`px-6 py-3 ${h === "Description" ? "hidden lg:table-cell text-muted" : ""} ${h === "Nom" ? "font-medium" : ""}`}>
                      {renderCell(activeTab, item, h)}
                    </td>
                  ))}
                  <td className="px-6 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => openDelete(item)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{editItem ? modalEditTitle() : modalCreateTitle()}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {fieldsConfig[activeTab].map(field => (
                <div key={field.key}>
                  <label className="block text-sm font-medium mb-1">{field.label}</label>
                  {field.type === "color" ? (
                    <div className="flex items-center gap-2">
                      <input type="color" value={form[field.key] || "#6b7280"} onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                        className="h-9 w-12 rounded-lg border border-border p-0.5 cursor-pointer" />
                      <span className="text-xs text-muted">{form[field.key] || "#6b7280"}</span>
                    </div>
                  ) : (
                    <input type={field.type} required={field.required} value={form[field.key] || ""} onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                  )}
                </div>
              ))}
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={saving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {saving ? "Enregistrement..." : editItem ? "Mettre à jour" : "Créer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowDelete(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Confirmer la suppression</h3>
              <button onClick={() => setShowDelete(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-muted mb-2">
              Êtes-vous sûr de vouloir supprimer <strong>{deleteItem?.name}</strong> ?
            </p>
            <p className="text-xs text-red-600 mb-4">Cette action est irréversible.</p>
            {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowDelete(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
              <button onClick={confirmDelete} disabled={saving}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
                {saving ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
