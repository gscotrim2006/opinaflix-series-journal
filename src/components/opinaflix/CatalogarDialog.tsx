import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR as dfPtBR } from "date-fns/locale";
import { ptBR } from "react-day-picker/locale";
import { CalendarDays, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  REVIEW_MAX_LENGTH,
  buildCatalogacaoInsert,
  buildCatalogacaoUpdate,
  formatEpisodeCode,
  formatStars,
  notaToStars,
  parseIsoDateLocal,
  starsToNota,
  validateDataVisualizacao,
  validateReview,
  type CatalogacaoRow,
  type CatalogTarget,
} from "@/lib/catalogacao";
import { cn } from "@/lib/utils";

import { PosterImage } from "./SeriesCard";
import { StarRating } from "./StarRating";

export type CatalogDialogState =
  | { mode: "create"; target: CatalogTarget; rewatch?: boolean }
  | { mode: "edit"; target: CatalogTarget; row: CatalogacaoRow };

/** Modal reutilizável para criar, reassistir ou editar catalogação de série/episódio. */
export function CatalogarDialog({
  state,
  onOpenChange,
}: {
  state: CatalogDialogState | null;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = !state
    ? ""
    : state.mode === "edit"
      ? `edit-${state.row.id}`
      : `create-${state.rewatch ? "re-" : ""}${state.target.tipo}-${state.target.seriesId}-${
          state.target.tipo === "episodio" ? `${state.target.seasonNumber}-${state.target.episodeNumber}` : ""
        }`;

  return (
    <Dialog open={state !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        {state ? <CatalogarForm key={formKey} state={state} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CatalogarForm({ state, onDone }: { state: CatalogDialogState; onDone: () => void }) {
  const { target } = state;
  const isEdit = state.mode === "edit";
  const isRewatch = state.mode === "create" && Boolean(state.rewatch);
  const [stars, setStars] = useState<number | null>(() => (isEdit ? notaToStars(state.row.nota) : null));
  const [date, setDate] = useState<Date | undefined>(() =>
    isEdit ? parseIsoDateLocal(state.row.data_visualizacao) : undefined,
  );
  const [dateOpen, setDateOpen] = useState(false);
  const [review, setReview] = useState(() => (isEdit ? (state.row.review ?? "") : ""));
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const isEpisode = target.tipo === "episodio";
  const epCode = isEpisode ? formatEpisodeCode(target.seasonNumber, target.episodeNumber) : null;

  const save = useMutation({
    mutationFn: async () => {
      const dateCheck = validateDataVisualizacao(date ?? null);
      if (!dateCheck.ok) throw new Error(dateCheck.error);
      const reviewCheck = validateReview(review);
      if (!reviewCheck.ok) throw new Error(reviewCheck.error);

      const fields = {
        nota: starsToNota(stars),
        dataVisualizacao: dateCheck.value,
        review: reviewCheck.value,
      };

      if (isEdit) {
        const { error: dbError } = await supabase
          .from("catalogacoes")
          .update(buildCatalogacaoUpdate(fields))
          .eq("id", state.row.id);
        if (dbError) {
          console.error("[OpinaFlix] Falha ao atualizar catalogação:", dbError);
          throw new Error("Não foi possível atualizar agora. Verifique sua conexão e tente de novo.");
        }
        return;
      }

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sua sessão expirou. Entre novamente para catalogar.");

      const row = buildCatalogacaoInsert(auth.user.id, target, fields);
      const { error: dbError } = await supabase.from("catalogacoes").insert(row);
      if (dbError) {
        console.error("[OpinaFlix] Falha ao salvar catalogação:", dbError);
        throw new Error("Não foi possível salvar agora. Verifique sua conexão e tente de novo.");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalogacoes"] });
      const subject = isEpisode ? `${target.seriesTitle} · ${epCode}` : target.seriesTitle;
      const title = isEdit
        ? "Registro atualizado!"
        : isRewatch
          ? isEpisode
            ? "Episódio reassistido!"
            : "Série reassistida!"
          : isEpisode
            ? "Episódio catalogado!"
            : "Série catalogada!";
      toast.success(title, { description: `${subject} — ${formatStars(stars)}` });
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Algo deu errado. Tente de novo."),
  });

  const reviewLength = review.trim().length;
  const dialogTitle = isEdit
    ? isEpisode
      ? "Editar registro do episódio"
      : "Editar registro da série"
    : isRewatch
      ? isEpisode
        ? "Reassistir episódio"
        : "Reassistir série"
      : isEpisode
        ? "Catalogar episódio"
        : "Catalogar série";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        save.mutate();
      }}
      className="grid gap-5"
    >
      <DialogHeader className="text-left">
        <div className="flex items-start gap-3">
          <PosterImage
            src={target.seriesPoster}
            alt=""
            className="aspect-[2/3] w-14 shrink-0 rounded-sm"
          />
          <div className="min-w-0">
            <DialogTitle className="font-brand text-2xl leading-tight text-primary">
              {dialogTitle}
            </DialogTitle>
            <DialogDescription className="mt-1 text-foreground">
              {target.seriesTitle}
              {isEpisode ? (
                <span className="block text-muted-foreground">
                  {epCode} · {target.episodeTitle}
                </span>
              ) : null}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label>Sua nota</Label>
          {stars !== null ? (
            <button
              type="button"
              onClick={() => setStars(null)}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" aria-hidden="true" /> Limpar nota
            </button>
          ) : (
            <span className="text-xs text-muted-foreground">Opcional</span>
          )}
        </div>
        <StarRating value={stars} onChange={setStars} />
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="data-visualizacao">Quando você assistiu?</Label>
          <span className="text-xs text-muted-foreground">Opcional</span>
        </div>
        <div className="flex gap-2">
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger asChild>
              <Button
                id="data-visualizacao"
                type="button"
                variant="subtle"
                className={cn("flex-1 justify-start text-left font-normal", !date && "text-muted-foreground")}
              >
                <CalendarDays aria-hidden="true" />
                {date ? format(date, "dd 'de' MMMM 'de' yyyy", { locale: dfPtBR }) : "Escolher data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={ptBR}
                selected={date}
                defaultMonth={date ?? new Date()}
                onSelect={(d) => {
                  setDate(d);
                  setDateOpen(false);
                }}
                disabled={{ after: new Date() }}
                captionLayout="dropdown"
                startMonth={new Date(1950, 0)}
                endMonth={new Date()}
                className="pointer-events-auto p-3"
              />
            </PopoverContent>
          </Popover>
          {date ? (
            <Button type="button" variant="ghost" size="icon" onClick={() => setDate(undefined)} aria-label="Limpar data">
              <X aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setDate(new Date())}>
              Hoje
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="review">Review</Label>
          <span className={cn("text-xs", reviewLength > REVIEW_MAX_LENGTH ? "text-destructive" : "text-muted-foreground")}>
            {reviewLength > 0 ? `${reviewLength}/${REVIEW_MAX_LENGTH}` : "Opcional"}
          </span>
        </div>
        <Textarea
          id="review"
          value={review}
          onChange={(e) => setReview(e.target.value)}
          rows={4}
          maxLength={REVIEW_MAX_LENGTH + 200}
          placeholder={isEpisode ? "O que achou deste episódio?" : "O que achou da série?"}
          className="resize-y border-border bg-secondary text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="ghost" onClick={onDone} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="brand" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {isEdit ? "Salvar alterações" : "Salvar catalogação"}
        </Button>
      </DialogFooter>
    </form>
  );
}
