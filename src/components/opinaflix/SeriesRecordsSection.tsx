import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Clapperboard,
  Loader2,
  MessageSquareOff,
  Pencil,
  RefreshCw,
  RotateCcw,
  Trash2,
  Tv,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import {
  formatCatalogacaoDate,
  formatEpisodeCode,
  formatStars,
  notaToStars,
  seriesCatalogacoesQueryOptions,
  type CatalogacaoRow,
} from "@/lib/catalogacao";
import { cn } from "@/lib/utils";

import { SectionTitle } from "./SectionTitle";
import { StarDisplay } from "./StarRating";
import { StateMessage } from "./StateMessage";

function recordSubject(row: CatalogacaoRow): string {
  if (row.tipo === "episodio" && row.season_number !== null && row.episode_number !== null) {
    const code = formatEpisodeCode(row.season_number, row.episode_number);
    return row.episode_title ? `${code} · ${row.episode_title}` : code;
  }
  return "Série completa";
}

/** Lista e ações dos registros do usuário logado para uma série específica. */
export function SeriesRecordsSection({
  seriesId,
  onEdit,
  onRewatch,
}: {
  seriesId: number;
  onEdit: (row: CatalogacaoRow) => void;
  onRewatch: (row: CatalogacaoRow) => void;
}) {
  const { data: result, isFetching } = useSuspenseQuery(seriesCatalogacoesQueryOptions(seriesId));
  const queryClient = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<CatalogacaoRow | null>(null);
  const [removingReviewId, setRemovingReviewId] = useState<string | null>(null);

  const removeReview = useMutation({
    mutationFn: async (row: CatalogacaoRow) => {
      setRemovingReviewId(row.id);
      const { error } = await supabase.from("catalogacoes").update({ review: null }).eq("id", row.id);
      if (error) {
        console.error("[OpinaFlix] Falha ao remover review:", error);
        throw new Error("Não foi possível remover a review agora.");
      }
      return row;
    },
    onSuccess: (row) => {
      void queryClient.invalidateQueries({ queryKey: ["catalogacoes"] });
      toast.success("Review removida!", {
        description: `${recordSubject(row)} mantido com ${formatStars(notaToStars(row.nota)).toLowerCase()}.`,
      });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao remover review."),
    onSettled: () => setRemovingReviewId(null),
  });

  const deleteRecord = useMutation({
    mutationFn: async (row: CatalogacaoRow) => {
      const { error } = await supabase.from("catalogacoes").delete().eq("id", row.id);
      if (error) {
        console.error("[OpinaFlix] Falha ao excluir registro:", error);
        throw new Error("Não foi possível excluir o registro agora.");
      }
      return row;
    },
    onSuccess: (row) => {
      void queryClient.invalidateQueries({ queryKey: ["catalogacoes"] });
      toast.success("Registro excluído!", { description: recordSubject(row) });
      setPendingDelete(null);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir registro."),
  });

  const records = result.ok ? result.data : [];

  return (
    <section aria-labelledby="meus-registros-titulo" className="mx-auto max-w-6xl px-4 pb-10 md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div id="meus-registros-titulo">
          <SectionTitle highlight="Meus Registros" rest="nesta Série" />
        </div>
        {result.ok && records.length > 0 ? (
          <span className="text-sm text-muted-foreground">
            {records.length === 1 ? "1 registro" : `${records.length} registros`}
          </span>
        ) : null}
      </div>

      {!result.ok ? (
        <StateMessage
          icon={WifiOff}
          tone="error"
          title="Não foi possível carregar seus registros"
          action={
            <Button
              variant="subtle"
              disabled={isFetching}
              onClick={() => void queryClient.refetchQueries({ queryKey: seriesCatalogacoesQueryOptions(seriesId).queryKey })}
            >
              <RefreshCw aria-hidden="true" /> Tentar novamente
            </Button>
          }
        >
          {result.message}
        </StateMessage>
      ) : records.length === 0 ? (
        <p className="mt-4 rounded-md border border-dashed border-border bg-card/50 px-4 py-6 text-sm text-muted-foreground">
          Você ainda não catalogou esta série ou seus episódios. Use os botões acima ou na lista de episódios para registrar sua primeira visualização.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {records.map((row) => {
            const isEpisode = row.tipo === "episodio" && row.season_number !== null && row.episode_number !== null;
            const watchedDate = formatCatalogacaoDate(row.data_visualizacao);
            const isRemovingThisReview = removingReviewId === row.id && removeReview.isPending;

            return (
              <li key={row.id} className="rounded-md border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isEpisode ? (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                          <Clapperboard className="size-3.5 text-primary" aria-hidden="true" /> Episódio
                        </span>
                        <span className="font-brand text-lg text-primary">
                          {formatEpisodeCode(row.season_number!, row.episode_number!)}
                        </span>
                        {row.episode_title ? <span className="font-medium text-foreground">{row.episode_title}</span> : null}
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary-glow">
                        <Tv className="size-3.5" aria-hidden="true" /> Série completa
                      </span>
                    )}
                  </div>
                  <StarDisplay nota={row.nota} />
                </div>

                {watchedDate ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Assistido em {watchedDate}
                  </p>
                ) : null}

                {row.review ? (
                  <p className="mt-3 whitespace-pre-wrap rounded-sm bg-background/60 px-3 py-2.5 text-sm leading-relaxed text-foreground/90">
                    {row.review}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Button type="button" variant="subtle" size="sm" onClick={() => onRewatch(row)}>
                    <RotateCcw aria-hidden="true" /> Reassistir
                  </Button>
                  <Button type="button" variant="subtle" size="sm" onClick={() => onEdit(row)}>
                    <Pencil aria-hidden="true" /> Editar
                  </Button>
                  {row.review !== null ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isRemovingThisReview}
                      onClick={() => removeReview.mutate(row)}
                    >
                      {isRemovingThisReview ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MessageSquareOff aria-hidden="true" />}
                      Remover apenas review
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/15 hover:text-destructive sm:ml-auto"
                    onClick={() => setPendingDelete(row)}
                  >
                    <Trash2 aria-hidden="true" /> Excluir registro
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && !deleteRecord.isPending && setPendingDelete(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-brand text-2xl text-primary">Excluir registro?</AlertDialogTitle>
            <AlertDialogDescription className="text-foreground/85">
              {pendingDelete ? (
                <>
                  Você está prestes a remover permanentemente o registro de{" "}
                  <strong className="text-foreground">{recordSubject(pendingDelete)}</strong> ({formatStars(notaToStars(pendingDelete.nota)).toLowerCase()}).
                  Esta ação não pode ser desfeita.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteRecord.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteRecord.isPending}
              className={cn(buttonVariants({ variant: "destructive" }))}
              onClick={(e) => {
                e.preventDefault();
                if (pendingDelete) deleteRecord.mutate(pendingDelete);
              }}
            >
              {deleteRecord.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Excluir registro
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

export function SeriesRecordsSkeleton() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-10 md:px-6">
      <SectionTitle highlight="Meus Registros" rest="nesta Série" />
      <div className="mt-4 grid gap-3">
        <div className="space-y-3 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-5 w-48 bg-muted" />
          <Skeleton className="h-4 w-3/4 bg-muted" />
        </div>
      </div>
    </section>
  );
}