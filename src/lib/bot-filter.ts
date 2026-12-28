const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|mediapartners-google|adsbot-google|google-adstxt|lighthouse|headlesschrome|playwright|puppeteer|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|python-requests|python-httpx|curl|wget|axios|go-http-client|node-fetch|apache-httpclient|zgrab|bingpreview|bytespider|ahrefs|semrush|mj12bot|yandex/i;

/** Identify known search crawlers, preview scrapers, and automated clients. */
export function isBotUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return BOT_UA_PATTERN.test(userAgent);
}
