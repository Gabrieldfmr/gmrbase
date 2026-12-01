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

## Decisions
- Data lives in Lovable Cloud tables `obras`, `funcionarios` and `pagamentos`, accessed from the browser with shared (no-login) RLS policies — the user wants several phones to share data without accounts.
- Payment total is computed (diarias × valor_diaria) via `src/lib/pagamentos.ts`, never stored — keeps one source of truth.
- Saving a payment upserts the employee into `funcionarios` (pagamentos keep a copy of the fields) — payments stay correct if an employee's data changes later.
- Payment PDFs are generated synchronously in the browser from the visible filtered rows using jsPDF/AutoTable — preserves the selected scope and mobile download activation without server storage.
- An obra is "pagamento incompleto" when, on its latest payment date, some of its funcionarios have no pagamento (`obrasIncompletas` in `src/lib/pagamentos.ts`) — derived, never stored, so "informar depois" needs no extra state.
- Use the shared EditarDiarias dialog for corrections in registration review, payment execution and spreadsheets; update only payment diarias and invalidate payment queries so all computed totals and PDFs stay consistent.
