import { z } from 'zod';

import { furnitureCategories } from './furniture-catalog';
import { furnitureObjectSchema, searchIntentSchema } from './furniture-search';

interface FurnitureAI {
  run(
    model: string,
    input: Record<string, unknown>
  ): Promise<{
    response?: unknown;
    choices?: { message?: { content?: string } }[];
  }>;
}

const textIntent = searchIntentSchema
  .pick({
    category: true,
    color: true,
    material: true,
    shape: true,
    style: true,
    max_price_usd: true,
    max_width_inches: true,
  })
  .partial();

async function furnitureAI(
  messages: { role: string; content: unknown }[],
  model: string,
  timeoutMs = 6500
) {
  const ai = (globalThis as { __CF_ENV__?: { AI?: FurnitureAI } }).__CF_ENV__
    ?.AI;
  if (!ai) return;
  let timer: number | ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      ai.run(model, { messages, max_tokens: 1200, temperature: 0 }),
      new Promise<undefined>((resolve) => {
        timer = globalThis.setTimeout(resolve, timeoutMs);
      }),
    ]);
    const output = result?.response ?? result?.choices?.[0]?.message?.content;
    return typeof output === 'string'
      ? JSON.parse(output.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ''))
      : output;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

const attributes = `Category must be one of ${furnitureCategories.join(', ')}. Use English feature arrays named color, material, shape, style (empty if unknown).`;

export async function describeFurniturePhoto(
  image: string,
  locale: 'en' | 'zh'
) {
  const result = await furnitureAI(
    [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Identify up to 8 separate visible furniture pieces, including rugs and lighting. Exclude accessories and people. Return JSON only as {"objects":[{"category":"sofas","label":"Cream sofa on the left","color":["cream"],"material":[],"shape":[],"style":[]}]}. If nothing qualifies, return {"objects":[]}. ${attributes} Use ${locale === 'zh' ? 'Chinese' : 'English'} labels, with positions to distinguish items. Omit uncertain materials.`,
          },
          { type: 'image_url', image_url: { url: image } },
        ],
      },
    ],
    '@cf/meta/llama-4-scout-17b-16e-instruct',
    15_000
  );
  return z
    .object({ objects: z.array(furnitureObjectSchema).max(8) })
    .safeParse(result).data?.objects;
}

export async function interpretFurnitureText(message: string) {
  const result = await furnitureAI(
    [
      {
        role: 'system',
        content: `Extract furniture shopping criteria from the latest user message. Return a JSON object only. ${attributes} Optional numeric fields max_price_usd and max_width_inches are for explicit USD budget and overall width limits only. Convert width units to inches. Omit category when the user gives no category. Omit exclusions, retailer information, and products. Never infer unstated constraints.`,
      },
      { role: 'user', content: message },
    ],
    '@cf/meta/llama-3.1-8b-instruct'
  );
  return textIntent.safeParse(result).data;
}
