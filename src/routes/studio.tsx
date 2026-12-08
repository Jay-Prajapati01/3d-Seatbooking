import { createFileRoute } from "@tanstack/react-router";
import { VenueStudio } from "@/components/venue/VenueStudio";

export const Route = createFileRoute("/studio")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Venue Builder — blueprint to 3D | CineView" },
      { name: "description", content: "Upload a floor plan, calibrate scale, draw sections and extrude a 3D seat map instantly." },
      { property: "og:title", content: "Venue Builder — blueprint to 3D | CineView" },
      { property: "og:description", content: "Upload a floor plan and turn it into a 3D seat map." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VenueStudio,
});
