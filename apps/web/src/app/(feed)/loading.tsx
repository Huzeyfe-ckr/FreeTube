import { Page } from '@/components/page';
import { gridClass } from '@/components/video/grid';

export default function Loading() {
  return (
    <Page>
      <div className={gridClass} role="status" aria-label="Chargement">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-video rounded-xl bg-raised" />
            <div className="mt-3 h-4 w-4/5 rounded bg-raised" />
            <div className="mt-2 h-3 w-1/2 rounded bg-raised" />
          </div>
        ))}
      </div>
    </Page>
  );
}
