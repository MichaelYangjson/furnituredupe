export async function readBoundedJson(
  request: Request,
  maxBytes: number
): Promise<unknown> {
  if (
    request.headers
      .get('content-type')
      ?.split(';', 1)[0]
      .trim()
      .toLowerCase() !== 'application/json' ||
    !request.body
  )
    throw new Response(null, { status: 415 });
  if (Number(request.headers.get('content-length')) > maxBytes)
    throw new Response(null, { status: 413 });

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      length += value.byteLength;
      if (length > maxBytes) throw new Response(null, { status: 413 });
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
