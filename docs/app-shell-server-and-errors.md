# App shell, server, errors and security

**Doc ID:** DOC-015 · **Status:** open · **Last updated:** 2026-12-12 · **Area:** Platform

## Summary
Page shell, router, server entry and error handling.

## How it works
- `__root.tsx`: HTML shell, meta tags, fonts, query client, toasts, 404 and error screens.
- `router.tsx`: one `QueryClient` per request.
- `start.ts`: request middleware for security headers, errors and CSRF (server functions).
- `server.ts` with `error-capture.ts` turns swallowed server-render errors into an error page.
- `lovable-error-reporting.ts` forwards errors to the Lovable editor when present.

## Key files
- `src/routes/__root.tsx`, `src/router.tsx`, `src/start.ts`, `src/server.ts`
- `src/lib/error-capture.ts`, `error-page.ts`, `lovable-error-reporting.ts`

## Open items
- **High:** the security headers are not applied. `next()` returns an object containing `response`, but the code checks `res instanceof Response`. Audit fix H8 does not work.
- `user-scalable=no` blocks pinch-zoom for low-vision users.
