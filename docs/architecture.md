# Project architecture

- Venue geometry, blueprint data, and booking rules live as plain TypeScript in `src/lib/venue/`.
- React components in `src/components/venue/` render venue scenes and seat maps.
- Studio editing UI lives in `src/components/studio/`; edit history is managed by `src/hooks/use-history.ts`.
- Routes live in `src/routes/`; the root route provides document metadata and shared providers.
- Seat state is managed by the booking store and read by React through `useSyncExternalStore`.
- Multi-user seat holds are currently simulated in the browser. Shared holds require a realtime backend.

For local setup and available scripts, see the [main README](../README.md).
