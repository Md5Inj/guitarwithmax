import { notifyReview } from '../../server/reviewMail';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { localTest, maxParts, partSize } from '../../lib/review';

const fail = (status = 400) => new Response(null, { status });
const validKey = /^reviews\/[0-9a-f-]{36}\.(mp4|mov|webm|link)$/;

export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get('origin') !== url.origin) return fail(403);
  const bucket = env.FEEDBACK;
  if (!bucket) return fail(503);
  const length = Number(request.headers.get('content-length'));
  if (!length || length > partSize) return fail(413);
  const key = request.headers.get('x-review-key');
  const id = request.headers.get('x-upload-id');
  if (key && id) {
    if (!validKey.test(key)) return fail();
    const upload = bucket.resumeMultipartUpload(key, id);
    const index = Number(request.headers.get('x-part'));
    if (index > maxParts) return fail(413);
    if (
      Number.isInteger(index) &&
      index >= 1 &&
      request.body
    ) {
      return Response.json(
        await upload.uploadPart(index, await request.arrayBuffer()),
      );
    }
    if (length > 50000) return fail();
    const parts = await request.json().catch(() => null);
    if (
      !Array.isArray(parts) ||
      !parts.length ||
      parts.length > maxParts ||
      parts.some(
        (p, i) => p?.partNumber !== i + 1 || typeof p.etag !== 'string',
      )
    )
      return fail();
    const saved = await upload.complete(parts);
    await notifyReview(env, key, saved.customMetadata?.details ?? "");
    return Response.json({ done: true });
  }
  if (length > 8192) return fail();
  const data = await request.json().catch(() => null);
  if (
    !data ||
    typeof data.token !== 'string' ||
    !data.token ||
    data.token.length > 2048
  )
    return fail(403);
  const { channel, question, link, ext } = data;
  const email = channel === 'Email' ? data.email : '';
  const contact = channel === 'Email' ? '' : data.contact;
  if (
    ![channel, email, contact, question, link, ext].every(
      (v) => typeof v === 'string',
    ) ||
    !['Instagram', 'WhatsApp', 'Email'].includes(channel) ||
    (channel === 'Email' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    (channel !== 'Email' && !contact.trim()) ||
    (link
      ? !/^https:\/\/[^\s]+$/.test(link)
      : !['mp4', 'mov', 'webm'].includes(ext))
  )
    return fail();
  const details = btoa(
    Array.from(
      new TextEncoder().encode(
        JSON.stringify({ channel, email, contact, question, link }),
      ),
      (n) => String.fromCharCode(n),
    ).join(''),
  );
  if (details.length > 1800) return fail(413);
  const test = localTest(url.hostname);
  const secret = test
    ? '1x0000000000000000000000000000000AA'
    : env.TURNSTILE_SECRET_KEY;
  if (!secret || (!test && !env.TURNSTILE_SITE_KEY)) return fail(503);
  const result = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      body: new URLSearchParams({ secret, response: data.token }),
      signal: AbortSignal.timeout(10000),
    },
  )
    .then((r) =>
      r.ok
        ? (r.json() as Promise<{
            success: boolean;
            hostname: string;
            action: string;
            metadata?: { result_with_testing_key?: boolean };
          }>)
        : null,
    )
    .catch(() => null);
  if (
    !result?.success ||
    (!test &&
      (result.hostname !== url.hostname ||
        result.action !== 'video_review' ||
        result.metadata?.result_with_testing_key))
  )
    return fail(403);
  const name = 'reviews/' + crypto.randomUUID() + '.' + (link ? 'link' : ext);
  const options = { customMetadata: { details } };
  if (link) {
    await bucket.put(name, '', options);
    await notifyReview(env, name, details);
    return Response.json({ done: true });
  }
  const upload = await bucket.createMultipartUpload(name, options);
  return Response.json({ key: name, id: upload.uploadId });
};
