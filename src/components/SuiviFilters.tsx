"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

interface SuiviFiltersProps {
  statuses: string[];
  statusLabels: Record<string, string>;
  priorities: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  genres: { id: string; name: string }[];
  currentParams: Record<string, string | undefined>;
}

export default function SuiviFilters({
  statuses, statusLabels, priorities, categories, genres, currentParams,
}: SuiviFiltersProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function updateFilter(key: string, value: string, defaultValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === defaultValue) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    startTransition(() => {
      router.push(`/dashboard/dossiers/suivi?${params.toString()}`);
    });
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <select
        defaultValue={currentParams.status || "TOUS"}
        onChange={(e) => updateFilter("status", e.target.value, "TOUS")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer"
      >
        {statuses.map((s) => (
          <option key={s} value={s}>{statusLabels[s]}</option>
        ))}
      </select>

      <select
        defaultValue={currentParams.priority || "ALL"}
        onChange={(e) => updateFilter("priority", e.target.value, "ALL")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer"
      >
        <option value="ALL">Toutes priorités</option>
        {priorities.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>

      <select
        defaultValue={currentParams.category || "ALL"}
        onChange={(e) => updateFilter("category", e.target.value, "ALL")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer"
      >
        <option value="ALL">Toutes catégories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>

      <select
        defaultValue={currentParams.genre || "ALL"}
        onChange={(e) => updateFilter("genre", e.target.value, "ALL")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer"
      >
        <option value="ALL">Tous genres</option>
        {genres.map((g) => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
    </div>
  );
}
