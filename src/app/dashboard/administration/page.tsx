"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, X, Search, Building2, Layers, GitBranch, Briefcase, ShieldCheck, FolderKey } from "lucide-react";
import { MODULES } from "@/lib/access";
import { getGedDestinationByKey } from "@/lib/ged-destinations";

const administrationDestination = getGedDestinationByKey("administration");

interface UserData {
  id: string;
  login: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  isActive: boolean;
  role: string;
  confidentialityLevel: number;
  visibilityLevel: number;
  modules: string[] | null;
  serviceAccess: { serviceId: string }[];
  service: { id: string; name: string; division: { id: string; name: string; organization: { id: string; name: string; entity: { id: string; name: string } } } };
}

interface EntityNode {
  id: string; name: string;
  organizations: { id: string; name: string; divisions: { id: string; name: string; services: { id: string; name: string }[] }[] }[];
}

interface CascadeState {
  entityId: string;
  orgId: string;
  divisionId: string;
  serviceId: string;
}

export default function AdministrationPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [entities, setEntities] = useState<EntityNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    login: "", email: "", password: "", firstName: "", lastName: "", phone: "",
    role: "USER", serviceId: "", confidentialityLevel: 1, visibilityLevel: 5,
    modules: null as string[] | null, serviceAccessIds: [] as string[],
  });

  const [cascade, setCascade] = useState<CascadeState>({
    entityId: "", orgId: "", divisionId: "", serviceId: "",
  });

  const currentEntity = entities.find(e => e.id === cascade.entityId);
  const currentOrg = currentEntity?.organizations.find(o => o.id === cascade.orgId);
  const currentDivision = currentOrg?.divisions.find(d => d.id === cascade.divisionId);

  const allServices = entities.flatMap(e =>
    e.organizations.flatMap(o =>
      o.divisions.flatMap(d =>
        d.services.map(s => ({ id: s.id, label: `${e.name} > ${o.name} > ${d.name} > ${s.name}` }))
      )
    )
  );

  const [scopeMode, setScopeModeState] = useState<"own" | "all" | "custom">("own");

  function setScopeMode(mode: "own" | "all" | "custom") {
    setScopeModeState(mode);
    setForm(f => ({
      ...f,
      serviceAccessIds: mode === "own" ? [] : mode === "all" ? allServices.map(s => s.id) : f.serviceAccessIds,
    }));
  }

  async function fetchAdminData() {
    try {
      const [uRes, eRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/entities"),
      ]);
      if (uRes.status === 403) return null;
      return {
        users: await uRes.json() as UserData[],
        entities: await eRes.json() as EntityNode[],
      };
    } catch {
      return null;
    }
  }

  async function loadData() {
    const data = await fetchAdminData();
    if (data) {
      setUsers(data.users);
      setEntities(data.entities);
    }
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      const data = await fetchAdminData();
      if (!cancelled) {
        if (data) {
          setUsers(data.users);
          setEntities(data.entities);
        }
        setLoading(false);
      }
    }

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setEditUser(null);
    setForm({ login: "", email: "", password: "", firstName: "", lastName: "", phone: "", role: "USER", serviceId: "", confidentialityLevel: 1, visibilityLevel: 5, modules: null, serviceAccessIds: [] });
    setCascade({ entityId: "", orgId: "", divisionId: "", serviceId: "" });
    setScopeModeState("own");
    setError("");
    setShowModal(true);
  }

  function openEdit(u: UserData) {
    setEditUser(u);
    setForm({
      login: u.login, email: u.email, password: "",
      firstName: u.firstName, lastName: u.lastName, phone: u.phone || "",
      role: u.role, serviceId: u.service.id, confidentialityLevel: u.confidentialityLevel, visibilityLevel: u.visibilityLevel,
      modules: u.modules, serviceAccessIds: (u.serviceAccess || []).map(a => a.serviceId),
    });
    setCascade({
      entityId: u.service?.division?.organization?.entity?.id || "",
      orgId: u.service?.division?.organization?.id || "",
      divisionId: u.service?.division?.id || "",
      serviceId: u.service.id,
    });
    const accessCount = (u.serviceAccess || []).length;
    setScopeModeState(accessCount === 0 ? "own" : "custom");
    setError("");
    setShowModal(true);
  }

  function updateCascade(field: keyof CascadeState, value: string) {
    const next: CascadeState = { ...cascade, [field]: value };
    if (field === "entityId") { next.orgId = ""; next.divisionId = ""; next.serviceId = ""; }
    else if (field === "orgId") { next.divisionId = ""; next.serviceId = ""; }
    else if (field === "divisionId") { next.serviceId = ""; }
    setCascade(next);
    setForm(f => ({ ...f, serviceId: next.serviceId }));
  }

  function selectService(svcId: string) {
    setCascade(c => ({ ...c, serviceId: svcId }));
    setForm(f => ({ ...f, serviceId: svcId }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const url = editUser ? `/api/admin/users/${editUser.id}` : "/api/admin/users";
      const method = editUser ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }

      setShowModal(false);
      loadData();
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(u: UserData) {
    try {
      await fetch(`/api/admin/users/${u.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      loadData();
    } catch {}
  }

  const filtered = users.filter(u =>
    `${u.firstName} ${u.lastName} ${u.email} ${u.login}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-center py-12 text-muted">Chargement...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Administration</h1>
          <p className="text-muted">{administrationDestination?.description}</p>
        </div>
        <button onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
          <Plus className="h-4 w-4" /> Nouvel utilisateur
        </button>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
        <input type="text" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full rounded-lg border border-border pl-9 pr-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted bg-zinc-50">
              <th className="px-6 py-3 font-medium">Nom</th>
              <th className="px-6 py-3 font-medium">Login</th>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Entité / Organisation / Division / Service</th>
              <th className="px-6 py-3 font-medium">Rôle</th>
              <th className="px-6 py-3 font-medium">Droits</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id} className="border-b border-border hover:bg-zinc-50">
                <td className="px-6 py-3 font-medium">{u.firstName} {u.lastName}</td>
                <td className="px-6 py-3 text-muted">{u.login}</td>
                <td className="px-6 py-3 text-muted">{u.email}</td>
                <td className="px-6 py-3 text-xs text-muted">
                  {u.service?.division?.organization?.entity?.name} / {u.service?.division?.organization?.name} / {u.service?.division?.name} / {u.service?.name}
                </td>
                <td className="px-6 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    u.role === "ADMIN" ? "bg-purple-50 text-purple-600" :
                    u.role === "SUPERVISOR" ? "bg-blue-50 text-blue-600" :
                    "bg-zinc-50 text-zinc-600"
                  }`}>{u.role}</span>
                </td>
                <td className="px-6 py-3 text-xs text-muted">
                  <div>{u.modules ? `${u.modules.length}/${MODULES.length} modules` : "Tous les modules"}</div>
                  <div>{u.serviceAccess.length > 0 ? `+ ${u.serviceAccess.length} service(s)` : "Son service uniquement"}</div>
                </td>
                <td className="px-6 py-3">
                  <button onClick={() => toggleStatus(u)}
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.isActive ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                    }`}>{u.isActive ? "Actif" : "Inactif"}</button>
                </td>
                <td className="px-6 py-3 text-right">
                  <button onClick={() => openEdit(u)}
                    className="p-1.5 rounded-lg hover:bg-zinc-50 text-muted hover:text-foreground">
                    <Pencil className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-3xl mx-4 shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{editUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Prénom</label>
                  <input type="text" required value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Nom</label>
                  <input type="text" required value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Login</label>
                  <input type="text" required value={form.login} onChange={e => setForm({ ...form, login: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mot de passe {editUser && "(laisser vide pour conserver)"}</label>
                <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Téléphone</label>
                <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Rôle</label>
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                  <option value="USER">Utilisateur</option>
                  <option value="SUPERVISOR">Superviseur</option>
                  <option value="ADMIN">Administrateur</option>
                </select>
              </div>

              <div className="border-t border-border pt-3 space-y-4">
                <div>
                  <p className="text-xs text-muted mb-2 flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Modules disponibles</p>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={form.modules === null}
                        onChange={e => setForm(f => ({ ...f, modules: e.target.checked ? null : [] }))} />
                      Tous les modules (recommandé)
                    </label>
                    {form.modules !== null && (
                      <button type="button" onClick={() => setForm(f => ({ ...f, modules: MODULES.map(m => m.key) }))}
                        className="text-xs text-primary hover:underline">Tout cocher</button>
                    )}
                  </div>
                  {form.modules !== null ? (
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 max-h-40 overflow-y-auto rounded-lg border border-border p-2.5">
                      {MODULES.map(m => (
                        <label key={m.key} className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="checkbox" checked={(form.modules as string[]).includes(m.key)}
                            onChange={e => setForm(f => ({
                              ...f,
                              modules: e.target.checked
                                ? [...(f.modules || []), m.key]
                                : (f.modules || []).filter(k => k !== m.key),
                            }))} />
                          <span className="truncate">{m.label}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">L&apos;utilisateur a accès à tous les modules de son rôle.</p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-muted mb-2 flex items-center gap-1.5"><FolderKey className="h-3.5 w-3.5" /> Périmètre dossiers (services)</p>
                  <div className="flex gap-2 mb-2">
                    <label className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${scopeMode === "own" ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:bg-zinc-50"}`}>
                      <input type="radio" name="scope" className="hidden" checked={scopeMode === "own"} onChange={() => setScopeMode("own")} />
                      Son service uniquement
                    </label>
                    <label className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${scopeMode === "all" ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:bg-zinc-50"}`}>
                      <input type="radio" name="scope" className="hidden" checked={scopeMode === "all"} onChange={() => setScopeMode("all")} />
                      Tous les services
                    </label>
                    <label className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${scopeMode === "custom" ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:bg-zinc-50"}`}>
                      <input type="radio" name="scope" className="hidden" checked={scopeMode === "custom"} onChange={() => setScopeMode("custom")} />
                      Choisir les services
                    </label>
                  </div>
                  {scopeMode === "custom" ? (
                    <div className="max-h-40 overflow-y-auto rounded-lg border border-border p-2.5 space-y-1.5">
                      {allServices.map(s => (
                        <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="checkbox" checked={form.serviceAccessIds.includes(s.id)}
                            onChange={e => setForm(f => ({
                              ...f,
                              serviceAccessIds: e.target.checked
                                ? [...f.serviceAccessIds, s.id]
                                : f.serviceAccessIds.filter(id => id !== s.id),
                            }))} />
                          <span className="truncate">{s.label}</span>
                        </label>
                      ))}
                      {allServices.length === 0 && <p className="text-xs text-muted">Aucun service disponible.</p>}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      {scopeMode === "own" ? "L'utilisateur ne verra que les dossiers de son service de rattachement." : "L'utilisateur verra les dossiers de tous les services."}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-xs text-muted mb-3 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Rattachement hiérarchique</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1 flex items-center gap-1"><Building2 className="h-3 w-3" /> Entité</label>
                    <select value={cascade.entityId} onChange={e => updateCascade("entityId", e.target.value)}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light">
                      <option value="">Sélectionner...</option>
                      {entities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 flex items-center gap-1"><Layers className="h-3 w-3" /> Organisation</label>
                    <select value={cascade.orgId} onChange={e => updateCascade("orgId", e.target.value)} disabled={!cascade.entityId}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light disabled:opacity-50">
                      <option value="">Sélectionner...</option>
                      {currentEntity?.organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 flex items-center gap-1"><GitBranch className="h-3 w-3" /> Division</label>
                    <select value={cascade.divisionId} onChange={e => updateCascade("divisionId", e.target.value)} disabled={!cascade.orgId}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light disabled:opacity-50">
                      <option value="">Sélectionner...</option>
                      {currentOrg?.divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 flex items-center gap-1"><Briefcase className="h-3 w-3" /> Service</label>
                    <select required value={cascade.serviceId} onChange={e => selectService(e.target.value)} disabled={!cascade.divisionId}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light disabled:opacity-50">
                      <option value="">Sélectionner...</option>
                      {currentDivision?.services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Niveau confidentialité (1-9)</label>
                  <input type="number" min={1} max={9} value={form.confidentialityLevel} onChange={e => setForm({ ...form, confidentialityLevel: parseInt(e.target.value) || 1 })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Niveau visibilité (1-9)</label>
                  <input type="number" min={1} max={9} value={form.visibilityLevel} onChange={e => setForm({ ...form, visibilityLevel: parseInt(e.target.value) || 5 })}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={saving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {saving ? "Enregistrement..." : editUser ? "Mettre à jour" : "Créer l'utilisateur"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
