# Routing conventions

The app uses TanStack Start file-based routing. Route files live in `src/routes/`.

| File | URL |
| --- | --- |
| `index.tsx` | `/` |
| `about.tsx` | `/about` |
| `users/index.tsx` | `/users` |
| `users/$id.tsx` | `/users/:id` |
| `posts/{-$category}.tsx` | `/posts/:category?` |
| `files/$.tsx` | `/files/*` |
| `_layout.tsx` | Layout route that renders children through `<Outlet />` |
| `__root.tsx` | Application shell for every page |

`src/routeTree.gen.ts` is generated. Do not edit it by hand; update route files and let the router plugin regenerate it.

