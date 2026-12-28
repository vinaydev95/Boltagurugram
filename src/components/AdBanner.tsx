import { getActiveAdsDB } from '@/lib/db-queries';
import AdCarousel from './AdCarousel';

export default async function AdBanner({
  position,
  articleDate,
}: {
  position?: string;
  articleDate?: Date | string | null;
}) {
  try {
    const rows = await getActiveAdsDB(position, articleDate);
    return <AdCarousel ads={rows} />;
  } catch (error) {
    console.error('Failed to load ad banner:', error);
    // Silent fail so we don't break the page
    return null;
  }
}
