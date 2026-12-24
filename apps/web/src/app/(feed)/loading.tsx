import { Page } from '@/components/page';
import { gridClass } from '@/components/video/grid';

export default function Loading() {
  return (
    <Page>
      <div className={gridClass} role="status" aria-label="Chargement">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-video rounded-xl bg-raised" />
            <div className="mt-3 flex gap-3">
              <div className="size-9 shrink-0 rounded-full bg-raised" />
              <div className="flex-1 space-y-2">
                <div className="h-4 rounded bg-raised" />
                <div className="h-4 w-3/5 rounded bg-raised" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}
