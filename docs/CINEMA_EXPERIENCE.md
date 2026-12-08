# CineView Cinema 3D Interactive Seat Booking

Open **CineView Cinema Auditorium** from the venue catalogue to explore the reference cinema in 3D. The model is sourced from `src/lib/venue/cinema-auditorium.json`, derived from the multi-view reference package.

## Included in the interactive demo

- 186 individually addressable seats across rows A–N (row I is absent in the supplied plan).
- The model's seat coordinates, row labels, seat numbers, category, row rise, and aisle break are used directly instead of guessing a generic layout.
- Classic, Prime, Extra Legroom, and Recliner ticket tiers and their listed pre-tax prices.
- Instanced seat and riser geometry with custom point-based picking, keeping rendering and pointer interaction light.
- Existing venue controls: orbit/zoom, section focus, view-from-seat, selection tray, and timed local holds.

## Accuracy and production limits

The reference package explicitly marks geometry as estimated. Room/screen dimensions, chair sizes, floor elevations, orientation, walls, clearances, and some access routes are assumptions. The reference availability is a historical screenshot snapshot, not current inventory; the current UI simulates availability and holds locally. Prices are listed before GST. Do not use this model for construction, safety/code compliance, or live ticket sales without validation.

For a production cinema, replace demo inventory with a server-authoritative seat API and transactional holds, confirm surveyed dimensions, validate accessibility and egress with qualified professionals, and integrate tax/payment/booking rules. Keep the JSON `provenance` fields and assumptions visible when importing other venues.

## Adapt with a different cinema

Replace the auditorium model with a validated JSON object using the same room, screen, rows, categories, and seats shape. Preserve stable seat IDs on the server. Convert screen-facing orientation carefully: the source convention faces negative Z, while the instanced seat mesh's local front is positive Z, so the adapter applies a half-turn. Recheck orientation and camera framing in the 3D view after changing coordinate systems.
