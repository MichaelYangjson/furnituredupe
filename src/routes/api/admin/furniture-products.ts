import { createFileRoute } from '@tanstack/react-router';
import {
  authenticateAdmin,
  checkSessionOrigin,
  requirePermission,
} from '@/server/admin/auth';
import { adminErrorResponse } from '@/server/admin/execute';
import { AdminError } from '@/server/admin/types';
import { z } from 'zod';

import {
  createFurnitureListing,
  editFurnitureListing,
  listFurnitureForAdmin,
  setFurnitureListingPublished,
} from '@/modules/furniture-catalog/service';
import { readBoundedJson } from '@/lib/bounded-json';
import { furnitureListingAction } from '@/lib/furniture-listing';
import { respData, respErr } from '@/lib/resp';

const headers = { 'Cache-Control': 'private, no-store' };
const filters = z.object({
  page: z.coerce.number().int().min(1).max(10000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(20),
  search: z.string().max(120).catch(''),
});

async function authorize(request: Request) {
  const actor = await authenticateAdmin(request);
  requirePermission(actor, 'admin.*');
  checkSessionOrigin(request, actor);
}

function failure(error: unknown) {
  if (error instanceof Response || error instanceof SyntaxError)
    return respErr('Invalid request.', {
      status: error instanceof Response ? error.status : 400,
      headers,
    });
  const response = adminErrorResponse(error);
  response.headers.set('Cache-Control', headers['Cache-Control']);
  return response;
}

export const Route = createFileRoute('/api/admin/furniture-products')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          await authorize(request);
          return respData(
            await listFurnitureForAdmin(
              filters.parse(
                Object.fromEntries(new URL(request.url).searchParams)
              )
            ),
            { headers }
          );
        } catch (error) {
          return failure(error);
        }
      },
      POST: async ({ request }) => {
        try {
          await authorize(request);
          const change = furnitureListingAction.parse(
            await readBoundedJson(request, 12_000)
          );
          if (change.action === 'create') {
            const id = await createFurnitureListing(change.values);
            return respData({ id }, { status: 201, headers });
          }
          const found =
            change.action === 'edit'
              ? await editFurnitureListing(change.id, change.values)
              : await setFurnitureListingPublished(change.id, change.published);
          if (!found) throw new AdminError('Product not found.', 404);
          return respData({ id: change.id }, { headers });
        } catch (error) {
          return failure(error);
        }
      },
    },
  },
});
