"use client";

import { useEffect, useState } from "react";
import { Users, Plus, X, Trash2, UserPlus, UserMinus, ChevronLeft } from "lucide-react";

interface GroupMember {
  id: string;
  user: { id: string; firstName: string; lastName: string; email: string };
}

interface GroupData {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  members: GroupMember[];
}

interface SimpleUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export default function GroupesPage() {
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupData | null>(null);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({ name: "", description: "" });

  async function loadGroups() {
    try {
      const res = await fetch("/api/admin/groups");
      if (res.status === 403) return;
      setGroups(await res.json());
    } catch {} finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadGroups(); }, []);

  function openCreate() {
    setForm({ name: "", description: "" });
    setError("");
    setShowCreateModal(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Erreur");
        return;
      }
      setShowCreateModal(false);
      loadGroups();
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  async function openDetail(group: GroupData) {
    try {
      const res = await fetch(`/api/admin/groups/${group.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedGroup(data);
        setShowDetailModal(true);
      }
    } catch {}
  }

  async function handleDelete(groupId: string) {
    if (!confirm("Supprimer ce groupe ?")) return;
    try {
      const res = await fetch(`/api/admin/groups/${groupId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Erreur");
        return;
      }
      loadGroups();
      if (selectedGroup?.id === groupId) {
        setShowDetailModal(false);
        setSelectedGroup(null);
      }
    } catch {}
  }

  async function openAddMember() {
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const allUsers: SimpleUser[] = await res.json();
        const memberIds = new Set(selectedGroup?.members.map(m => m.user.id) || []);
        setUsers(allUsers.filter(u => !memberIds.has(u.id)));
      }
    } catch {}
    setShowAddMemberModal(true);
  }

  async function handleAddMember(userId: string) {
    if (!selectedGroup) return;
    try {
      const res = await fetch(`/api/admin/groups/${selectedGroup.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        const data = await fetch(`/api/admin/groups/${selectedGroup.id}`);
        if (data.ok) setSelectedGroup(await data.json());
        setShowAddMemberModal(false);
      } else {
        const err = await res.json();
        alert(err.error || "Erreur");
      }
    } catch {}
  }

  async function handleRemoveMember(userId: string) {
    if (!selectedGroup) return;
    try {
      await fetch(`/api/admin/groups/${selectedGroup.id}/members/${userId}`, { method: "DELETE" });
      setSelectedGroup({
        ...selectedGroup,
        members: selectedGroup.members.filter(m => m.user.id !== userId),
      });
    } catch {}
  }

  if (loading) return <div className="text-center py-12 text-muted">Chargement...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Groupes</h1>
          <p className="text-muted">Gestion des groupes d'utilisateurs</p>
        </div>
        <button onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light">
          <Plus className="h-4 w-4" /> Nouveau groupe
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {groups.map(group => (
          <div key={group.id}
            className="bg-white rounded-xl border border-border p-5 hover:shadow-sm transition-shadow cursor-pointer"
            onClick={() => openDetail(group)}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">{group.name}</h3>
              </div>
              <button onClick={e => { e.stopPropagation(); handleDelete(group.id); }}
                className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {group.description && (
              <p className="text-sm text-muted mb-3 line-clamp-2">{group.description}</p>
            )}
            <p className="text-xs text-muted">{group.members.length} membre{group.members.length > 1 ? "s" : ""}</p>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted">
            Aucun groupe pour le moment
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Nouveau groupe</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nom</label>
                <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light" />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">Annuler</button>
                <button type="submit" disabled={saving}
                  className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50">
                  {saving ? "Création..." : "Créer le groupe"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => { setShowDetailModal(false); setSelectedGroup(null); }}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 shadow-xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <button onClick={() => { setShowDetailModal(false); setSelectedGroup(null); }}
                  className="p-1 rounded-lg hover:bg-zinc-50">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h3 className="text-lg font-semibold">{selectedGroup.name}</h3>
              </div>
              <button onClick={() => handleDelete(selectedGroup.id)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {selectedGroup.description && (
              <p className="text-sm text-muted mb-4">{selectedGroup.description}</p>
            )}

            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium">Membres ({selectedGroup.members.length})</p>
              <button onClick={openAddMember}
                className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary-light font-medium">
                <UserPlus className="h-4 w-4" /> Ajouter
              </button>
            </div>

            <div className="space-y-2">
              {selectedGroup.members.map(member => (
                <div key={member.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{member.user.firstName} {member.user.lastName}</p>
                    <p className="text-xs text-muted">{member.user.email}</p>
                  </div>
                  <button onClick={() => handleRemoveMember(member.user.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-muted hover:text-red-600">
                    <UserMinus className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {selectedGroup.members.length === 0 && (
                <p className="text-sm text-muted text-center py-4">Aucun membre</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowAddMemberModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl max-h-[70vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Ajouter un membre</h3>
              <button onClick={() => setShowAddMemberModal(false)} className="p-1 rounded-lg hover:bg-zinc-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              {users.map(user => (
                <button key={user.id} onClick={() => handleAddMember(user.id)}
                  className="w-full flex items-center justify-between rounded-lg border border-border px-3 py-2 text-left hover:bg-zinc-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-muted">{user.email}</p>
                  </div>
                  <UserPlus className="h-4 w-4 text-primary shrink-0" />
                </button>
              ))}
              {users.length === 0 && (
                <p className="text-sm text-muted text-center py-4">Tous les utilisateurs sont déjà membres</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
