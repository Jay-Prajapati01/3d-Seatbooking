# Blueprint model, files, upload and 3D preview

**Doc ID:** DOC-014 · **Status:** open · **Last updated:** 2026-12-12 · **Area:** Studio

## Summary
How a venue drawing is stored, loaded, saved and previewed.

## Data model
`BlueprintDoc` (version 1): name, site size in metres, focal point, background image with pixels-per-metre, tiers, and elements (seating sections and blocks). `buildSeats` turns visible sections into seats.

## Files and saving
- Autosave to `localStorage` (`tessera.studio.v1`); if full, saves without the image.
- "Save file" downloads `name-date.tessera.json`; "Open" loads it.

## Plan upload
- PNG, JPEG, WebP or SVG, up to 10 MB.
- Checks file signature; SVGs are scanned for scripts.
- Creates a starter cinema layout (screen and six seating banks). It is proportional to the image, not read from it.

## 3D preview
Live scene with blocks, plan underlay, seat picking and seat view.

## Key files
- `src/lib/venue/blueprint.ts`
- `src/components/studio/Preview3D.tsx`
- `src/test/blueprint.test.ts`

## Open items
- **High:** `parseDoc` rejects files over 5 MB, but an image up to 10 MB is stored inside the project. A project with a plan larger than about 3.7 MB can be saved but not reopened. Introduced by audit fix H6.
- The SVG script scan reads only the first 4 KB.
