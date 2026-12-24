import { notFound, redirect } from 'next/navigation';
import { getWatchLaterId } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

/** Adresse stable pour le menu : chacun a sa propre playlist « À regarder plus tard ». */
export default async function WatchLaterPage() {
  const viewer = await requireViewer('/watch-later');
  const id = await getWatchLaterId(viewer.id);
  if (!id) notFound();
  redirect(`/playlist/${id}`);
}
