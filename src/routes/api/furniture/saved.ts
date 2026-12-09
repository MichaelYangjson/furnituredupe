import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { listPublishedFurniture } from '@/modules/furniture-catalog/service';
import { readBoundedJson } from '@/lib/bounded-json';
import { respData, respErr } from '@/lib/resp';

const ids = z.array(z.string().regex(/^[a-z0-9-]{1,100}$/i)).max(100);
const headers = { 'Cache-Control': 'private, no-store' };

export const Route = createFileRoute('/api/furniture/saved')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const result = ids.safeParse(await readBoundedJson(request, 12_000));
          if (!result.success)
            return respErr('Invalid listing IDs.', { status: 400, headers });
          const products = new Map(
            (await listPublishedFurniture()).map((product) => [
              product.id,
              product,
            ])
          );
          return respData(
            [...new Set(result.data)].flatMap((id) => products.get(id) ?? []),
            { headers }
          );
        } catch (error) {
          return respErr('Invalid request.', {
            status: error instanceof Response ? error.status : 400,
            headers,
          });
        }
      },
    },
  },
});
