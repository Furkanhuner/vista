"use client";

/**
 * New-listing modal. Uploads photos to the `photos` bucket, inserts the row
 * and hands the fresh listing back to the page. Bilingual like the rest of
 * the app.
 */
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useLang } from "@/components/i18n/language-provider";
import { createListing, type DbListing } from "@/lib/listings";

export function NewListingDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (listing: DbListing) => void;
}) {
  const { lang } = useLang();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  const m = {
    tr: {
      title: "Yeni ilan", sub: "İlan bilgilerini gir, fotoğrafları yükle.",
      address: "Başlık / adres", addressPh: "Deniz Manzaralı 3+1, Kat 5",
      district: "Semt, şehir", districtPh: "Kadıköy, İstanbul",
      price: "Fiyat", pricePh: "₺12.500.000",
      beds: "Oda", area: "m²",
      photos: "Fotoğraflar", photosHint: "JPG/PNG — birden fazla seçebilirsin",
      cancel: "Vazgeç", save: "İlanı oluştur", saving: "Yükleniyor…",
      needAddress: "Başlık / adres zorunlu.",
    },
    en: {
      title: "New listing", sub: "Enter the listing details and upload photos.",
      address: "Title / address", addressPh: "Sea-view 3+1, 5th floor",
      district: "District, city", districtPh: "Kadıköy, Istanbul",
      price: "Price", pricePh: "₺12,500,000",
      beds: "Beds", area: "m²",
      photos: "Photos", photosHint: "JPG/PNG — you can select several",
      cancel: "Cancel", save: "Create listing", saving: "Uploading…",
      needAddress: "Title / address is required.",
    },
  }[lang];

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const address = String(fd.get("address") ?? "").trim();
    if (!address) { setError(m.needAddress); return; }
    setSaving(true);
    setError(null);
    try {
      const listing = await createListing({
        address,
        district: String(fd.get("district") ?? "").trim(),
        price: String(fd.get("price") ?? "").trim(),
        beds: Number(fd.get("beds") ?? 1) || 1,
        area: Number(fd.get("area") ?? 0) || 0,
        photos,
      });
      formRef.current?.reset();
      setPhotos([]);
      onCreated(listing);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={m.title}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-pop">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">{m.title}</h2>
            <p className="text-sm text-muted-foreground">{m.sub}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label={m.cancel}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="nl-address">{m.address}</Label>
            <Input id="nl-address" name="address" placeholder={m.addressPh} disabled={saving} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nl-district">{m.district}</Label>
              <Input id="nl-district" name="district" placeholder={m.districtPh} disabled={saving} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nl-price">{m.price}</Label>
              <Input id="nl-price" name="price" placeholder={m.pricePh} disabled={saving} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nl-beds">{m.beds}</Label>
              <Input id="nl-beds" name="beds" type="number" min={0} defaultValue={2} disabled={saving} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nl-area">{m.area}</Label>
              <Input id="nl-area" name="area" type="number" min={0} defaultValue={100} disabled={saving} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nl-photos">{m.photos}</Label>
            <label htmlFor="nl-photos" className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground transition hover:bg-muted/50">
              <ImagePlus className="h-4 w-4 text-primary" />
              {photos.length
                ? photos.map((p) => p.name).join(", ")
                : m.photosHint}
            </label>
            <input
              id="nl-photos" type="file" accept="image/*" multiple className="sr-only" disabled={saving}
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
            />
          </div>

          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>{m.cancel}</Button>
            <Button type="submit" disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? m.saving : m.save}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
