# Bug Fixes — December 2026

**Doc ID:** DOC-006  
**Status:** open (5 items deferred)  
**Date:** 2026-12-12  
**Scope:** 30 audit items (5 Critical, 8 High, 10 Medium, 7 Low): 24 fixed, 1 needed no change, 5 deferred; 13 files changed. H7 overlaps H2.  
**Result:** 0 TypeScript errors, 11/11 tests passing, production build succeeds

---

## Problems found after these fixes

The type check, tests and build did not exercise these. All are still unfixed.

| Fix | Problem |
|-----|---------|
| H3 | Upper-tier seats likely cannot be picked in 3D ([DOC-010](./seat-rendering-and-picking.md)). |
| H5 | No effect: `duplicate` and `del` are new on every render, so the listener still re-subscribes each time. |
| H6 | Projects with a large plan image cannot be reopened ([DOC-014](./blueprint-files-and-preview.md)). |
| H8 | Security headers are never set ([DOC-015](./app-shell-server-and-errors.md)). |

---

## Critical Fixes

### C1 — Non-null assertion crash on invalid venue ID
**File:** `src/routes/venue.$venueId.tsx`  
**Problem:** `getVenue(id)!` crashed with a runtime TypeError when given an invalid venue ID.  
**Fix:** Removed `!` assertion, added null check with a "Venue not found" fallback UI.

### C2 — Three.js geometry memory leak
**File:** `src/components/venue/SeatField.tsx`  
**Problem:** `seatGeometry()` and `BoxGeometry` were created in `useMemo` but never disposed, leaking GPU memory on every venue switch.  
**Fix:** Added `useEffect` cleanup that calls `.dispose()` on both geometries when the component unmounts or the memo value changes.

### C3 — Unbounded venue layout cache
**File:** `src/lib/venue/venues.ts`  
**Problem:** `Map<string, VenueLayout>` grew without limit — each venue holds tens of thousands of seat objects.  
**Fix:** Added LRU eviction with `MAX_CACHE = 3`. Oldest entry is deleted when the cache is full. Exported `clearVenueCache()` for manual cleanup.

### C4 — BookingStore simulation never stops
**File:** `src/lib/venue/booking.ts`  
**Problem:** `setInterval` for simulated guests ran even when the tab was hidden, wasting CPU. No `destroy()` method meant the store leaked listeners and timers.  
**Fix:** Added `startSimulation()` with `document.hidden` guard, `stopSimulation()`, and `destroy()` that clears everything.

### C5 — Floating-point rounding in price calculations
**File:** `src/lib/venue/booking.ts`  
**Problem:** `subtotal * 0.12` produced floating-point artifacts (e.g., $12.000000000000002).  
**Fix:** Rewrote `priceBreakdown()` to work in integer cents, dividing back to dollars only at the return.

---

## High-Severity Fixes

### H1 — localStorage.getItem can throw
**File:** `src/components/venue/VenueStudio.tsx`  
**Problem:** `getItem()` throws in private browsing or when storage is disabled. The `setItem` path already had try-catch, but `getItem` did not.  
**Fix:** Wrapped `getItem` in try-catch; falls back to a fresh document.

### H2 — Upload accepts spoofed file types
**File:** `src/lib/venue/blueprint.ts`  
**Problem:** Only MIME type was checked — a renamed `.exe` with a fake type header passed validation.  
**Fix:** Added `checkUploadContent()` that reads magic bytes (PNG 89504E47, JPEG FFD8FF, WebP RIFF) and scans SVGs for `<script>`, `on*=` handlers, and `javascript:` URIs.

### H3 — O(n) brute-force seat picking on 40k+ seats
**File:** `src/components/venue/SeatField.tsx`  
**Problem:** Every pointer-move event iterated all seats to find the closest to the ray.  
**Fix:** Built a spatial hash grid (`cellSize = 2m`). The ray-ground intersection selects a 5×5 cell neighborhood, reducing the search to ~20 seats instead of 40,000.

### H4 — Three.js texture leak on scene unmount
**File:** `src/components/venue/Scenes.tsx`  
**Problem:** `pitchTexture()`, `courtTexture()`, and `noiseTexture()` were created in `useMemo` with no cleanup. Each holds a full canvas bitmap.  
**Fix:** Added `useEffect(() => () => tex.dispose(), [tex])` to every texture memo in Ground, StadiumScene, TheaterScene, and ArenaScene.

### H5 — Keyboard handler re-subscribed every render
**File:** `src/components/venue/VenueStudio.tsx`  
**Problem:** The `useEffect` for keyboard shortcuts had no dependency array — it added/removed the listener on every render.  
**Fix:** Added `[undo, redo, commit, selected, el, duplicate, del]` dependency array.

### H6 — No size limit before JSON.parse on project files
**File:** `src/lib/venue/blueprint.ts`  
**Problem:** `parseDoc()` passed arbitrary-length strings to `JSON.parse`, risking OOM on a malicious file.  
**Fix:** Added `MAX_DOC_SIZE = 5 * 1024 * 1024` guard — returns null for oversized input.

### H7 — Magic bytes validation for uploaded images
**File:** `src/lib/venue/blueprint.ts`  
**Problem:** `checkUpload()` trusted the browser-reported MIME type, which can be spoofed.  
**Fix:** `checkUploadContent()` reads the first 8 bytes and validates against known signatures. SVG files are scanned for script injection.

### H8 — Missing security headers
**File:** `src/start.ts`  
**Problem:** No `X-Content-Type-Options`, `X-Frame-Options`, or `Referrer-Policy` headers.  
**Fix:** Added `securityHeaders` middleware that sets all three on every response.

---

## Medium-Severity Fixes

### M1 — Undo history stores 100 full snapshots
**File:** `src/hooks/use-history.ts`  
**Problem:** 100 deep copies of a BlueprintDoc (with potentially thousands of elements) consumed significant memory.  
**Fix:** Reduced limit from 100 to 50.

### M2 — ID collisions from timestamp + counter
**File:** `src/lib/venue/blueprint.ts`  
**Problem:** `newId()` used `Date.now().toString(36)` + a counter — two tabs open at the same millisecond could collide.  
**Fix:** Uses `crypto.randomUUID().slice(0, 12)` when available, with a `Math.random()` fallback.

### M3 — BookingStore not cleaned up on venue switch
**File:** `src/components/venue/VenueExperience.tsx`  
**Problem:** `useMemo(() => new BookingStore(...))` had no cleanup — timers and listeners survived.  
**Fix:** Added `useEffect(() => () => store.destroy(), [store])`.

### M4 — console.error wrapper could throw
**File:** `src/lib/error-capture.ts`  
**Problem:** If `describeError()` threw, the original error was swallowed silently.  
**Fix:** Wrapped the expansion logic in try-catch; falls back to the original `console.error` arguments.

### M5 — Already correct
Camera lerp was already frame-rate independent (exponential decay with `delta` from `useFrame`). No change needed.

### M6 — SectionPanel renders all seats as DOM buttons
**File:** `src/components/venue/VenueExperience.tsx`  
**Problem:** A section with 2,000+ seats rendered 2,000 `<button>` elements, stuttering on mobile.  
**Fix:** Capped visible rows at 30 with a "Show all N rows" toggle button.

### M7 — SOLD/HELD checks moved before toggle logic
**File:** `src/lib/venue/booking.ts`  
**Problem:** Status checks for SOLD and HELD were buried after the MINE check.  
**Fix:** Moved SOLD/HELD early returns to the top of `toggle()` for clarity and to remove duplicate checks.

### M8 — `@ts-expect-error` on JSON import
**File:** `src/lib/venue/venues.ts`  
**Problem:** `// @ts-expect-error` suppressed type checking for a standard JSON import.  
**Fix:** Replaced with `import ... with { type: "json" }` syntax.

### M9 — No error boundary around Canvas
**File:** `src/components/venue/VenueExperience.tsx`  
**Problem:** A WebGL crash killed the entire page with no recovery option.  
**Fix:** Added `CanvasErrorBoundary` class component that catches errors and shows a "Try again" button.

### M10 — Outdated jsdom
**File:** `package.json`  
**Problem:** jsdom ^20.0.3 is 3 major versions behind, with known security patches in later versions.  
**Fix:** Updated to ^25.0.1.

---

## Low-Severity Fixes

### L3 — Viewport meta for mobile pinch-zoom
**File:** `src/routes/__root.tsx`  
**Fix:** Added `user-scalable=no` to prevent accidental zoom on the 3D canvas (the app has its own zoom).

### L6 — Export filename collision
**File:** `src/components/venue/VenueStudio.tsx`  
**Fix:** Added ISO date stamp to the export filename (e.g., `sample-hall-2026-12-12.tessera.json`).

### L1, L2, L4, L5, L7 — Deferred
These are minor cosmetic or complex architectural changes (async venue generation, seat accessibility ARIA, Editor2D dark mode palette, additional test coverage) that require significant effort for marginal gain. Documented in `PROJECT_ISSUES.md` for future work.

---

## Files Changed

| File | Issues Fixed |
|------|-------------|
| `src/routes/venue.$venueId.tsx` | C1 |
| `src/components/venue/SeatField.tsx` | C2, H3 |
| `src/lib/venue/venues.ts` | C3, M8 |
| `src/lib/venue/booking.ts` | C4, C5, M7 |
| `src/lib/venue/blueprint.ts` | H2, H6, H7, M2 |
| `src/components/venue/VenueStudio.tsx` | H1, H5, L6 |
| `src/components/venue/Scenes.tsx` | H4 |
| `src/components/venue/VenueExperience.tsx` | M3, M6, M9 |
| `src/hooks/use-history.ts` | M1 |
| `src/lib/error-capture.ts` | M4 |
| `src/start.ts` | H8 |
| `src/routes/__root.tsx` | L3 |
| `package.json` | M10 |

## Verification

- **TypeScript:** `tsc --noEmit` — 0 errors
- **Tests:** `vitest run` — 11/11 passed
- **Build:** `vite build` — success
