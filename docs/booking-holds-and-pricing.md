# Booking, holds and pricing

**Doc ID:** DOC-009 · **Status:** active · **Last updated:** 2026-12-12 · **Area:** Booking

## Summary
In-browser demo booking. There is no server, shared inventory or payment.

## Rules
- Seat status in a `Uint8Array`: 0 available, 1 held by others, 2 sold, 3 yours.
- Up to 10 seats (`MAX_SEATS`). Held and sold seats cannot be picked.
- The 10-minute hold (`HOLD_MS`) starts with the first seat; on expiry all your seats are released.
- Fees are 12% of the subtotal, calculated in integer cents.
- "Book" marks your seats sold in memory only.

## Simulated guests
- Initial sold seats come from a seeded generator (`mulberry32`), so reloads look the same.
- Every 1.4 s other "guests" hold, release or buy seats and feed the live list. Paused while the tab is hidden; off for the cinema.

## Selection tray
Lists seats with tier and price, countdown (red under 1 minute), view-from-seat and remove buttons, totals, Release and Book.

## Key files
- `src/lib/venue/booking.ts`
- `src/components/venue/SelectionTray.tsx`
- `src/test/booking.test.ts`
