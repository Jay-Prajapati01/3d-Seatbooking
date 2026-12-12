# CineView 3D — Documentation Index

**Index last updated:** 2026-12-12 (added feature docs DOC-007 to DOC-016)  
**Maintainer rule:** [`AGENTS.md`](../AGENTS.md) → "Documentation rules"  
**Docs folder:** `docs/`

---

## How to use this index

1. Find a topic in the catalog (by ID, title or area).
2. Open the file in the **File** column. Longer descriptions are in [`detailed_index.md`](./detailed_index.md).
3. When you add or change a feature, update its doc, its catalog row and the revision log.
4. For a new topic, copy [`_DOC_TEMPLATE.md`](./_DOC_TEMPLATE.md) and take the **Next ID**.

**Status values:** `active` (matches the code) · `open` (has unresolved problems) · `complete` · `superseded`

---

## Catalog

### Features

| ID | Title | File | Area | Updated | Status | Summary |
|----|-------|------|------|---------|--------|---------|
| DOC-007 | Landing page and catalogue | [landing-and-venue-catalogue.md](./landing-and-venue-catalogue.md) | Home | 2026-12-12 | open | Home page, venue cards, entry to the builder. |
| DOC-008 | Venues and seat layouts | [venues-and-seat-layouts.md](./venues-and-seat-layouts.md) | Venue data | 2026-12-12 | active | Five demo venues, seat generation, layout cache. |
| DOC-009 | Booking, holds and pricing | [booking-holds-and-pricing.md](./booking-holds-and-pricing.md) | Booking | 2026-12-12 | active | Seat status, 10-minute hold, fees, simulated guests, tray. |
| DOC-010 | Seat rendering and picking | [seat-rendering-and-picking.md](./seat-rendering-and-picking.md) | Rendering | 2026-12-12 | open | Instanced seats and pointer picking. |
| DOC-011 | Camera and seat view | [camera-and-seat-view.md](./camera-and-seat-view.md) | Rendering | 2026-12-12 | active | Orbit, fly-to, first-person view. |
| DOC-012 | Booking screen and scenes | [venue-booking-screen.md](./venue-booking-screen.md) | Venue page | 2026-12-12 | open | Venue page controls, panels and 3D scenes. |
| DOC-013 | Builder editor and tools | [venue-builder-editor.md](./venue-builder-editor.md) | Studio | 2026-12-12 | active | 2D plan tools, shortcuts, panels, undo. |
| DOC-014 | Blueprint files and preview | [blueprint-files-and-preview.md](./blueprint-files-and-preview.md) | Studio | 2026-12-12 | open | Data model, autosave, import/export, upload, 3D preview. |
| DOC-015 | App shell, server and security | [app-shell-server-and-errors.md](./app-shell-server-and-errors.md) | Platform | 2026-12-12 | open | Shell, router, middleware, error handling. |
| DOC-016 | Setup and testing | [setup-and-testing.md](./setup-and-testing.md) | Tooling | 2026-12-12 | active | Stack, commands, test coverage. |

### Overviews and reference

| ID | Title | File | Updated | Status | Summary |
|----|-------|------|---------|--------|---------|
| DOC-001 | Docs folder overview | [README.md](./README.md) | 2026-12-12 | active | Entry page. |
| DOC-002 | Project architecture | [architecture.md](./architecture.md) | 2026-12-12 | active | Where code lives. |
| DOC-003 | Routing conventions | [routing.md](./routing.md) | 2026-12-12 | active | Routes and file-routing rules. |
| DOC-004 | Cinema 3D seat booking | [CINEMA_EXPERIENCE.md](./CINEMA_EXPERIENCE.md) | 2026-12-12 | active | Cinema demo and its limits. |
| DOC-005 | Reusable system guide | [CINEVIEW_SYSTEM_GUIDE.md](./CINEVIEW_SYSTEM_GUIDE.md) | 2026-12-12 | active | Product and engineering patterns. |

### Fix logs and audits

| ID | Title | File | Updated | Status | Summary |
|----|-------|------|---------|--------|---------|
| DOC-006 | Audit bug fixes | [bug-fixes-2026-12.md](./bug-fixes-2026-12.md) | 2026-12-12 | open | 24 fixes; four of them have problems listed at the top. |
| — | Audit report | [PROJECT_ISSUES.md](../PROJECT_ISSUES.md) | 2026-12-12 | complete | Original 30-issue audit, before fixes. |
| — | Audit report (visual) | [PROJECT_ISSUES_REPORT.html](../PROJECT_ISSUES_REPORT.html) | 2026-12-12 | complete | Same audit as a web page. |

---

## Open items

| Priority | Doc | Item |
|----------|-----|------|
| High | DOC-010 | Upper-tier seats likely cannot be picked in 3D. |
| High | DOC-014 | Projects with large plan images cannot be reopened. |
| High | DOC-015 | Security headers are not applied. |
| Low | DOC-015 | `user-scalable=no` blocks pinch-zoom. |
| Low | DOC-006 | Keyboard-handler fix (H5) has no effect; L1, L2, L4, L5, L7 deferred. |
| Low | DOC-007 | Cinema card has no icon. |
| Low | DOC-012 | Cinema rows shown as numbers in the section panel. |
| Low | DOC-014 | SVG scan reads only the first 4 KB. |

---

## Revision log

| Date | Change |
|------|--------|
| 2026-12-12 | Added feature docs DOC-007 to DOC-016; recorded problems found in DOC-006 fixes. |
| 2026-12-12 | Created the index with DOC-001 to DOC-006; routing.md updated to the real routes. |

## Next ID

**DOC-017**
