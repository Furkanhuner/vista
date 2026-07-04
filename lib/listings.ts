/**
 * Real listing CRUD against Supabase (table `listings` + storage bucket
 * `photos`). The schema lives in supabase/schema.sql. Photos are uploaded to
 * the public bucket first; the row stores their public URLs.
 */
import { getSupabase } from "@/lib/supabase";
import type { ListingStatus } from "@/lib/demo/data";

export interface DbListing {
  id: string;
  created_at: string;
  address: string;
  district: string;
  price: string;
  beds: number;
  area: number;
  status: ListingStatus;
  photo_urls: string[];
}

export interface NewListingInput {
  address: string;
  district: string;
  price: string;
  beds: number;
  area: number;
  photos: File[];
}

const BUCKET = "photos";

export async function fetchListings(): Promise<DbListing[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as DbListing[];
}

export async function createListing(input: NewListingInput): Promise<DbListing> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");

  const folder = crypto.randomUUID();
  const photoUrls: string[] = [];
  for (const [i, file] of input.photos.entries()) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${folder}/${i}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type || undefined,
    });
    if (error) throw new Error(error.message);
    photoUrls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
  }

  const { data, error } = await supabase
    .from("listings")
    .insert({
      address: input.address,
      district: input.district,
      price: input.price,
      beds: input.beds,
      area: input.area,
      status: "queued" satisfies ListingStatus,
      photo_urls: photoUrls,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as DbListing;
}

export async function deleteListing(listing: DbListing): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");

  // Remove the photos first; their storage paths sit after "/photos/" in the
  // public URL.
  const paths = listing.photo_urls
    .map((u) => u.split(`/${BUCKET}/`)[1])
    .filter((p): p is string => Boolean(p));
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);

  const { error } = await supabase.from("listings").delete().eq("id", listing.id);
  if (error) throw new Error(error.message);
}
