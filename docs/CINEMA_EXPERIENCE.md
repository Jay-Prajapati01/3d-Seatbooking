# CineView Cinema 3D Interactive Seat Booking

Open **CineView Cinema Auditorium** from the venue catalogue, or visit `/venue/cineview-cinema`, to explore the reference cinema in 3D. The model is sourced from `src/lib/venue/cinema-auditorium.json`, derived from the multi-view reference package. The dedicated experience uses a cinema room scene rather than the generic theatre scene.

## Included in the interactive demo

- 186 individually addressable seats across rows A–N (row I is absent in the supplied plan).
- The model's seat coordinates, row labels, seat numbers, category, row rise, and aisle break are used directly instead of guessing a generic layout.
- Classic, Prime, Extra Legroom, and Recliner ticket tiers and their listed pre-tax prices.
- A screen-forward auditorium with an open ceiling, acoustic side panels, carpeted floor, screen lighting, and aisle guide lights.
- An elevated starting camera that frames the room and seating banks, with orbit controls, zoom, section focus, reset view, and a view-from-seat mode.
- Instanced chair and riser geometry, including cushions, backs, armrests, and supports. Custom point-based picking avoids per-mesh raycasts and keeps interaction responsive.
- Tier color legend, seat labels, selection tray, price calculation, and timed local holds.
- The cinema demo suppresses the generic simulated live-activity feed. Its open/sold state is still generated locally for demonstration and does not represent the source screenshot's historic availability or live inventory.

## Accuracy and production limits

The reference package explicitly marks geometry as estimated. Room/screen dimensions, chair sizes, floor elevations, orientation, walls, clearances, and some access routes are assumptions. The source's availability is a historical screenshot snapshot and is not used as current inventory. The current UI generates demo availability and stores holds in browser memory; it has no server, shared inventory, checkout, or payment flow. Prices are listed before GST. Do not use this model for construction, safety/code compliance, or live ticket sales without validation.

For a production cinema, replace demo inventory with a server-authoritative seat API and transactional holds, confirm surveyed dimensions, validate accessibility and egress with qualified professionals, and integrate tax/payment/booking rules. Keep the JSON `provenance` fields and assumptions visible when importing other venues.

## Adapt with a different cinema

Replace the auditorium model with a validated JSON object using the same room, screen, rows, categories, and seats shape. Preserve stable seat IDs on the server. Convert screen-facing orientation carefully: the source convention faces negative Z, while the instanced seat mesh's local front is positive Z, so the adapter applies a half-turn. Recheck orientation and camera framing in the 3D view after changing coordinate systems.

## Implementation map

- Reference model and provenance: `src/lib/venue/cinema-auditorium.json`
- Coordinate adapter and venue catalogue entry: `src/lib/venue/venues.ts`
- Cinema scene selection, camera, controls, status, and booking UI: `src/components/venue/VenueExperience.tsx`
- Screen, room shell, wall panels, and aisle lighting: `src/components/venue/Scenes.tsx`
- Instanced chair/riser geometry, colors, and pointer picking: `src/components/venue/SeatField.tsx`
- Shared camera movement and seat-view logic: `src/components/venue/CameraRig.tsx`
