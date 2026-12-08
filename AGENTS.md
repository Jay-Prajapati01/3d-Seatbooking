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

## Project rules
- 3D uses React Three Fiber (fiber 9 / drei 10); every route that mounts a `<Canvas>` sets `ssr: false`. Why: three.js needs the browser.
- Venue geometry and booking rules live in plain TS under `src/lib/venue/` (no React/three imports); components only draw them. Why: rules stay testable (`src/test/booking.test.ts`).
- Seats render as two InstancedMeshes (seat + riser) with `raycast={() => null}`; picking is a custom ray-to-point scan in `SeatPicker`. Why: mesh raycasts over 40k instances are too slow.
- Seat status is a `Uint8Array` in `BookingStore` (0 open, 1 held by others, 2 sold, 3 mine) read via `useSyncExternalStore`. Why: no per-seat React state.
- Multi-user holds are simulated client-side; real shared holds would need Lovable Cloud realtime.
- Canvas wrappers set `data-scene-ready` once the first frame draws, for screenshot checks.
- Venue Builder documents (`src/lib/venue/blueprint.ts`) store plan coordinates in metres; the plan image is a background with pixels-per-metre. Why: drawing from scratch needs exact measurements independent of any image.
- Builder edits go through `useHistory` (`commit` = undo step, `replace` = live drag after `checkpoint`). Why: undo/redo without flooding history.
