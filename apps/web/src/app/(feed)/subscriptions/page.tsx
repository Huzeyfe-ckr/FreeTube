import { Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { InfiniteGrid } from '@/components/video/infinite-grid';
import { getSubscriptionFeed } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Abonnements' };

export default async function SubscriptionsPage() {
  await requireViewer('/subscriptions');
  const videos = await getSubscriptionFeed();
  return (
    <Page>
      <PageTitle>Abonnements</PageTitle>
      {videos.length > 0 ? (
        <InfiniteGrid source={{ kind: 'subscriptions' }} initial={videos} />
      ) : (
        <EmptyState
          icon={Users}
          title="Aucune vidéo à afficher"
          action={
            <Link href="/trending" className={buttonClass({ variant: 'primary' })}>
              Voir les tendances
            </Link>
          }
        >
          Abonne-toi à des chaînes : leurs nouvelles vidéos arriveront ici, de la plus récente à la
          plus ancienne.
        </EmptyState>
      )}
    </Page>
  );
}
