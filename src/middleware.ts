import { defineMiddleware } from 'astro:middleware';
import { needsCountryPriceHeaders } from './lib/page-data';
import { applyCountryPriceHeaders, showGbpFromRequest, showRubFromRequest } from './lib/pricing';
import { contactCards, langFromPath, messengerLinks } from './lib/contacts';
import en from './i18n/en';
import ru from './i18n/ru';
import by from './i18n/by';

const dictionaries = { en, ru, by };

export const onRequest = defineMiddleware(async (context, next) => {
  const lang = langFromPath(context.url.pathname);
  const social = dictionaries[lang].social;
  context.locals.showGbp = lang !== 'by' && showGbpFromRequest(context.request);
  context.locals.showRub = lang !== 'by' && showRubFromRequest(context.request);
  context.locals.footerContacts = messengerLinks(lang, social.message);
  context.locals.socialContacts = contactCards(lang, social);
  const response = await next();
  if (needsCountryPriceHeaders(context.url.pathname)) applyCountryPriceHeaders(response.headers);
  return response;
});
