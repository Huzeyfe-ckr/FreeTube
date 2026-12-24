import type { Metadata } from 'next';
import { Page, PageTitle } from '@/components/page';
import { UploadFlow } from '@/components/studio/upload-flow';
import { getCategories } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Publier une vidéo' };

export default async function UploadPage() {
  await requireViewer('/studio/upload');
  return (
    <Page className="max-w-3xl">
      <PageTitle>Publier une vidéo</PageTitle>
      <UploadFlow categories={await getCategories()} />
    </Page>
  );
}
