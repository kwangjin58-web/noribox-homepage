import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { readFileSync } from 'node:fs';

const posts = JSON.parse(readFileSync(new URL('../story/posts.json', import.meta.url), 'utf8'));
const slugs = new Set(posts.map(post => (post.url || post.id).replace(/\.html$/, '')));
const pathname = process.env.VERCEL_ENV === 'production'
  ? 'story-views/production.json'
  : 'story-views/test.json';

async function readCounts() {
  const result = await get(pathname, { access: 'private', useCache: false });
  if (!result) return { counts: {}, etag: undefined };
  return {
    counts: await new Response(result.stream).json(),
    etag: result.blob.etag,
  };
}

async function increment(slug) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { counts, etag } = await readCounts();
    counts[slug] = (Object.hasOwn(counts, slug) ? counts[slug] : 0) + 1;
    try {
      await put(pathname, JSON.stringify(counts), {
        access: 'private',
        addRandomSuffix: false,
        contentType: 'application/json',
        allowOverwrite: Boolean(etag),
        ifMatch: etag,
      });
      return counts[slug];
    } catch (error) {
      // The first two writers can both see a missing file. Retry if one created it.
      const createdMeanwhile = !etag && (await readCounts()).etag;
      if (!(error instanceof BlobPreconditionFailedError) && !createdMeanwhile) throw error;
      await new Promise(resolve => setTimeout(resolve, 20 * (attempt + 1)));
    }
  }
  throw new Error('Concurrent updates prevented recording the view');
}

export default async function handler(request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get('slug');
  try {
    if (request.method === 'GET') {
      const { counts } = await readCounts();
      return Response.json(counts, {
        headers: { 'Cache-Control': 'public, max-age=15, s-maxage=30, stale-while-revalidate=30' },
      });
    }
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
    }
    if (request.headers.get('origin') !== url.origin ||
        request.headers.get('sec-fetch-site') !== 'same-origin') {
      return new Response(null, { status: 403 });
    }
    if (!slugs.has(slug)) return new Response(null, { status: 404 });
    const count = await increment(slug);
    return Response.json({ count }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Story view storage failed:', error.name);
    return Response.json({ error: 'View counts unavailable' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
