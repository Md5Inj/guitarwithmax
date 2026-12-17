import type { APIRoute } from 'astro';

const returnToCheckout: APIRoute = ({ url }) => {
  const path = url.searchParams.get('lang') === 'ru' ? '/ru/buy/' : '/buy/';
  return new Response(null, {
    status: 303,
    headers: {
      Location: path,
      'Cache-Control': 'no-store',
    },
  });
};

export const GET = returnToCheckout;
export const POST = returnToCheckout;
