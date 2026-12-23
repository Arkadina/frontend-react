import { type DragEvent, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileCheck2, FileText, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import {
  adminKeys,
  examFileUrl,
  fetchExamFiles,
  removeExamFile,
  uploadExamFile,
  type ExamFile,
  type ExamFileKind,
} from "@/pages/admin/lib/api";
import { ConfirmDialog, FormSection } from "@/pages/admin/components/form";

const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";
const MAX_BYTES = 50 * 1024 * 1024;

const SLOTS: { kind: ExamFileKind; label: string; icon: typeof FileText }[] = [
  { kind: "prova", label: "Prova", icon: FileText },
  { kind: "gabarito", label: "Gabarito", icon: FileCheck2 },
];

export function ExamFilesSection({ examId }: { examId: string }) {
  const queryKey = adminKeys.examFiles(examId);
  const { data: files, isLoading } = useQuery({ queryKey, queryFn: () => fetchExamFiles(examId) });

  return (
    <FormSection title="Arquivos" description="PDF (ou imagem) da prova e do gabarito oficial. Até 50 MB cada.">
      <div className="grid gap-3 md:grid-cols-2">
        {SLOTS.map((slot) =>
          isLoading ? (
            <Skeleton key={slot.kind} className="h-[116px] rounded-xl" />
          ) : (
            <FileSlot key={slot.kind} examId={examId} {...slot} file={files?.[slot.kind] ?? null} />
          ),
        )}
      </div>
    </FormSection>
  );
}

function FileSlot({
  examId,
  kind,
  label,
  icon: Icon,
  file,
}: {
  examId: string;
  kind: ExamFileKind;
  label: string;
  icon: typeof FileText;
  file: ExamFile | null;
}) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: adminKeys.examFiles(examId) });

  async function upload(selected: File | undefined) {
    if (!selected) return;
    if (!ACCEPT.split(",").includes(selected.type)) {
      toast.error("Envie um PDF ou uma imagem (PNG, JPG, WEBP).");
      return;
    }
    if (selected.size > MAX_BYTES) {
      toast.error("Arquivo maior que 50 MB.");
      return;
    }

    setIsUploading(true);
    try {
      await uploadExamFile(examId, kind, selected, file);
      await refresh();
      toast.success(`${label} ${file ? "substituído" : "enviado"}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar o arquivo.");
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function open() {
    if (!file) return;
    // Open the tab synchronously so the popup blocker allows it, then point it at the signed URL.
    const tab = window.open("", "_blank");
    setIsOpening(true);
    try {
      const url = await examFileUrl(file.path);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      toast.error(error instanceof Error ? error.message : "Erro ao abrir o arquivo.");
    } finally {
      setIsOpening(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (!isUploading) upload(event.dataTransfer.files[0]);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card transition-all duration-200",
        isDragging ? "border-primary bg-primary/[0.04] ring-2 ring-primary/10" : "border-border hover:border-border/80",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(event) => upload(event.target.files?.[0])}
      />

      <div className="flex items-center gap-3 p-4">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
            file ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
            isDragging && "bg-primary-soft text-primary-soft-foreground",
          )}
        >
          {isUploading ? <Loader2 className="size-[18px] animate-spin" /> : <Icon className="size-[18px]" />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold tracking-tight text-foreground">{label}</p>

            {file && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                <span className="size-1.5 rounded-full bg-success" />
                Enviado
              </span>
            )}
          </div>

          {file ? (
            <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <span className="max-w-full truncate font-medium text-foreground/80">{file.name}</span>
              <span>·</span>
              <span>{formatSize(file.size)}</span>
              {formatDate(file.updatedAt) && (
                <>
                  <span>·</span>
                  <span>{formatDate(file.updatedAt)}</span>
                </>
              )}
            </div>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isDragging ? "Solte o arquivo para enviar" : "Nenhum arquivo adicionado"}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {file && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 px-2.5 text-muted-foreground"
              onClick={open}
              disabled={isOpening}
            >
              {isOpening ? <Loader2 className="size-3.5 animate-spin" /> : <ExternalLink className="size-3.5" />}
              <span className="hidden sm:inline">Abrir</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant={file ? "outline" : "default"}
            className="h-8 gap-1.5 px-3"
            onClick={() => inputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : file ? (
              <RefreshCw className="size-3.5" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {file ? "Substituir" : "Enviar arquivo"}
          </Button>

          {file && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmRemove(true)}
              disabled={isUploading}
              aria-label="Remover arquivo"
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {!file && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className={cn(
            "mx-3 mb-3 flex w-[calc(100%-1.5rem)] items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground transition-colors",
            isDragging
              ? "border-primary bg-primary/5 text-primary"
              : "border-border/80 hover:border-primary/50 hover:bg-muted/50 hover:text-foreground",
          )}
        >
          <Upload className="size-3.5" />
          <span>
            Arraste um arquivo ou <span className="font-semibold text-foreground">selecione no dispositivo</span>
          </span>
        </button>
      )}

      {file && (
        <ConfirmDialog
          open={confirmRemove}
          onOpenChange={setConfirmRemove}
          title={`Remover ${label.toLowerCase()}?`}
          confirmLabel="Remover"
          description={`O arquivo ${file.name} será apagado do storage.`}
          onConfirm={async () => {
            try {
              await removeExamFile(file.path);
              await refresh();
              toast.success(`${label} removido.`);
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Erro ao remover.");
            }
          }}
        />
      )}
    </div>
  );
}

function formatSize(bytes: number | null) {
  if (!bytes) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
