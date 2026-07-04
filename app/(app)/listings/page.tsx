"use client";

import { useEffect, useState } from "react";
import { Play, Wand2, Clapperboard, PanelsTopLeft, ImagePlus, BedDouble, Maximize, Plus, Trash2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PropertyImage, type Scene } from "@/components/property-image";
import { NewListingDialog } from "@/components/app/new-listing-dialog";
import { useLang } from "@/components/i18n/language-provider";
import { listings as demoListings, type ListingStatus } from "@/lib/demo/data";
import { supabaseConfigured } from "@/lib/supabase";
import { deleteListing, fetchListings, type DbListing } from "@/lib/listings";
import { cn } from "@/lib/utils";

const statusLabel = {
  queued: { tr: "Kuyrukta", en: "Queued" }, enhancing: { tr: "İyileştiriliyor", en: "Enhancing" },
  staged: { tr: "Döşendi", en: "Staged" }, ready: { tr: "Hazır", en: "Ready" },
} as const;
const statusTone = { queued: "neutral", enhancing: "warning", staged: "info", ready: "success" } as const;

/** Unified card shape for demo rows and real DB rows. */
interface CardListing {
  id: string;
  address: string;
  district: string;
  price: string;
  beds: number;
  area: number;
  status: ListingStatus;
  photos: number;
  video: boolean;
  tour: boolean;
  photoUrl?: string;
  hue: string;
  scene: Scene;
  db?: DbListing;
}

const SCENES: Scene[] = ["city", "coast", "house", "loft", "vineyard"];
const HUES = ["255", "210", "150", "30", "200", "110"];

function fromDb(l: DbListing): CardListing {
  // Deterministic placeholder art for rows without photos.
  const seed = [...l.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    id: l.id, address: l.address, district: l.district, price: l.price,
    beds: l.beds, area: l.area, status: l.status, photos: l.photo_urls.length,
    video: false, tour: false, photoUrl: l.photo_urls[0],
    hue: HUES[seed % HUES.length], scene: SCENES[seed % SCENES.length], db: l,
  };
}

export default function ListingsPage() {
  const { lang, t } = useLang();
  const [filter, setFilter] = useState<ListingStatus | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const live = supabaseConfigured();
  const [rows, setRows] = useState<CardListing[] | null>(() =>
    live ? null : demoListings.map((l) => ({ ...l })),
  );
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const m = {
    tr: {
      title: "İlanlar", sub: live ? "Portföyün — Supabase'e kayıtlı gerçek ilanların." : "Tüm portföyün ve görselleştirme durumları (demo veri).",
      add: "Yeni ilan", all: "Tümü", empty: "Henüz ilan yok — ilkini oluştur.", del: "Sil",
      demoBadge: "Demo veri", loadErr: "İlanlar yüklenemedi",
    },
    en: {
      title: "Listings", sub: live ? "Your portfolio — real listings stored in Supabase." : "Your whole portfolio and its visualization status (demo data).",
      add: "New listing", all: "All", empty: "No listings yet — create the first one.", del: "Delete",
      demoBadge: "Demo data", loadErr: "Couldn't load listings",
    },
  }[lang];

  useEffect(() => {
    if (!live) return;
    fetchListings()
      .then((data) => setRows(data.map(fromDb)))
      .catch((e) => { setError(e instanceof Error ? e.message : String(e)); setRows([]); });
  }, [live]);

  async function handleDelete(card: CardListing) {
    if (!card.db) return;
    setDeleting(card.id);
    try {
      await deleteListing(card.db);
      setRows((r) => (r ?? []).filter((x) => x.id !== card.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleting(null);
    }
  }

  const filters: (ListingStatus | "all")[] = ["all", "ready", "staged", "enhancing", "queued"];
  const shown = (rows ?? []).filter((l) => filter === "all" || l.status === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
            {m.title}
            {!live && <Badge tone="neutral">{m.demoBadge}</Badge>}
          </h2>
          <p className="text-sm text-muted-foreground">{m.sub}</p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)} disabled={!live}>
          <Plus className="h-4 w-4" /> {m.add}
        </Button>
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{m.loadErr}: {error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn("rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
              filter === f ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted")}>
            {f === "all" ? m.all : t(statusLabel[f])}
          </button>
        ))}
      </div>

      {rows === null ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-border py-20 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : shown.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-border py-20 text-sm text-muted-foreground">
          {m.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => (
            <div key={l.id} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-pop">
              <div className="relative">
                {l.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.photoUrl} alt={l.address} className="aspect-video w-full object-cover" />
                ) : (
                  <PropertyImage scene={l.scene} hue={l.hue} className="aspect-video w-full" />
                )}
                <Badge tone={statusTone[l.status]} className="absolute left-3 top-3 capitalize shadow-sm">{t(statusLabel[l.status])}</Badge>
                {l.price && <span className="absolute bottom-3 left-3 rounded-md bg-black/55 px-2 py-0.5 text-[12px] font-semibold text-white backdrop-blur">{l.price}</span>}
                {l.video && <span className="absolute bottom-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-foreground"><Play className="h-3.5 w-3.5 translate-x-px fill-current" /></span>}
              </div>
              <div className="p-4">
                <p className="truncate font-medium">{l.address}</p>
                <p className="text-xs text-muted-foreground">{l.district}</p>
                <div className="mt-3 flex items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{l.beds}</span>
                  <span className="inline-flex items-center gap-1"><Maximize className="h-3.5 w-3.5" />{l.area} m²</span>
                  <span className="inline-flex items-center gap-1"><ImagePlus className="h-3.5 w-3.5" />{l.photos}</span>
                  <span className="ml-auto flex items-center gap-1.5">
                    {l.video && <Clapperboard className="h-3.5 w-3.5 text-primary" />}
                    {l.tour && <PanelsTopLeft className="h-3.5 w-3.5 text-primary" />}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  {l.status !== "ready" && (
                    <Button variant="outline" size="sm" className="flex-1 gap-1.5"><Wand2 className="h-3.5 w-3.5" /> {lang === "tr" ? "Görselleştir" : "Visualize"}</Button>
                  )}
                  {l.db && (
                    <Button
                      variant="outline" size="sm" className="gap-1.5 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(l)} disabled={deleting === l.id} aria-label={m.del}
                    >
                      {deleting === l.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <NewListingDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={(l) => setRows((r) => [fromDb(l), ...(r ?? [])])}
      />
    </div>
  );
}
