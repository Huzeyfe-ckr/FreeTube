'use client';

import type { Chapter } from '@freetube/shared';
import Link from 'next/link';
import { useState } from 'react';
import { useWatch } from '@/components/player/watch-context';
import { cx } from '@/lib/cx';
import { formatDate, formatDuration, formatNumber } from '@/lib/format';
import type { VideoDetail } from '@/lib/types';
import { RichText } from './rich-text';

export function Description({ video, chapters }: { video: VideoDetail; chapters: Chapter[] }) {
  const watch = useWatch();
  const long = video.description.length > 220 || video.description.split('\n').length > 4;
  const [expanded, setExpanded] = useState(!long);

  return (
    <section aria-label="Description" className="rounded-xl bg-raised p-4 text-[0.95rem]">
      <p className="font-semibold">
        {formatNumber(video.view_count)} {video.view_count < 2 ? 'vue' : 'vues'} ·{' '}
        {formatDate(video.published_at ?? video.created_at)} ·{' '}
        <Link
          href={`/?c=${video.category_slug}`}
          className="text-link underline underline-offset-3"
        >
          {video.category_label}
        </Link>
      </p>
      {video.description && (
        <p
          className={cx(
            'mt-2 max-w-prose break-words whitespace-pre-line',
            !expanded && 'line-clamp-2',
          )}
        >
          <RichText text={video.description} />
        </p>
      )}
      {expanded && chapters.length > 0 && (
        <div className="mt-5">
          <h2 className="font-bold">Chapitres</h2>
          <ol className="mt-2">
            {chapters.map((chapter) => (
              <li key={chapter.start}>
                <button
                  type="button"
                  onClick={() => watch?.seek(chapter.start)}
                  className="-mx-2 flex w-full max-w-prose gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-line"
                >
                  <span className="w-12 shrink-0 text-link tabular-nums">
                    {formatDuration(chapter.start)}
                  </span>
                  {chapter.title}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {expanded && video.tags.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1">
          {video.tags.map((tag) => (
            <Link
              key={tag}
              href={`/search?q=${encodeURIComponent(tag)}`}
              className="text-link underline underline-offset-3"
            >
              #{tag}
            </Link>
          ))}
        </p>
      )}
      {long && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-2 font-semibold hover:underline"
        >
          {expanded ? 'Réduire' : 'Afficher la suite'}
        </button>
      )}
    </section>
  );
}
