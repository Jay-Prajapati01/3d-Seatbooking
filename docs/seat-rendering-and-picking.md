# 3D seat rendering and picking

**Doc ID:** DOC-010 · **Status:** open · **Last updated:** 2026-12-12 · **Area:** Rendering

## Summary
Draws tens of thousands of seats and works out which seat the pointer is on.

## How it works
- Two instanced meshes: chairs and riser blocks.
- Instance matrices update when the layout changes; colours update on status, hover or focus.
- Mesh raycasting is disabled. `SeatPicker` compares the pointer ray with seat points, using a 2 m grid.
- Hover is mouse-only; a click or tap is ignored if the pointer moved more than 6 px.

## Key files
- `src/components/venue/SeatField.tsx`

## Open items
- **High:** the picker searches a 5×5 cell area around where the ray crosses the height of the *first* seat. Seats much higher than that (upper tiers, balconies) fall outside the area and likely cannot be hovered or clicked in 3D. Introduced by audit fix H3. Found by reading the code; not yet tested in a browser.
