"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

interface DashboardFiltersProps {
  statuses: string[];
  statusLabels: Record<string, string>;
  priorities: { id: string; name: string }[];
  currentParams: Record<string, string | undefined>;
}

export default function DashboardFilters({
  statuses, statusLabels, priorities, currentParams,
}: DashboardFiltersProps) {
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
    params.delete("page");
    startTransition(() => {
      router.push(`/dashboard?${params.toString()}`);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <select
        defaultValue={currentParams.status || "ALL"}
        onChange={(e) => updateFilter("status", e.target.value, "ALL")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-2 py-1 text-xs outline-none focus:border-primary-light cursor-pointer"
      >
        {statuses.map((s) => (
          <option key={s} value={s}>{statusLabels[s]}</option>
        ))}
      </select>

      <select
        defaultValue={currentParams.priority || "ALL"}
        onChange={(e) => updateFilter("priority", e.target.value, "ALL")}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-2 py-1 text-xs outline-none focus:border-primary-light cursor-pointer"
      >
        <option value="ALL">Toutes priorités</option>
        {priorities.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </div>
  );
}
