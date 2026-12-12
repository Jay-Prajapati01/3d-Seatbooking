## Documentation rules
- Every feature or fix gets a doc in `docs/` (copy `docs/_DOC_TEMPLATE.md`); in the same change update its row and revision log in `docs/index.md` and its entry in `docs/detailed_index.md`. Why: the index stays the one trustworthy map of the docs.

## Project rules
- 3D uses React Three Fiber (fiber 9 / drei 10); every route that mounts a `<Canvas>` sets `ssr: false`. Why: three.js needs the browser.
- Venue geometry and booking rules live in plain TS under `src/lib/venue/` (no React/three imports); components only draw them. Why: rules stay testable (`src/test/booking.test.ts`).
- Seats render as two InstancedMeshes (seat + riser) with `raycast={() => null}`; picking is a custom ray-to-point scan in `SeatPicker`. Why: mesh raycasts over 40k instances are too slow.
- Seat status is a `Uint8Array` in `BookingStore` (0 open, 1 held by others, 2 sold, 3 mine) read via `useSyncExternalStore`. Why: no per-seat React state.
- Multi-user holds are simulated client-side; real shared holds would need a realtime backend.
- Canvas wrappers set `data-scene-ready` once the first frame draws, for screenshot checks.
- Venue Builder documents (`src/lib/venue/blueprint.ts`) store plan coordinates in metres; the plan image is a background with pixels-per-metre. Why: drawing from scratch needs exact measurements independent of any image.
- Builder edits go through `useHistory` (`commit` = undo step, `replace` = live drag after `checkpoint`). Why: undo/redo without flooding history.
