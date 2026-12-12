# Camera and view-from-seat

**Doc ID:** DOC-011 · **Status:** active · **Last updated:** 2026-12-12 · **Area:** Rendering

## Summary
An orbit overview plus a first-person view from a chosen seat.

## How it works
- **Orbit:** damped controls with limited tilt and zoom distance.
- **Fly-to:** smooth move to a section, row or seat; grabbing the camera cancels it.
- **Seat view:** eye height 1.15 m above the seat, facing the focal point; drag to look, scroll to change field of view.
- Leaving seat view returns to the previous orbit position.

## Key files
- `src/components/venue/CameraRig.tsx`
