# Demo venues and seat layout generation

**Doc ID:** DOC-008 · **Status:** active · **Last updated:** 2026-12-12 · **Area:** Venue data

## Summary
Builds every demo venue as plain data: tiers, sections, seat positions, focal point and default camera.

## Venues
| ID | Name | Layout |
|----|------|--------|
| `stadium` | Harbour Park Stadium | Two rings of 20 sections |
| `theater` | The Lyric Playhouse | Stalls, mezzanine, balcony |
| `arena` | Meridian Arena | Two rings of 16 sections |
| `amphitheater` | Cedar Hollow Amphitheatre | Lower and upper fans |
| `cineview-cinema` | CineView Cinema Auditorium | 186 seats read from JSON |

## How it works
- `ringRows` places rows along a superellipse arc; `splitArc` cuts aisles between sections.
- `curveRows` and `frontCurve` serve the Venue Builder's straight or curved sections.
- Each seat stores position, `yaw` (faces the focal point), riser floor, depth, tier, section, row and number.
- `getVenue(id)` builds on demand, returns `null` for unknown IDs, and keeps at most 3 layouts cached (oldest inserted is dropped).

## Key files
- `src/lib/venue/types.ts`, `venues.ts`, `generate.ts`, `cinema-auditorium.json`

## Related docs
- [Cinema experience](./CINEMA_EXPERIENCE.md)
