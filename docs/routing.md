# Routing conventions

The app uses TanStack Start file-based routing. Route files live in `src/routes/`.

| File | URL |
| --- | --- |
| `index.tsx` | `/` |
| `studio.tsx` | `/studio` |
| `venue.$venueId.tsx` | `/venue/:venueId` |
| `__root.tsx` | Application shell for every page |

`src/routeTree.gen.ts` is generated. Do not edit it by hand; update route files and let the router plugin regenerate it.
