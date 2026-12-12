import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { getVenue } from "@/lib/venue/venues";
import { VenueExperience } from "@/components/venue/VenueExperience";

export const Route = createFileRoute("/venue/$venueId")({
  ssr: false,
  loader: ({ params }) => {
    const v = getVenue(params.venueId);
    if (!v) throw notFound();
    return { id: v.id, name: v.name, tagline: v.tagline };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} — 3D seat map | Cineview` : "Venue | Cineview";
    const description = loaderData ? `${loaderData.tagline}. Pick seats in 3D and preview the view.` : "Interactive 3D seat map.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: VenuePage,
  errorComponent: () => (
    <div className="flex min-h-dvh items-center justify-center p-6 text-center">
      <div>
        <p className="mb-4">This venue couldn't load.</p>
        <Link to="/" className="text-primary underline">Back to venues</Link>
      </div>
    </div>
  ),
  notFoundComponent: () => (
    <div className="flex min-h-dvh items-center justify-center p-6 text-center">
      <div>
        <p className="mb-4">We couldn't find that venue.</p>
        <Link to="/" className="text-primary underline">Back to venues</Link>
      </div>
    </div>
  ),
});

function VenuePage() {
  const { id } = Route.useLoaderData();
  const venue = getVenue(id);
  if (!venue) return <div className="flex min-h-screen items-center justify-center"><p>Venue not found</p></div>;
  return <VenueExperience key={id} venue={venue} />;
}
