import { ADSENSE_CLIENT_ID } from '@/lib/adsense';

/** Renders the Google AdSense loader only on content-rich public pages (never login/admin/404). */
export default function AdSenseScript() {
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
      crossOrigin="anonymous"
    />
  );
}
