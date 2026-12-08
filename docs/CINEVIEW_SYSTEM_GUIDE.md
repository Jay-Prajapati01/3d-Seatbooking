# CineView 3D Interactive Seat Booking System

Reusable product and engineering guide for building interactive 3D venue exploration, seat selection, and venue-authoring experiences in future projects.

## 1. Product purpose

Cineview lets a visitor understand a venue spatially before choosing a seat. Instead of relying only on a flat seating chart, the visitor can explore a 3D venue, inspect sections, select seats, and preview the view from a selected position. A companion venue builder turns a measured floor plan into editable venue geometry and a live 3D preview.

This document describes the current project as implemented. It is a blueprint for reuse, not a claim that the current demo processes real payments or synchronizes bookings across users.

## 2. Visitor features

### Venue discovery

- A landing page presents demo venue types and entry points into the seat map or venue builder.
- Each venue has its own layout, focal point, camera defaults, seating sections, ticket tiers, and scene style.
- Deep links identify a venue by route parameter, so a venue can be shared or opened directly.

### 3D venue exploration

- Orbit around the venue and zoom to inspect the overall layout.
- Select a section to fly the camera to a closer section view; select a seat after zooming in.
- Reset to the venue overview at any time.
- Switch to a point-of-view camera at the currently focused or selected seat.
- Where supported, toggle day/night lighting.
- Show seat, section, row, availability, and price-tier information in the interface.

### Seat selection and holds

- Seats are identified by section, row, and seat number.
- Seat status is represented by compact numeric values: open, held by another visitor, sold, and held by the current visitor.
- Selecting an open seat adds it to the visitor's selection tray. The tray presents seat labels and ticket-tier prices.
- A hold timer provides feedback about the remaining reservation window. Expiry releases the visitor's held seats.
- The current implementation simulates other visitors and holds locally. Production booking requires an authoritative server, shared storage, concurrency-safe hold creation, expiration, and payment/booking confirmation.

### Accessibility and responsive controls

- Use semantic buttons and accessible labels for controls such as overview, seat view, and lighting.
- Keep the 3D canvas touch-friendly and use responsive overlay panels for smaller screens.
- Provide textual seat details and status so color is not the only way to understand availability.
- Keyboard support should include focusable controls and a documented way to reach and select seats; verify this when adapting the system to another app.

## 3. Venue Builder features

The Studio is a browser-based authoring workflow with a 2D plan editor beside a live 3D preview.

- Start from a blank measured site or a sample venue/site-map template.
- Upload a top-down PNG, JPEG, WebP, or SVG floor plan as a tracing background.
- Uploading a plan creates an approximate editable cinema draft (screen plus front and rear seating sections) immediately, so the 3D preview is populated without first drawing sections manually. This starter layout is proportional to the image dimensions and is not computer-vision extraction of the source plan.
- Calibrate pixels to metres by marking a known distance and entering its real-world length.
- Set the venue focal point, then draw seating sections and venue blocks over the plan.
- Configure section shape, rows, seats per row, spacing, orientation, and other properties through the inspector.
- Select, duplicate, delete, reorder, hide, or lock layers. Use grid snapping for aligned geometry.
- Undo and redo edits through a history model that separates committed changes from live drag updates.
- Inspect the generated seat count and section count while editing.
- Save the draft locally in browser storage and import/export a project document as JSON.
- Preview the resulting venue in 3D while editing the plan.

Treat uploaded plans as user-controlled content. For production, set file size/type limits, validate SVG safely, avoid storing sensitive plans without consent, and define a retention policy.

The upload-generated layout is a convenience starting point. A 2D image alone cannot reliably reveal true dimensions, row counts, aisle boundaries, or seat coordinates. Users should calibrate using a known measurement and adjust the suggested screen and sections. Exact automatic reconstruction would need a plan-analysis pipeline (for example, OCR and image segmentation, optionally a vision service) plus confidence indicators and human review.

## 4. Smoothness and rendering design

The primary performance strategy is to reduce per-seat rendering and interaction overhead.

### Batch repeated geometry

Render the repeated seats as instanced geometry rather than creating an independent React component and mesh for every seat. Group instances by visual/material needs (for example, seats and risers). Instancing cuts draw-call and scene-graph overhead, which matters when rendering tens of thousands of seats.

### Keep booking state compact

Store status in a `Uint8Array`, with one small value per seat. Keep the booking store outside individual seat React components and subscribe with `useSyncExternalStore`. Updating one status should update the instance color/attributes and the relevant UI without re-rendering thousands of separate seat components.

### Avoid expensive per-instance raycasts

Disable Three.js mesh raycasting on the large instanced seat meshes. Use a custom pointer-to-seat scan over seat positions (with appropriate spatial filtering for the target scale) to resolve hover and clicks. This avoids testing every rendered triangle/instance through the generic raycaster on every pointer interaction. For substantially larger venues, replace a linear scan with a spatial grid, BVH, or section/row candidate lookup and profile the result.

### Keep geometry rules framework-independent

Keep venue generation, coordinates, seat labels, and booking rules in plain TypeScript modules. React and Three.js components should render those results, not own the underlying domain rules. This makes core generation and booking behavior testable without a browser or WebGL context.

### Tune quality to the device

Use a bounded device-pixel ratio, avoid unnecessary lights/shadows/material complexity, and keep scene decorations proportional to the venue. Large maps are GPU-bound on some mobile devices. Profile representative low-end mobile and desktop hardware before raising pixel ratio or adding post-processing. The current canvas uses a DPR range of 1–2 and antialiasing; adapt this based on measured frame time and device capability.

### Animate camera transitions

Move the camera smoothly to selected sections and seats, while allowing the user to interrupt navigation. Calculate section/row focus points from the venue data and keep a reliable reset camera pose. Avoid repeated expensive geometry generation during camera movement.

### Measure perceived readiness

Mark the scene ready after the first rendered frame, rather than when React has only mounted the canvas. This gives screenshot checks and loading indicators a meaningful signal. For production, consider progressive loading and explicit states for venue data, GPU initialization, and first frame.

## 5. Domain model to reuse

A reusable venue data model should separate at least:

- **Venue:** ID, name, type, world bounds, focal point, and default camera.
- **Section:** stable ID/label, geometry or seat range, orientation, and price tier.
- **Seat:** stable ID, world position, row, number, section ID, and tier ID.
- **Tier:** name, price, color/style token, and any eligibility rules.
- **Availability:** open, held, sold, and current-user-held, plus hold owner/expiry in the authoritative backend.
- **Blueprint:** measured plan dimensions, pixels-per-metre, background asset reference, and editable elements.

Use stable IDs rather than array indices for persisted or server-side bookings. Array indices are convenient for a generated demo and GPU instance buffers, but should not become the permanent booking identifier.

## 6. Suggested architecture

Keep clear boundaries so the system can be adapted to another stack:

1. **Domain layer:** venue schemas, layout generation, seat labeling, validation, and booking rules.
2. **State layer:** local UI selection plus a replaceable availability/booking API adapter.
3. **Rendering layer:** 3D scene, instanced seat renderer, picking, camera rig, and lighting.
4. **Experience layer:** venue catalogue, seat tray, filters, status legend, and accessible controls.
5. **Authoring layer:** blueprint import, scale calibration, 2D editing, undo/redo, inspector, and 3D preview.
6. **Persistence layer:** local draft storage for prototypes; server database and realtime events for production.

Keep components focused: draw geometry, manage camera behavior, resolve picking, render the selection tray, and edit blueprints in separate modules.

## 7. Real booking requirements

The current prototype must not be treated as a source of truth for ticket inventory. To turn it into a real booking service:

- Authenticate users where required and issue server-owned hold tokens.
- Create holds transactionally so two customers cannot reserve the same seat.
- Expire holds on the server and broadcast inventory changes through realtime events or polling.
- Revalidate inventory and price immediately before checkout.
- Integrate a payment provider without storing raw payment-card data.
- Confirm seats only after successful payment or the business's defined booking rule.
- Make retries idempotent and record an auditable order/booking history.
- Define cancellation, refund, accessibility seating, group seating, fees, taxes, and time-zone rules.
- Rate-limit booking endpoints and protect against scripted inventory hoarding.

## 8. Adaptation checklist for another project

- Define venue types, seat counts, pricing, currencies, and any non-seat inventory.
- Decide whether the 3D view is decorative, informational, or authoritative for booking.
- Choose a stable venue and seat ID scheme.
- Pick a geometry instancing strategy and benchmark realistic seat counts.
- Implement custom picking and test hover/click accuracy across zoom levels and touch devices.
- Specify camera modes, focus behavior, and accessible non-3D seat selection.
- Choose blueprint coordinate units and validate scale calibration.
- Add undo/redo, autosave, import/export, and document versioning for authoring.
- Design backend hold concurrency and expiration before enabling real checkout.
- Verify loading, WebGL failure fallback, browser compatibility, and mobile performance.
- Add tests for geometry generation, seat labels, price assignment, hold expiry, and booking race conditions.

## 9. Current project pointers

- Venue experience and controls: `src/components/venue/VenueExperience.tsx`
- Batched seat drawing and picking: `src/components/venue/SeatField.tsx`
- Camera behavior: `src/components/venue/CameraRig.tsx`
- Booking store and status values: `src/lib/venue/booking.ts`
- Venue geometry generation: `src/lib/venue/generate.ts`
- Venue and seat types: `src/lib/venue/types.ts`
- Blueprint model: `src/lib/venue/blueprint.ts`
- 2D editor: `src/components/studio/Editor2D.tsx`
- Venue builder shell: `src/components/venue/VenueStudio.tsx`
- 3D builder preview: `src/components/studio/Preview3D.tsx`

