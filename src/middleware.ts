import { defineMiddleware } from 'astro:middleware';
import { needsCountryPriceHeaders } from './lib/page-data';
import { applyCountryPriceHeaders, showGbpFromRequest } from './lib/pricing';

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.showGbp = showGbpFromRequest(context.request);
  const response = await next();
  if (needsCountryPriceHeaders(context.url.pathname)) applyCountryPriceHeaders(response.headers);
  return response;
});
