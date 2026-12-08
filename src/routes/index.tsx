import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Eye, Layers, Timer } from "lucide-react";
import { VENUE_SUMMARIES } from "@/lib/venue/venues";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CineView 3D Interactive Seat Booking System" },
      { name: "description", content: "Explore stadiums, theatres, arenas and amphitheatres in 3D, see the view from any seat, and turn floor plans into 3D seat maps." },
      { property: "og:title", content: "CineView 3D Interactive Seat Booking System" },
      { property: "og:description", content: "Pick seats in 3D, preview the view, and build venues from blueprints." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const glyph: Record<string, string> = { stadium: "◯", theater: "◠", arena: "▢", amphitheater: "◡" };

function Index() {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-16">
        <header className="mb-12 flex items-center gap-2 font-mono text-sm text-muted-foreground">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-primary font-bold text-primary-foreground">T</span>
          CINEVIEW
        </header>
        <section className="mb-14 max-w-3xl">
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Every seat, in three dimensions.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Fly over tens of thousands of seats, sit down in any of them to see the view, and hold your tickets for ten minutes while you decide.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/venue/$venueId" params={{ venueId: "stadium" }} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:bg-primary/90">
              Open the stadium <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/studio" className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2.5 font-medium hover:bg-accent">
              Build from a blueprint
            </Link>
          </div>
        </section>

        <section aria-labelledby="venues" className="mb-16">
          <h2 id="venues" className="mb-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">Demo venues</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VENUE_SUMMARIES.map((v) => (
              <Link key={v.id} to="/venue/$venueId" params={{ venueId: v.id }} className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary">
                <div className="mb-8 font-mono text-5xl text-primary">{glyph[v.id]}</div>
                <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{v.kind}</div>
                <h3 className="mt-1 font-semibold">{v.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.tagline}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm text-primary">Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-6 border-t border-border pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Layers, t: "40,000+ seats", d: "Every seat drawn and colour-coded by price, smooth even on phones." },
            { icon: Eye, t: "View from seat", d: "Sit at eye level and look around before you buy." },
            { icon: Timer, t: "10-minute holds", d: "Seats are yours while you decide. Others' holds update live." },
            { icon: Box, t: "Blueprint to 3D", d: "Upload a plan, set the scale, draw sections, get a venue." },
          ].map((f) => (
            <div key={f.t}>
              <f.icon className="mb-3 h-5 w-5 text-primary" />
              <h3 className="font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
