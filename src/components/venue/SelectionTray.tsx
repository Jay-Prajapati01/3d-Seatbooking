import { useState } from "react";
import { ChevronDown, ChevronUp, Clock, Eye, Ticket, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { priceBreakdown } from "@/lib/venue/booking";
import { cn } from "@/lib/utils";

export type TrayItem = { idx: number; label: string; tierName: string; price: number; color: string };

const money = (n: number) => `$${n.toFixed(2)}`;

export function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function SelectionTray({
  items, remaining, onRemove, onClear, onCheckout, onView,
}: {
  items: TrayItem[];
  remaining: number | null;
  onRemove: (idx: number) => void;
  onClear: () => void;
  onCheckout: () => void;
  onView: (idx: number) => void;
}) {
  const [open, setOpen] = useState(true);
  if (items.length === 0) return null;
  const { subtotal, fees, total } = priceBreakdown(items.map((i) => i.price));
  const urgent = remaining !== null && remaining < 60_000;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-border bg-panel shadow-2xl backdrop-blur-md sm:w-96">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Ticket className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">
              {items.length} seat{items.length > 1 ? "s" : ""} held · {money(total)}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {remaining !== null && (
            <span
              className={cn(
                "flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs",
                urgent ? "bg-destructive text-destructive-foreground" : "bg-secondary text-secondary-foreground",
              )}
              aria-label="Hold time remaining"
            >
              <Clock className="h-3 w-3" />
              {formatClock(remaining)}
            </span>
          )}
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </div>
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4">
          <ul className="max-h-48 space-y-1 overflow-y-auto py-2">
            {items.map((it) => (
              <li key={it.idx} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: it.color }} />
                <div className="min-w-0">
                  <div className="truncate">{it.label}</div>
                  <div className="truncate text-xs text-muted-foreground">{it.tierName}</div>
                </div>
                <span className="font-mono text-xs">{money(it.price)}</span>
                <button type="button" aria-label={`View from ${it.label}`} onClick={() => onView(it.idx)} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label={`Remove ${it.label}`} onClick={() => onRemove(it.idx)} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-border pt-2 font-mono text-xs">
            <div className="flex justify-between text-muted-foreground"><dt>Tickets</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>Service fees (12%)</dt><dd>{money(fees)}</dd></div>
            <div className="flex justify-between text-sm font-semibold"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <Button variant="secondary" size="sm" onClick={onClear}>Release</Button>
            <Button size="sm" onClick={onCheckout}>Book {items.length} seat{items.length > 1 ? "s" : ""}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
