"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export default function StatusFilter({ statuses, statusLabels }: {
  statuses: string[];
  statusLabels: Record<string, string>;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "TOUS") {
      params.delete("status");
    } else {
      params.set("status", value);
    }
    startTransition(() => {
      router.push(`/dashboard/dossiers?${params.toString()}`);
    });
  }

  return (
    <select
      defaultValue={searchParams.get("status") || "TOUS"}
      onChange={(e) => handleChange(e.target.value)}
      disabled={pending}
      className="rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light cursor-pointer"
    >
      {statuses.map((s) => (
        <option key={s} value={s}>{statusLabels[s]}</option>
      ))}
    </select>
  );
}
