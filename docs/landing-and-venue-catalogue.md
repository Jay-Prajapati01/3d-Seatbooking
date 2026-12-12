# Landing page and venue catalogue

**Doc ID:** DOC-007 · **Status:** open · **Last updated:** 2026-12-12 · **Area:** Home

## Summary
The `/` page introduces CineView and links to the demo venues and the Venue Builder.

## How it works
- Buttons open `/venue/stadium` and `/studio`.
- One card per entry in `VENUE_SUMMARIES`: cinema, stadium, theatre, arena, amphitheatre.
- Four feature highlights sit below the cards.
- Page title and social meta tags are set in the route's `head()`.

## Key files
- `src/routes/index.tsx`
- `src/lib/venue/venues.ts` (`VENUE_SUMMARIES`)

## Open items
- The `glyph` map has no `cineview-cinema` key, so the cinema card shows no icon.
