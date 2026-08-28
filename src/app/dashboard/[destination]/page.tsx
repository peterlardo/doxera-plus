import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileClock,
  GitBranch,
  MessageSquare,
  Search,
  ScanLine,
  Settings,
  Share2,
  ShieldCheck,
  Tags,
  Upload,
  Users,
} from "lucide-react";
import { getGedDestinationByPath } from "@/lib/ged-destinations";

const destinationIcons: Record<string, typeof Upload> = {
  acquisition: Upload,
  organisation: Tags,
  numerisation: ScanLine,
  recherche: Search,
  versions: FileClock,
  previsualisation: Eye,
  partage: Share2,
  collaboration: MessageSquare,
  workflows: GitBranch,
  securite: ShieldCheck,
  archives: Archive,
  administration: Users,
};

export default async function GedDestinationPage({
  params,
}: {
  params: Promise<{ destination: string }>;
}) {
  const { destination } = await params;
  const data = getGedDestinationByPath(`/dashboard/${destination}`);

  if (!data) notFound();

  const Icon = destinationIcons[data.key] ?? Settings;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{data.label}</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted">{data.description}</p>
          </div>
        </div>

        <Link
          href="/dashboard/dossiers"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-zinc-50"
        >
          Mes dossiers
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold">Capacités</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.features.map((feature) => (
            <div key={feature} className="flex items-center gap-3 rounded-lg border border-border bg-white px-3 py-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span className="text-sm font-medium">{feature}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
