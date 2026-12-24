'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { VideoCard as Video } from '@/lib/types';
import { gridClass } from './grid';
import { VideoCard } from './video-card';

const PAGE = 24;

export type FeedSource =
  { kind: 'latest'; category?: string; channelId?: string } | { kind: 'subscriptions' };

async function fetchPage(source: FeedSource, after: Video): Promise<Video[]> {
  const cursor = { p_before: after.published_at, p_before_id: after.id, p_limit: PAGE };
  const supabase = supabaseBrowser();
  const { data, error } =
    source.kind === 'latest'
      ? await supabase.rpc('feed_latest', {
          ...cursor,
          p_category: source.category,
          p_channel_id: source.channelId,
        })
      : await supabase.rpc('feed_subscriptions', cursor);
  if (error) throw error;
  return data as Video[];
}

type InfiniteGridProps = {
  source: FeedSource;
  initial: Video[];
  hideChannel?: boolean;
  /** Vidéo déjà montrée ailleurs sur la page. */
  excludeId?: string;
};

/** La première page vient du serveur ; les suivantes sont chargées au défilement. */
export function InfiniteGrid({ source, initial, hideChannel, excludeId }: InfiniteGridProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  const query = useInfiniteQuery({
    queryKey: ['feed', source, initial[0]?.id],
    queryFn: ({ pageParam }) => (pageParam ? fetchPage(source, pageParam) : initial),
    initialPageParam: null as Video | null,
    initialData: { pages: [initial], pageParams: [null] },
    getNextPageParam: (last) => (last.length < PAGE ? undefined : last.at(-1)),
    staleTime: Infinity,
  });
  const videos = query.data.pages.flat().filter((video) => video.id !== excludeId);
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = query;

  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: '600px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError]);

  return (
    <>
      <div className={gridClass}>
        {videos.map((video, index) => (
          <VideoCard key={video.id} video={video} priority={index < 4} hideChannel={hideChannel} />
        ))}
      </div>
      <div ref={sentinel} className="flex justify-center py-8">
        {isFetchingNextPage && (
          <LoaderCircle className="size-6 animate-spin text-muted" aria-label="Chargement" />
        )}
        {isFetchNextPageError && (
          <Button onClick={() => void fetchNextPage()}>Charger la suite</Button>
        )}
      </div>
    </>
  );
}
