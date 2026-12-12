# Setup, build and testing

**Doc ID:** DOC-016 · **Status:** active · **Last updated:** 2026-12-12 · **Area:** Tooling

## Stack
React 19, TypeScript, TanStack Start and Router, React Three Fiber 9, drei 10, Three.js, Tailwind CSS 4, Vite 8, Vitest.

## Commands
| Command | Purpose |
|---------|---------|
| `npm install` | Install dependencies |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Run tests |
| `npm run lint` | Lint |

## Tests
- `src/test/booking.test.ts`: hold, limits, fees.
- `src/test/blueprint.test.ts`: seat generation, upload rules, file round-trip, rotation.
- `src/test/app-routing.test.tsx`: `/` matches a page.

Not covered: seat picking, security headers and the UI screens.

## Notes
- `vite.config.ts` uses the Lovable config, which already includes the main plugins; do not add them again.
- `src/components/ui/` holds shared UI components.
