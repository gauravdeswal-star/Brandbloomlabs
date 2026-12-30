// GET /api/media?key=path/to/file — serves an object from the FILES R2 bucket.
// Binding required: FILES (R2). Configure with `wrangler pages secret`? No secret needed.

export async function onRequestGet({ request, env }) {
  if (!env.FILES) {
    return new Response('Media storage is not configured.', { status: 501 });
  }
  const url = new URL(request.url);
  const key = url.searchParams.get('key');
  if (!key) return new Response('Missing key.', { status: 400 });

  const object = await env.FILES.get(key);
  if (!object) return new Response('Not found.', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
}

export const onRequest = ({ request }) =>
  request.method === 'GET'
    ? new Response('Method Not Allowed', { status: 405 })
    : new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' }
      });
