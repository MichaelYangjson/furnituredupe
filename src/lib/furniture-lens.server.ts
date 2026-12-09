import { z } from 'zod';

import { envConfigs } from '@/config';
import { normalizeFurnitureListing } from '@/lib/furniture-discovery.server';
import { furnitureLensMaxImageBytes } from '@/lib/furniture-search';

const matchSchema = z.object({
  title: z.string().trim().min(1).max(500),
  link: z.url().max(2048),
  thumbnail: z.url().max(2048),
  price: z
    .object({ extracted_value: z.number().positive(), currency: z.string() })
    .nullish()
    .catch(undefined),
  in_stock: z.boolean().optional().catch(undefined),
});

type VisualListing = {
  title: string;
  url: string;
  retailer: string;
  image: string;
  price: number | null;
};

async function uploadImage(image: string, key: string, signal: AbortSignal) {
  const data = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(image);
  if (!data || data[2].length > Math.ceil(furnitureLensMaxImageBytes / 3) * 4) {
    return;
  }
  const bytes = Uint8Array.from(atob(data[2]), (char) => char.charCodeAt(0));
  if (bytes.length > furnitureLensMaxImageBytes) return;

  const form = new FormData();
  form.set(
    'image',
    new Blob([bytes], { type: data[1] }),
    `photo.${data[1].slice(6)}`
  );
  form.set('api_key', key);
  const response = await fetch('https://serpapi.com/image', {
    method: 'POST',
    body: form,
    redirect: 'error',
    signal,
  });
  if (!response.ok) return;
  const upload = z.object({ image_id: z.string().min(1).max(200) });
  return upload.safeParse(await response.json()).data?.image_id;
}

export async function searchFurnitureByImage(input: {
  photo?: string;
  productImage?: string;
}): Promise<VisualListing[]> {
  const bindings = (globalThis as { __CF_ENV__?: { SERPAPI_API_KEY?: string } })
    .__CF_ENV__;
  const key = bindings?.SERPAPI_API_KEY || envConfigs.serpapi_api_key;
  if (!key || (!input.photo && !input.productImage)) return [];

  try {
    const signal = AbortSignal.timeout(8_000);
    const imageId = input.photo
      ? await uploadImage(input.photo, key, signal)
      : undefined;
    const query = new URL('https://serpapi.com/search.json');
    query.search = new URLSearchParams({
      engine: 'google_lens',
      type: 'visual_matches',
      country: 'us',
      hl: 'en',
      api_key: key,
    }).toString();
    if (imageId) query.searchParams.set('image_id', imageId);
    else if (input.productImage)
      query.searchParams.set('url', input.productImage);
    else return [];

    const response = await fetch(query, { redirect: 'error', signal });
    if (!response.ok) return [];
    const result = z.object({ visual_matches: z.array(z.unknown()) });
    const matches = result.safeParse(await response.json()).data
      ?.visual_matches;
    if (!matches) return [];

    const listings = new Map<string, VisualListing>();
    for (const match of matches.slice(0, 60)) {
      const { data } = matchSchema.safeParse(match);
      if (!data || data.in_stock === false) continue;
      const listing = normalizeFurnitureListing(data.link);
      if (!listing || listings.has(listing.url)) continue;
      const thumbnail = new URL(data.thumbnail);
      if (
        thumbnail.protocol !== 'https:' ||
        thumbnail.username ||
        thumbnail.password ||
        thumbnail.port ||
        !/^encrypted-tbn\d*\.gstatic\.com$/.test(thumbnail.hostname)
      )
        continue;

      const price = data.price;
      listings.set(listing.url, {
        ...listing,
        title: data.title.slice(0, 200),
        image: thumbnail.href,
        price:
          price && ['$', 'USD', 'US$'].includes(price.currency)
            ? price.extracted_value
            : null,
      });
      if (listings.size === 24) break;
    }
    return [...listings.values()];
  } catch {
    // The text and catalog search still work if the visual provider fails.
    return [];
  }
}
