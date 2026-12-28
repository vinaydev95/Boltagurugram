export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || 'ca-pub-3454649560719666';

/** Metadata tag required for AdSense site verification on public content routes only. */
export const ADSENSE_META_OTHER = {
  'google-adsense-account': ADSENSE_CLIENT_ID,
};
