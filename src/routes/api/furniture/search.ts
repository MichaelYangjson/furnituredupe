import { createFileRoute } from '@tanstack/react-router';

import { listPublishedFurniture } from '@/modules/furniture-catalog/service';
import { searchFurniture } from '@/modules/furniture/service';
import { furnitureSearchSchema } from '@/lib/furniture-search';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';

const maxBodySize = 710_000;

async function POST({ request }: { request: Request }) {
  const throttled = enforceMinIntervalRateLimit(request, {
    intervalMs: 1800,
    trustForwardedIp: false,
  });
  if (throttled) {
    return respErr('Please wait a moment before searching again.', {
      status: 429,
      headers: { 'retry-after': throttled.headers.get('retry-after') ?? '2' },
    });
  }

  if (
    !request.body ||
    !request.headers.get('content-type')?.startsWith('application/json')
  ) {
    return respErr('Send a JSON search request.', { status: 415 });
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBodySize) {
        await reader.cancel();
        return respErr('The search request is too large.', { status: 413 });
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    const input = furnitureSearchSchema.safeParse(JSON.parse(body));
    if (!input.success) {
      return respErr(
        'Enter a description, paste a product link, or upload a JPG, PNG or WebP photo under 500 KB.',
        { status: 400 }
      );
    }
    try {
      return respData(
        await searchFurniture(input.data, await listPublishedFurniture()),
        {
          headers: { 'cache-control': 'no-store' },
        }
      );
    } catch {
      return respErr(
        input.data.locale === 'zh'
          ? '暂时无法完成搜索，请重试或描述家具的款式。'
          : 'Search is temporarily unavailable. Try again or describe the piece you’re looking for.',
        { status: 503 }
      );
    }
  } catch {
    return respErr('Invalid search request.', { status: 400 });
  } finally {
    reader.releaseLock();
  }
}

export const Route = createFileRoute('/api/furniture/search')({
  server: { handlers: { POST } },
});
