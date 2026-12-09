import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';

export function isPublicRetailerAddress(address: string) {
  const family = isIP(address);
  if (family === 6) {
    // Global unicast only. Reject transition, documentation and reserved blocks.
    const [first, second] = address.toLowerCase().split(':');
    const prefix = Number.parseInt(first, 16);
    return (
      prefix >= 0x2000 &&
      prefix < 0x4000 &&
      !(
        prefix === 0x2001 &&
        (Number.parseInt(second || '0', 16) < 0x200 || second === 'db8')
      ) &&
      prefix !== 0x2002 &&
      prefix !== 0x3fff
    );
  }
  if (family !== 4) return false;
  const [a, b, c] = address.split('.').map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 &&
      (b === 168 ||
        (b === 0 && [0, 2].includes(c)) ||
        (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113) ||
    address === '168.63.129.16'
  );
}

async function workersAddresses(hostname: string, signal: AbortSignal) {
  return (
    await Promise.all(
      [1, 28].map(async (type) => {
        const endpoint = new URL('https://cloudflare-dns.com/dns-query');
        endpoint.search = new URLSearchParams({
          name: hostname,
          type: String(type),
        }).toString();
        const reply = await fetch(endpoint, {
          headers: { accept: 'application/dns-json' },
          redirect: 'error',
          signal,
        });
        if (!reply.ok) throw new Error('DNS lookup unavailable');
        const dns: {
          Status?: number;
          Answer?: { type: number; data: string }[];
        } = await reply.json();
        if (dns.Status !== 0) throw new Error('DNS lookup failed');
        return (dns.Answer ?? [])
          .filter((answer) => answer.type === type)
          .map((answer) => answer.data);
      })
    )
  ).flat();
}

async function nodeAddresses(hostname: string, signal: AbortSignal) {
  signal.throwIfAborted();
  let abort: (() => void) | undefined;
  try {
    const records = await Promise.race([
      lookup(hostname, { all: true }),
      new Promise<never>((_, reject) => {
        abort = () => reject(signal.reason);
        signal.addEventListener('abort', abort, { once: true });
      }),
    ]);
    return records.map(({ address }) => address);
  } finally {
    if (abort) signal.removeEventListener('abort', abort);
  }
}

/** Call after validating the URL against a retailer-specific hostname and path. */
export async function fetchPublicRetailer(
  url: URL,
  accept: string,
  signal: AbortSignal
) {
  if (url.protocol !== 'https:' || url.port || url.username || url.password)
    return;
  const headers = {
    accept,
    'accept-language': 'en-US,en;q=0.9',
    'user-agent': 'FurnitureDupe/1.0',
  };
  const workers = Boolean((globalThis as { __CF_ENV__?: unknown }).__CF_ENV__);
  const addresses = workers
    ? await workersAddresses(url.hostname, signal)
    : await nodeAddresses(url.hostname, signal);
  signal.throwIfAborted();
  if (
    !addresses.length ||
    addresses.some((address) => !isPublicRetailerAddress(address))
  )
    return;
  if (workers) {
    // Standard Workers fetch uses public egress. No private-network binding is used.
    return fetch(url, { headers, redirect: 'manual', signal });
  }

  // Connect to the checked IP while keeping the retailer hostname for SNI,
  // certificate validation and the HTTP Host header.
  const address = addresses.find((value) => isIP(value) === 4) ?? addresses[0];
  return new Promise<Response>((resolve, reject) => {
    get(
      {
        hostname: address,
        servername: url.hostname,
        path: url.pathname + url.search,
        headers: { ...headers, host: url.host },
        agent: false,
        signal,
      },
      (response) => {
        const status = response.statusCode ?? 502;
        const outputHeaders = new Headers();
        for (const [name, value] of Object.entries(response.headers)) {
          if (typeof value === 'string') outputHeaders.set(name, value);
        }
        if ([204, 205, 304].includes(status)) response.resume();
        resolve(
          new Response(
            [204, 205, 304].includes(status)
              ? null
              : (Readable.toWeb(response) as ReadableStream<Uint8Array>),
            { status, headers: outputHeaders }
          )
        );
      }
    ).on('error', reject);
  });
}
