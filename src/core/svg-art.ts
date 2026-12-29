export type ArtworkCache = Pick<Cache, "match" | "put">;

export function svg(width: number, height: number, content: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

export async function serveSvg(
  request: Request,
  canonical: URL,
  render: () => string | Promise<string>,
  cache?: ArtworkCache,
  waitUntil?: (task: Promise<unknown>) => void,
): Promise<Response> {
  const versioned = new URL(request.url).searchParams.get("v") === canonical.searchParams.get("v");
  const key = new Request(canonical);
  let response = await cache?.match(key).catch(() => undefined);
  if (!response) {
    response = new Response(await render(), { headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=2592000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
    } });
    if (cache && waitUntil) waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  }
  const headers = new Headers(response.headers);
  // Also cover artwork already in the cache when this header is introduced.
  headers.set("Access-Control-Allow-Origin", "*");
  if (!versioned) headers.set("Cache-Control", "public, max-age=300");
  return new Response(request.method === "HEAD" ? null : response.body, { headers });
}
