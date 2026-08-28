"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, X, Building2, ChevronDown, ChevronRight, Ban } from "lucide-react";

interface ServiceNode {
  id: string; code: string; name: string; description: string | null; isActive: boolean;
}
interface DivisionNode {
  id: string; code: string; name: string; description: string | null; isActive: boolean;
  services: ServiceNode[];
}
interface OrganizationNode {
  id: string; code: string; name: string; description: string | null; isActive: boolean;
  divisions: DivisionNode[];
}
interface EntityNode {
  id: string; code: string; name: string; description: string | null; isActive: boolean;
  organizations: OrganizationNode[];
}

type ModalMode = "ENTITY" | "ORG" | "DIV" | "SERVICE";
type ModalAction = "CREATE" | "EDIT";

interface ModalState {
  show: boolean;
  mode: ModalMode;
  action: ModalAction;
  parentId?: string;
  parentName?: string;
  grandparentId?: string;
  data?: any;
}

export default function EntitesPage() {
  const [entities, setEntities] = useState<EntityNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<ModalState>({ show: false, mode: "ENTITY", action: "CREATE" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ code: "", name: "", description: "" });

  async function loadTree() {
    try {
      const res = await fetch("/api/admin/entities");
      if (res.ok) setEntities(await res.json());
    } catch {} finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadTree(); }, []);

  function toggle(id: string) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function openModal(mode: ModalMode, action: ModalAction, parent: any = null, data: any = null) {
    let defaults = { code: "", name: "", description: "" };
    if (data) defaults = { code: data.code || "", name: data.name || "", description: data.description || "" };
    setForm(defaults);
    setError("");

    const state: ModalState = { show: true, mode, action, data };
    if (mode === "ORG" && parent) { state.parentId = parent.id; state.parentName = parent.name; }
    if (mode === "DIV" && parent) { state.parentId = parent.organizationId || parent.id; state.parentName = parent.name; state.grandparentId = parent.entityId || parent.id; }
    if (mode === "SERVICE" && parent) { state.parentId = parent.divisionId || parent.id; state.parentName = parent.name; state.grandparentId = parent.organizationId || parent.id; }

    setModal(state);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      let url = "", method = "POST";

      if (modal.mode === "ENTITY") {
        url = "/api/admin/entities";
        if (modal.action === "EDIT") { url = `/api/admin/entities/${modal.data.id}`; method = "PUT"; }
      } else if (modal.mode === "ORG") {
        url = "/api/admin/organizations";
        if (modal.action === "EDIT") { url = `/api/admin/organizations/${modal.data.id}`; method = "PUT"; }
      } else if (modal.mode === "DIV") {
        url = "/api/admin/divisions";
        if (modal.action === "EDIT") { url = `/api/admin/divisions/${modal.data.id}`; method = "PUT"; }
      } else if (modal.mode === "SERVICE") {
        url = "/api/admin/services";
        if (modal.action === "EDIT") { url = `/api/admin/services/${modal.data.id}`; method = "PUT"; }
      }

      const body: any = { ...form };
      if (modal.mode === "ORG" && modal.action === "CREATE") body.entityId = modal.parentId;
      if (modal.mode === "DIV" && modal.action === "CREATE") body.organizationId = modal.parentId;

      if (modal.mode === "SERVICE" && modal.action === "CREATE") {
        body.divisionId = modal.parentId;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) { const err = await res.json(); setError(err.error || "Erreur"); return; }

      setModal({ ...modal, show: false });
      loadTree();
    } catch { setError("Erreur réseau"); }
    finally { setSaving(false); }
  }

  async function deactivate(mode: string, id: string) {
    try {
      const map: Record<string, string> = { ENTITY: "entities", ORG: "organizations", DIV: "divisions", SERVICE: "services" };
      const url = `/api/admin/${map[mode]}/${id}`;
      await fetch(url, { method: "DELETE" });
      loadTree();
    } catch {}
  }

  if (loading) return <div className="text-center py-12 text-muted">Chargement...</div>;

  const modalTitle = () => {
    const labels: Record<string, string> = { ENTITY: "Entité", ORG: "Organisation", DIV: "Division", SERVICE: "Service" };
    const act = modal.action === "CREATE" ? "Nouvelle" : "Modifier";
    const suffix = modal.action === "CREATE" && modal.parentName ? ` dans ${modal.parentName}` : "";
    return `${act} ${labels[modal.mode]}${suffix}`;
  };

  const showDescription = modal.mode !== "SERVICE" || modal.action === "CREATE";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Entités</h1>
          <p className="text-muted">Gestion des entités, organisations, divisions et services</p>
        </div>
        <button onClick={() => openModal("ENTITY", "CREATE")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
          <Plus className="h-4 w-4" /> Nouvelle entité
        </button>
      </div>

      {entities.length === 0 ? (
        <div className="text-center py-12 text-muted text-sm">Aucune entité configurée</div>
      ) : (
        <div className="space-y-4">
          {entities.map(entity => (
            <div key={entity.id} className="bg-white rounded-xl border border-border overflow-hidden">
              {/* Entity Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 border-b border-border">
                <div className="flex items-center gap-3">
                  <button onClick={() => toggle(`entity-${entity.id}`)} className="p-0.5 rounded hover:bg-zinc-200">
                    {expanded[`entity-${entity.id}`] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  <Building2 className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{entity.name}</span>
                      <span className="text-xs text-muted font-mono">({entity.code})</span>
                      {!entity.isActive && <span className="text-xs text-red-500 font-medium">Inactif</span>}
                    </div>
                    {entity.description && <p className="text-xs text-muted">{entity.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openModal("ORG", "CREATE", entity)}
                    className="p-1.5 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground" title="Ajouter une organisation">
                    <Plus className="h-4 w-4" />
                  </button>
                  <button onClick={() => openModal("ENTITY", "EDIT", null, entity)}
                    className="p-1.5 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground" title="Modifier">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => deactivate("ENTITY", entity.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600" title="Désactiver">
                    <Ban className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Organizations */}
              {expanded[`entity-${entity.id}`] && (
                <div className="divide-y divide-border">
                  {entity.organizations.length === 0 ? (
                    <div className="px-8 py-4 text-sm text-muted">Aucune organisation</div>
                  ) : entity.organizations.map(org => (
                    <div key={org.id}>
                      {/* Org Row */}
                      <div className="px-8 py-3 flex items-center justify-between hover:bg-zinc-50">
                        <div className="flex items-center gap-3 min-w-0">
                          <button onClick={() => toggle(`org-${org.id}`)} className="p-0.5 rounded hover:bg-zinc-200 shrink-0">
                            {expanded[`org-${org.id}`] ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{org.name}</span>
                              <span className="text-xs text-muted font-mono">({org.code})</span>
                              {!org.isActive && <span className="text-xs text-red-500 font-medium">Inactif</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => openModal("DIV", "CREATE", { ...org, entityId: entity.id })}
                            className="p-1 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground" title="Ajouter une division">
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => openModal("ORG", "EDIT", null, org)}
                            className="p-1 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deactivate("ORG", org.id)}
                            className="p-1 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Divisions */}
                      {expanded[`org-${org.id}`] && (
                        <div className="bg-zinc-50/50">
                          {org.divisions.length === 0 ? (
                            <div className="px-12 py-3 text-sm text-muted">Aucune division</div>
                          ) : org.divisions.map(div => (
                            <div key={div.id}>
                              {/* Division Row */}
                              <div className="px-12 py-3 flex items-center justify-between border-t border-border hover:bg-zinc-50">
                                <div className="flex items-center gap-3 min-w-0">
                                  <button onClick={() => toggle(`div-${div.id}`)} className="p-0.5 rounded hover:bg-zinc-200 shrink-0">
                                    {expanded[`div-${div.id}`] ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                                  </button>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium">{div.name}</span>
                                      <span className="text-xs text-muted font-mono">({div.code})</span>
                                      {!div.isActive && <span className="text-xs text-red-500 font-medium">Inactif</span>}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button onClick={() => openModal("SERVICE", "CREATE", { ...div, divisionId: div.id, organizationId: org.id })}
                                    className="p-1 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground" title="Ajouter un service">
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                  <button onClick={() => openModal("DIV", "EDIT", null, div)}
                                    className="p-1 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground">
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button onClick={() => deactivate("DIV", div.id)}
                                    className="p-1 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                                    <Ban className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Services */}
                              {expanded[`div-${div.id}`] && (
                                <div className="bg-white/50">
                                  {div.services.length === 0 ? (
                                    <div className="px-16 py-3 text-sm text-muted">Aucun service</div>
                                  ) : div.services.map(srv => (
                                    <div key={srv.id} className="px-16 py-3 flex items-center justify-between border-t border-border hover:bg-zinc-50">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-sm font-medium">{srv.name}</span>
                                        <span className="text-xs text-muted font-mono">({srv.code})</span>
                                        {!srv.isActive && <span className="text-xs text-red-500 font-medium">Inactif</span>}
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button onClick={() => openModal("SERVICE", "EDIT", null, srv)}
                                          className="p-1 rounded-lg hover:bg-zinc-200 text-muted hover:text-foreground">
                                          <Pencil className="h-3.5 w-3.5" />
                                        </button>
                                        <button onClick={() => deactivate("SERVICE", srv.id)}
                                          className="p-1 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                                          <Ban className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setModal({ ...modal, show: false })}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{modalTitle()}</h3>
              <button onClick={() => setModal({ ...modal, show: false })} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Code</label>
                <input type="text" required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nom</label>
                <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              {showDescription && (
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
              )}
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModal({ ...modal, show: false })}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={saving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {saving ? "Enregistrement..." : modal.action === "CREATE" ? "Créer" : "Modifier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
