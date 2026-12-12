# Venue booking screen and scenes

**Doc ID:** DOC-012 · **Status:** open · **Last updated:** 2026-12-12 · **Area:** Venue page

## Summary
The `/venue/:venueId` screen: 3D scene plus booking controls.

## How it works
- First click on a section flies to it; further clicks select seats.
- The section panel lists rows and seat buttons (30 rows, then "Show all").
- Top bar: back, seat counts, Overview, View from seat, day/night (stadium only).
- Price legend, live activity, seat info card and selection tray.
- Scenes: stadium, theatre, cinema room, arena, amphitheatre; textures are drawn on canvas.
- An error boundary shows "3D view could not load" with a retry button.
- `ssr: false`; unknown IDs show "We couldn't find that venue."

## Key files
- `src/routes/venue.$venueId.tsx`
- `src/components/venue/VenueExperience.tsx`, `Scenes.tsx`, `textures.ts`

## Open items
- For the cinema, the section panel labels rows `R1`, `R2`… while seat labels use letters.
