<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (OpinaFlix)

- TMDB is called only from `src/lib/tmdb.server.ts` via `createServerFn` wrappers in `src/lib/tmdb.functions.ts`; the token never reaches the browser.
- TMDB calls are restricted to the TV allowlist in `src/lib/tmdb.shared.ts` (`assertTvEndpoint`); never add movie or multi-search endpoints — the product catalogs series only.
- TMDB server functions return a `TmdbResult` (`ok`/`error`) instead of throwing, so screens can show friendly empty/error states.
- Profile photos live in the private `avatars` bucket under `{userId}/`; `profiles.avatar_url` stores the object path and the UI renders short-lived signed URLs (public buckets are blocked in this workspace).
- Signed-in screens live under `src/routes/_authenticated/` (client-only gate redirecting to `/auth`); users without a username are sent to `/perfil` after sign-in.
- Catalogações are written from the browser client straight into `catalogacoes` (RLS: owner-only CRUD, no UNIQUE so repeats are allowed); star↔nota conversion and field validation live in `src/lib/catalogacao.ts` so the modal and tests share one rule set.
- Profile favorites live in `series_favoritas` (fixed positions 1–4, public read, owner-only write) with slot mapping/validation in `src/lib/favoritas.ts`; the profile diary paginates `catalogacoes` via `src/lib/diario.ts` ordered by `data_visualizacao DESC NULLS LAST, created_at DESC`.
