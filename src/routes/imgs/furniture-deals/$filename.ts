import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createFileRoute } from '@tanstack/react-router';

import { findPublishedFurniture } from '@/modules/furniture-catalog/service';

const noStore = { 'Cache-Control': 'private, no-store' };
const imageHeaders = {
  ...noStore,
  'Content-Type': 'image/webp',
  'X-Content-Type-Options': 'nosniff',
};

async function serveImage({
  request,
  params,
}: {
  request: Request;
  params: { filename: string };
}) {
  const missing = () => new Response(null, { status: 404, headers: noStore });
  const id = params.filename.match(/^([a-z0-9-]{1,100})\.webp$/)?.[1];
  if (!id) return missing();
  const listing = await findPublishedFurniture(id);
  if (listing?.image !== `/imgs/furniture-deals/${params.filename}`)
    return missing();

  const assets = (
    globalThis as {
      __CF_ENV__?: { ASSETS?: { fetch(request: Request): Promise<Response> } };
    }
  ).__CF_ENV__?.ASSETS;
  if (assets) {
    const source = await assets.fetch(
      new Request(new URL(listing.image, request.url), {
        method: request.method,
      })
    );
    return source.ok &&
      source.headers.get('content-type')?.startsWith('image/webp')
      ? new Response(source.body, { headers: imageHeaders })
      : missing();
  }
  const bytes = await readFile(
    resolve('private-assets/furniture/furniture-deals', params.filename)
  ).catch(() => undefined);
  return bytes
    ? new Response(request.method === 'HEAD' ? null : bytes, {
        headers: imageHeaders,
      })
    : missing();
}

export const Route = createFileRoute('/imgs/furniture-deals/$filename')({
  server: { handlers: { GET: serveImage, HEAD: serveImage } },
});
