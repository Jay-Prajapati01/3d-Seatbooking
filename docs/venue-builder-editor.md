# Venue Builder: 2D editor and tools

**Doc ID:** DOC-013 · **Status:** active · **Last updated:** 2026-12-12 · **Area:** Studio

## Summary
The `/studio` screen for drawing a venue on a measured plan.

## Tools
| Key | Tool |
|-----|------|
| V | Select and move |
| H | Pan |
| S | Seating section |
| B | Block (stage, building, wall, field, path, screen) |
| F | Focal point |
| M | Measure |
| C | Set scale |

## Editing
- Drag handles to resize, curve and rotate; 0.5 m snap can be switched off.
- Ctrl+Z / Ctrl+Y undo and redo, Ctrl+D duplicate, Delete, arrow keys nudge, R rotates 15°.
- Properties panel edits sizes, rows, spacing, tier, colours, prices; rotate, mirror, orbit the stage.
- Layers panel selects, reorders, hides, locks and deletes.
- Templates: Sample hall, Site map, or a blank site with your dimensions.
- History keeps the last 50 steps.

## Key files
- `src/routes/studio.tsx`
- `src/components/venue/VenueStudio.tsx`
- `src/components/studio/Editor2D.tsx`, `Panels.tsx`
- `src/hooks/use-history.ts`
