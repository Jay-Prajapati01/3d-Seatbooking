# 3D Seating Project — Issues, Bugs & Vulnerabilities Report

> Generated: 2026-12-12  
> Scope: Full codebase audit of `3d seating/` project  
> Stack: React 19, React Three Fiber v9, TanStack Router/Start/Query, Three.js 0.187, Vite 8.1.7, TypeScript

---

## Summary

| Severity | Count |
|----------|-------|
| Critical | 5 |
| High     | 8 |
| Medium   | 10 |
| Low      | 7 |
| **Total** | **30** |

---

## CRITICAL — Must Fix

### C1. Non-null assertion crash in venue route
- **File:** `src/routes/venue.$venueId.tsx`
- **Line:** Component body uses `getVenue(venueId)!`
- **Issue:** The loader calls `getVenue()` and throws `notFound()` if null. But the component uses a separate `getVenue()` call with `!` (non-null assertion). If the cache is cleared between loader and render, or if a race condition occurs, this will throw a runtime TypeError crashing the page.
- **Fix:** Use the data returned by the loader via `useLoaderData()` instead of re-calling `getVenue()` in the component.

### C2. GPU memory leak — InstancedMesh geometries never disposed
- **File:** `src/components/venue/SeatField.tsx`
- **Issue:** `mergeGeometries()` creates new BufferGeometry objects. The InstancedMesh instances and their geometries/materials are never disposed when the component unmounts or when seat data changes. With 40,000+ seats, this leaks significant GPU memory on navigation between venues.
- **Fix:** Add a cleanup function to `useMemo` or use `useEffect` return to call `.dispose()` on geometries and materials.

### C3. Memory leak — module-level venue cache never cleared
- **File:** `src/lib/venue/venues.ts`
- **Issue:** `const cache = new Map<string, VenueLayout>()` at module level. Each venue layout with 40k seats holds large Float32Array data. The cache grows with each venue visited and never clears, even when navigating away. In a long session or SSR context, this accumulates unbounded memory.
- **Fix:** Use a WeakRef-based cache, LRU eviction, or clear the cache on route transitions.

### C4. Booking timer runs in background tabs, wastes CPU
- **File:** `src/lib/venue/booking.ts`
- **Issue:** `simulate()` uses `setInterval(tick, 2000 + Math.random() * 3000)` that keeps running when the browser tab is in the background. The `setInterval` callback modifies seat state and calls `emit()` repeatedly even when no one is watching. Combined with React re-renders from `useSyncExternalStore`, this drains battery on mobile.
- **Fix:** Use `document.visibilitychange` to pause/resume simulation. Use `requestAnimationFrame`-based timing or clear interval on component unmount.

### C5. Floating-point arithmetic for monetary calculations
- **File:** `src/lib/venue/booking.ts` — `priceBreakdown()`
- **Issue:** `fees: Math.round(subtotal * 0.12)` and price calculations use JavaScript floating-point numbers. For example, `0.1 + 0.2 !== 0.3`. While `Math.round` helps, intermediate calculations can still produce incorrect cent values for certain price combinations.
- **Fix:** Use integer cents throughout (multiply by 100), or use a decimal library. Apply rounding at the final display step only.

---

## HIGH — Should Fix Before Production

### H1. localStorage operations without try-catch
- **File:** `src/components/venue/VenueStudio.tsx`
- **Issue:** `localStorage.getItem()` and `localStorage.setItem()` are called without try-catch. In Safari private browsing, `setItem` throws a QuotaExceededError. In any browser, if storage quota is exceeded (especially with large data: URLs from uploaded images), it throws.
- **Fix:** Wrap all localStorage operations in try-catch blocks.

### H2. data: URL images stored in localStorage — quota bomb
- **File:** `src/lib/venue/blueprint.ts`, `src/components/venue/VenueStudio.tsx`
- **Issue:** Uploaded background images (up to 10MB via `UPLOAD_MAX_BYTES`) are converted to `data:` URLs and stored in the BlueprintDoc, which is then JSON-serialized to localStorage. A single 10MB image becomes ~13MB as base64 in a data: URL. localStorage typically has a 5-10MB limit.
- **Fix:** Use IndexedDB for image storage, or use `URL.createObjectURL()` with Blob storage. Compress images before storing.

### H3. SeatPicker O(n) scan on every pointer move
- **File:** `src/components/venue/SeatField.tsx`
- **Issue:** The `onPointerMove` handler in `SeatPicker` iterates through ALL seats (up to 40,000+) on every mouse move to find the nearest seat to the ray. At 60fps mouse events, this is 40,000 × 60 = 2.4M distance calculations per second.
- **Fix:** Use a spatial index (octree, BVH, or grid-based spatial hash) for O(log n) lookups. Three.js provides `Octree` helpers, or partition seats into grid cells.

### H4. Canvas textures created without disposal
- **File:** `src/components/venue/textures.ts`
- **Issue:** `pitchTexture()`, `courtTexture()`, and `noiseTexture()` create `CanvasTexture` objects. These are used in `useMemo` calls without cleanup functions. Each texture holds a canvas element and GPU texture memory that is never freed.
- **Fix:** Return a cleanup function from useMemo/useEffect that calls `texture.dispose()`.

### H5. useEffect keyboard handler with stale closures
- **File:** `src/components/venue/VenueStudio.tsx`
- **Issue:** The keyboard shortcut `useEffect` has `// eslint-disable-next-line react-hooks/exhaustive-deps` with a dependency array that likely doesn't include all referenced state variables. This means keyboard handlers capture stale values of `doc`, `tool`, `selected`, etc.
- **Fix:** Use `useCallback` with proper dependencies, or use refs for values that change frequently but shouldn't re-register the event listener.

### H6. No input validation on parseDoc beyond schema shape
- **File:** `src/lib/venue/blueprint.ts`
- **Issue:** `parseDoc()` calls `JSON.parse()` on arbitrary user-provided strings (from file import). While it validates the schema shape afterward, a maliciously crafted JSON with deeply nested objects or huge arrays could cause parsing to consume excessive memory/CPU before validation rejects it.
- **Fix:** Add a size limit check on the raw string before parsing. Consider using a streaming JSON parser for large inputs.

### H7. File upload MIME validation is client-side only
- **File:** `src/lib/venue/blueprint.ts` — `checkUpload()`
- **Issue:** `checkUpload()` validates `file.type` (MIME type) which is derived from the file extension, not the actual file content. A user can rename any file to `.png` and it will pass validation. The file is then read as a data: URL and stored. If rendered in an `<img>` tag, a malicious SVG could execute JavaScript.
- **Fix:** Validate file magic bytes (file signature). For SVG uploads, sanitize the content to remove script tags and event handlers.

### H8. No Content Security Policy headers
- **File:** `src/server.ts`, `src/start.ts`
- **Issue:** No CSP headers are set on any responses. This means if any XSS vector exists (e.g., via SVG upload), there are no browser-level protections against script execution.
- **Fix:** Add CSP headers via middleware: `script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;`

---

## MEDIUM — Should Fix

### M1. useHistory stores full document snapshots
- **File:** `src/hooks/use-history.ts`
- **Issue:** Each undo step stores a complete deep clone of the document (via `structuredClone`). With 100 max history entries and venue documents containing thousands of seats plus a data: URL background image, this can consume hundreds of megabytes of RAM.
- **Fix:** Use structural sharing or diff-based undo. Only store the delta between states.

### M2. Element IDs use Date.now() — collision risk
- **File:** `src/lib/venue/blueprint.ts`
- **Issue:** `let counter = 0; function nextId() { return 'el_' + Date.now() + '_' + counter++; }` — if the page is loaded at the same millisecond in two tabs, or if the counter resets on hot reload, IDs can collide. Not cryptographically unique.
- **Fix:** Use `crypto.randomUUID()` which is available in all modern browsers and produces guaranteed unique IDs.

### M3. Booking hold timer not cleaned up on unmount
- **File:** `src/components/venue/VenueExperience.tsx`
- **Issue:** The hold expiry check uses `useEffect` with `setInterval` or `setTimeout`. If the component unmounts (user navigates away) while seats are held, the timer callback may try to update state on an unmounted component. The `BookingStore.simulate()` interval also leaks.
- **Fix:** Clear all timers in useEffect cleanup. Call a `store.destroy()` method that clears the simulation interval.

### M4. console.error monkey-patching is fragile
- **File:** `src/lib/error-capture.ts`
- **Issue:** Replaces `console.error` globally to capture errors. This breaks if: (a) another library also patches console.error, (b) the original is captured before this module loads, (c) errors occur during the patching itself. The TTL mechanism using `setTimeout` to clear captured errors after 5s could race.
- **Fix:** Use a dedicated error boundary + window.onerror/unhandledrejection listeners instead of monkey-patching console.

### M5. Camera lerp animation has no frame-rate independence
- **File:** `src/components/venue/CameraRig.tsx`
- **Issue:** Camera transitions use `MathUtils.lerp` with a fixed alpha (e.g., `lerp(current, target, 0.08)`) in `useFrame`. This alpha assumes a consistent frame rate. At 30fps vs 120fps, the animation speed differs by 4x.
- **Fix:** Use delta-time-based interpolation: `lerp(current, target, 1 - Math.pow(1 - speed, delta * 60))`.

### M6. SectionPanel renders all seats in a section without virtualization
- **File:** `src/components/venue/VenueExperience.tsx`
- **Issue:** The `SectionPanel` sub-component renders a button for every seat in the selected section. For large sections (1000+ seats), this creates 1000+ DOM elements in a grid, causing jank on open.
- **Fix:** Use virtual scrolling (e.g., `react-window`) for the seat grid, or paginate sections.

### M7. No rate limiting on booking toggle operations
- **File:** `src/lib/venue/booking.ts`
- **Issue:** `toggle()` can be called as fast as the user can click. While `MAX_SEATS = 10` limits total selections, rapid toggling causes rapid re-renders and state updates.
- **Fix:** Add a debounce/throttle on toggle operations, or use `requestAnimationFrame` to batch updates.

### M8. TypeScript @ts-expect-error on JSON import
- **File:** `src/lib/venue/venues.ts`
- **Issue:** `// @ts-expect-error – json import` suppresses type checking on the cinema-auditorium.json import. If the JSON structure changes, TypeScript won't catch the mismatch.
- **Fix:** Add a proper type declaration for JSON imports, or use Zod to validate the imported data at runtime.

### M9. Missing error boundary around Canvas
- **File:** `src/components/venue/VenueExperience.tsx`
- **Issue:** R3F's `<Canvas>` can crash on WebGL context loss (tab backgrounded, GPU driver crash). There's no React error boundary wrapping the Canvas, so a WebGL crash takes down the entire page.
- **Fix:** Wrap `<Canvas>` in a dedicated error boundary that shows a "WebGL crashed, click to reload" UI.

### M10. Outdated dev dependency — jsdom 20.0.3
- **File:** `package.json`
- **Issue:** jsdom 20.0.3 is from 2023. Current version is 25.x. Older versions have known security vulnerabilities and missing API support.
- **Fix:** Update to jsdom >=25.0.0.

---

## LOW — Nice to Fix

### L1. No loading state for venue generation
- **File:** `src/routes/venue.$venueId.tsx`
- **Issue:** Venue generation (`generateStadium`, etc.) is synchronous and can take 100-500ms for 40k seats. During this time, the UI freezes with no loading indicator.
- **Fix:** Show a loading skeleton, or move generation to a Web Worker.

### L2. Missing keyboard accessibility in seat selection
- **File:** `src/components/venue/SeatField.tsx`
- **Issue:** Seat selection relies entirely on pointer/mouse events (`onPointerMove`, `onClick`). There's no keyboard navigation for accessibility (arrow keys to move between seats, Enter to select).
- **Fix:** Add keyboard event handlers for seat navigation. Consider ARIA attributes for screen readers.

### L3. No viewport meta tag for mobile
- **File:** `src/routes/__root.tsx`
- **Issue:** While Google Fonts links are present, there's no explicit `<meta name="viewport" content="width=device-width, initial-scale=1">` in the meta tags. Mobile browsers may not scale properly.
- **Fix:** Add viewport meta tag to the root route's `head` function.

### L4. Studio tool keyboard shortcuts not documented in UI
- **File:** `src/components/venue/VenueStudio.tsx`
- **Issue:** Keyboard shortcuts (V for select, H for pan, S for section, B for block, F for focal, etc.) are implemented but not shown anywhere in the UI. Users have no way to discover them.
- **Fix:** Add a keyboard shortcut cheatsheet/tooltip or legend to the studio UI.

### L5. No dark mode support in studio
- **File:** `src/components/venue/VenueStudio.tsx`, `src/components/studio/Editor2D.tsx`
- **Issue:** The studio uses hardcoded colors (white backgrounds, black strokes) in the SVG editor. With Tailwind's dark mode support elsewhere, the studio doesn't adapt.
- **Fix:** Use CSS variables or Tailwind dark: variants for studio colors.

### L6. Blueprint export filename is hardcoded
- **File:** `src/components/venue/VenueStudio.tsx`
- **Issue:** Export saves as a fixed filename pattern. If the user exports multiple times, the browser may append numbers, but there's no version tracking.
- **Fix:** Include a timestamp or version number in the export filename.

### L7. No test coverage for 3D components
- **File:** `src/test/`
- **Issue:** Tests exist only for booking logic, blueprint logic, and routing. No tests for the actual 3D rendering components (SeatField, CameraRig, Scenes), the studio editor (Editor2D), or the venue experience flow.
- **Fix:** Add integration tests using `@react-three/test-renderer` for 3D components. Add Playwright/Cypress E2E tests for critical user flows.

---

## Architecture Notes

1. **SSR is correctly disabled** for Canvas routes (`ssr: false` on studio and venue routes). This prevents Three.js from running on the server.
2. **CSRF middleware** is properly configured for server functions in `start.ts`.
3. **QueryClient per request** in router.tsx correctly prevents SSR data leaks.
4. **useSyncExternalStore** for booking state is the correct React 18+ pattern for external stores.
5. **Deterministic PRNG (mulberry32)** for simulating sold seats is a good approach for reproducible demos.
6. **Custom ray-to-point picking** (instead of mesh raycasting) is architecturally correct for InstancedMesh with 40k instances — standard raycasting would be even slower.

---

## Recommended Fix Priority

1. **C1-C5** — Fix all critical issues first (crashes, memory leaks, data integrity)
2. **H1-H2** — localStorage issues will cause immediate failures in Safari private browsing
3. **H3** — Performance is unusable with O(n) per frame at 40k seats
4. **H7-H8** — Security issues (file upload bypass, missing CSP)
5. **M1-M3** — Memory issues that degrade over time
6. **Everything else** — Quality-of-life improvements
