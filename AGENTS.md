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

## AV Certify architecture
- All certification rules live as pure functions in src/lib/av/model.ts, tested in src/test/certification.test.ts — keeps decisions deterministic and checkable.
- App state is one React context (src/lib/av/store.tsx) mounted in __root so stage pages keep progress across navigation; no backend by design (brief requires front-end only).
- Deployment approval requires every check in deploymentChecks; never approve on mileage alone.
- Confirming an expanded ODD clears engineering validation flags so authorization never silently widens.
- Simulation is a deterministic time-scripted animation (src/lib/av/scenarios.ts), not a physics engine.
- Permit and deployment decisions are derived live from state (no Evaluate step) so every toggle visibly changes outcomes.
- Scenario scripts take validation evidence (getScript(id, backup, validation)); missing evidence yields a FAIL script — tested in src/test/scenarios.test.ts.
- Vehicle application uploads are parsed client-side by src/lib/av/application.ts (zod, strict, no guessing); sample files live in public/samples and are tested — keeps the no-backend design.
- Layouts are single-column below lg and switch to the desktop split at lg; the road simulation scales to its container width.
