# CineView 3D — Detailed Documentation Index

What each doc covers and how it connects to the rest. The short catalog is [`index.md`](./index.md).

## Features

### DOC-007 — [Landing page and catalogue](./landing-and-venue-catalogue.md)
The home page and its venue cards. Reads `VENUE_SUMMARIES` from the venue data (DOC-008) and links to the booking screen (DOC-012) and builder (DOC-013).

### DOC-008 — [Venues and seat layouts](./venues-and-seat-layouts.md)
How each venue becomes a list of seats with positions and tiers. This data feeds booking (DOC-009), rendering (DOC-010) and the camera (DOC-011). The builder reuses the curve generator.

### DOC-009 — [Booking, holds and pricing](./booking-holds-and-pricing.md)
The `BookingStore`: seat states, selection limit, hold timer, fee calculation and simulated guests. The screen subscribes to it and seat colours follow its status array. No server or payment.

### DOC-010 — [Seat rendering and picking](./seat-rendering-and-picking.md)
Instanced drawing of chairs and risers and the grid-based pointer picker, used by both the booking screen and the builder preview. Records the upper-tier picking problem.

### DOC-011 — [Camera and seat view](./camera-and-seat-view.md)
Orbit controls, fly-to animation and first-person seat view, shared by the booking screen and builder preview.

### DOC-012 — [Booking screen and scenes](./venue-booking-screen.md)
The page that joins venue data, booking store, seat field and camera, plus the section panel, info card, scenery and error boundary.

### DOC-013 — [Builder editor and tools](./venue-builder-editor.md)
Drawing tools, keyboard shortcuts, properties and layers panels, templates and undo history. Edits change the blueprint model (DOC-014).

### DOC-014 — [Blueprint files and preview](./blueprint-files-and-preview.md)
The saved document format, autosave, import and export, plan upload checks, the generated starter layout and the live 3D preview. Records the reopen-size problem.

### DOC-015 — [App shell, server and security](./app-shell-server-and-errors.md)
Root layout, router, server middleware and error pages. Records that the security headers are not applied.

### DOC-016 — [Setup and testing](./setup-and-testing.md)
Technology stack, npm commands, what the three test files cover and what they do not.

## Overviews and reference

- **DOC-001** [README](./README.md): short link list for this folder.
- **DOC-002** [Architecture](./architecture.md): which folder holds domain logic, components, hooks and routes.
- **DOC-003** [Routing](./routing.md): the three routes, the root shell and the generated route tree.
- **DOC-004** [Cinema experience](./CINEMA_EXPERIENCE.md): the 186-seat demo, geometry assumptions, production limits and how to adapt it.
- **DOC-005** [System guide](./CINEVIEW_SYSTEM_GUIDE.md): features, rendering strategy, domain model and what a real booking backend needs.

## Fix logs

- **DOC-006** [Audit bug fixes](./bug-fixes-2026-12.md): each audit fix with file and change, and the four fixes found afterwards to have problems.
