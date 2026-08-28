"use client";

import type { ChangeEvent, DragEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  FolderOpen,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { DOCUMENT_ACCEPT, ALLOWED_DOCUMENT_TYPES, MAX_DOCUMENT_FILE_SIZE } from "@/lib/document-types";
import { getGedDestinationByKey } from "@/lib/ged-destinations";
import { cn } from "@/lib/utils";

const acquisitionDestination = getGedDestinationByKey("acquisition");

interface DossierOption {
  id: string;
  reference: string;
  title: string;
  status: string;
  createdAt: string;
  service: {
    name: string;
  };
  _count: {
    documents: number;
  };
}

type UploadStatus = "pending" | "uploading" | "done" | "error";

interface QueuedFile {
  id: string;
  file: File;
  status: UploadStatus;
  error?: string;
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} o`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} Ko`;
  return `${(size / 1024 / 1024).toFixed(1)} Mo`;
}

function validateClientFile(file: File) {
  if (file.size > MAX_DOCUMENT_FILE_SIZE) return "Max 50 Mo";
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) return "Type non autorisé";
  return undefined;
}

function createQueuedFile(file: File): QueuedFile {
  const error = validateClientFile(file);

  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
    file,
    status: error ? "error" : "pending",
    error,
  };
}

async function readApiError(response: Response) {
  try {
    const data = await response.json() as { error?: string };
    return data.error || "Import impossible";
  } catch {
    return "Import impossible";
  }
}

export default function AcquisitionPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dossiers, setDossiers] = useState<DossierOption[]>([]);
  const [selectedDossierId, setSelectedDossierId] = useState("");
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [description, setDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [loadingDossiers, setLoadingDossiers] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const selectedDossier = useMemo(
    () => dossiers.find((dossier) => dossier.id === selectedDossierId),
    [dossiers, selectedDossierId]
  );
  const pendingFiles = queuedFiles.filter((item) => item.status === "pending");
  const validFileCount = queuedFiles.filter((item) => item.status !== "error").length;
  const completedCount = queuedFiles.filter((item) => item.status === "done").length;
  const canUpload = !!selectedDossierId && pendingFiles.length > 0 && !uploading;

  useEffect(() => {
    let cancelled = false;

    async function loadDossiers() {
      try {
        const response = await fetch("/api/acquisition/dossiers");
        if (!response.ok) throw new Error(await readApiError(response));
        const data = await response.json() as DossierOption[];

        if (!cancelled) {
          setDossiers(data);
          setSelectedDossierId((current) => current || data[0]?.id || "");
          setLoadingDossiers(false);
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(fetchError instanceof Error ? fetchError.message : "Chargement impossible");
          setLoadingDossiers(false);
        }
      }
    }

    void loadDossiers();

    return () => {
      cancelled = true;
    };
  }, []);

  function addFiles(files: FileList | File[]) {
    const nextFiles = Array.from(files).map(createQueuedFile);
    if (nextFiles.length === 0) return;
    setQueuedFiles((current) => [...current, ...nextFiles]);
    setError("");
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
  }

  function handleDragLeave(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    addFiles(event.dataTransfer.files);
  }

  function removeFile(fileId: string) {
    setQueuedFiles((current) => current.filter((item) => item.id !== fileId));
  }

  function updateFileStatus(fileId: string, status: UploadStatus, fileError?: string) {
    setQueuedFiles((current) =>
      current.map((item) =>
        item.id === fileId ? { ...item, status, error: fileError } : item
      )
    );
  }

  async function uploadFile(item: QueuedFile) {
    updateFileStatus(item.id, "uploading");

    const formData = new FormData();
    formData.append("dossierId", selectedDossierId);
    formData.append("file", item.file);
    if (description.trim()) formData.append("description", description.trim());

    const response = await fetch("/api/acquisition/import", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      updateFileStatus(item.id, "error", await readApiError(response));
      return false;
    }

    updateFileStatus(item.id, "done");
    return true;
  }

  async function handleUpload() {
    if (!selectedDossierId) {
      setError("Sélectionnez un dossier cible");
      return;
    }
    if (pendingFiles.length === 0) {
      setError("Ajoutez au moins un fichier valide");
      return;
    }

    setUploading(true);
    setError("");

    let hasFailure = false;
    for (const item of pendingFiles) {
      const success = await uploadFile(item);
      if (!success) hasFailure = true;
    }

    setUploading(false);
    if (hasFailure) {
      setError("Certains fichiers n'ont pas été importés");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Acquisition</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">{acquisitionDestination?.description}</p>
        </div>
        {selectedDossier && (
          <Link
            href={`/dashboard/dossiers/${selectedDossier.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-50"
          >
            <FolderOpen className="h-4 w-4" />
            Ouvrir le dossier
          </Link>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-4 rounded-lg border border-border bg-white p-5">
          <div>
            <label htmlFor="dossierId" className="block text-sm font-medium mb-1">
              Dossier cible
            </label>
            <select
              id="dossierId"
              value={selectedDossierId}
              onChange={(event) => setSelectedDossierId(event.target.value)}
              disabled={loadingDossiers || dossiers.length === 0}
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light disabled:opacity-60"
            >
              {loadingDossiers && <option>Chargement...</option>}
              {!loadingDossiers && dossiers.length === 0 && <option>Aucun dossier disponible</option>}
              {dossiers.map((dossier) => (
                <option key={dossier.id} value={dossier.id}>
                  {dossier.reference} - {dossier.title}
                </option>
              ))}
            </select>
          </div>

          {selectedDossier && (
            <div className="grid gap-3 rounded-lg border border-border bg-zinc-50 px-4 py-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted">Service</p>
                <p className="font-medium truncate">{selectedDossier.service.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Statut</p>
                <p className="font-medium">{selectedDossier.status}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Documents</p>
                <p className="font-medium">{selectedDossier._count.documents + completedCount}</p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-1">
              Description commune
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
              placeholder="Optionnelle"
            />
          </div>

          <input
            ref={inputRef}
            type="file"
            multiple
            accept={DOCUMENT_ACCEPT}
            onChange={handleInputChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "flex min-h-56 w-full flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors",
              dragActive
                ? "border-primary bg-primary/5 text-primary"
                : "border-border bg-zinc-50 text-muted hover:border-primary-light hover:bg-white"
            )}
          >
            <Upload className="mb-3 h-8 w-8" />
            <span className="text-sm font-semibold text-foreground">Glisser-déposer</span>
            <span className="mt-1 text-xs">Sélectionner des fichiers</span>
          </button>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">{validFileCount} fichier(s) prêt(s)</p>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!canUpload}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              Importer
            </button>
          </div>
        </section>

        <aside className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Fichiers</h2>
            {queuedFiles.length > 0 && (
              <button
                type="button"
                onClick={() => setQueuedFiles((current) => current.filter((item) => item.status === "uploading"))}
                disabled={uploading}
                className="text-xs font-medium text-muted hover:text-foreground disabled:opacity-50"
              >
                Effacer
              </button>
            )}
          </div>

          <div className="space-y-2">
            {queuedFiles.length === 0 ? (
              <div className="rounded-lg border border-border bg-white px-4 py-8 text-center text-sm text-muted">
                Aucun fichier
              </div>
            ) : (
              queuedFiles.map((item) => (
                <div key={item.id} className="rounded-lg border border-border bg-white px-3 py-3">
                  <div className="flex items-start gap-3">
                    <FileUp className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.file.name}</p>
                      <p className="text-xs text-muted">{formatFileSize(item.file.size)}</p>
                      {item.error && <p className="mt-1 text-xs text-red-600">{item.error}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.status === "uploading" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                      {item.status === "done" && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                      {item.status === "error" && <AlertCircle className="h-4 w-4 text-red-600" />}
                      {item.status !== "uploading" && (
                        <button
                          type="button"
                          onClick={() => removeFile(item.id)}
                          className="rounded p-1 text-muted hover:bg-zinc-50 hover:text-foreground"
                          aria-label={`Retirer ${item.file.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
