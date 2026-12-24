'use client';

import { storyboardTile, type Chapter, type Storyboard } from '@freetube/shared';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatDuration } from '@/lib/format';

export type StoryboardSheets = { board: Storyboard; urls: string[] };

type SeekBarProps = {
  duration: number;
  current: number;
  buffered: number;
  chapters: Chapter[];
  storyboard: StoryboardSheets | null;
  onSeek: (seconds: number) => void;
};

export function SeekBar({
  duration,
  current,
  buffered,
  chapters,
  storyboard,
  onSeek,
}: SeekBarProps) {
  const track = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ seconds: number; x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const total = Math.max(duration, 0.001);
  const percent = (seconds: number) => `${Math.min(Math.max(seconds / total, 0), 1) * 100}%`;
  const segments = (chapters.length ? chapters : [{ start: 0, title: '' }]).map(
    (chapter, i, list) => ({
      ...chapter,
      end: list[i + 1]?.start ?? total,
    }),
  );

  function locate(event: PointerEvent) {
    const rect = track.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    return { seconds: (x / rect.width) * total, x, width: rect.width };
  }

  function onKeyDown(event: KeyboardEvent) {
    const moves: Record<string, number> = {
      ArrowLeft: current - 5,
      ArrowRight: current + 5,
      PageDown: current - 30,
      PageUp: current + 30,
      Home: 0,
      End: total,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    onSeek(Math.min(Math.max(target, 0), total));
  }

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="Position dans la vidéo"
      aria-valuemin={0}
      aria-valuemax={Math.round(total)}
      aria-valuenow={Math.round(current)}
      aria-valuetext={`${formatDuration(current)} sur ${formatDuration(total)}`}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        const point = locate(event);
        if (point) onSeek(point.seconds);
      }}
      onPointerMove={(event) => {
        const point = locate(event);
        setHover(point);
        if (dragging && point) onSeek(point.seconds);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onPointerLeave={() => setHover(null)}
      className="group/seek relative flex h-5 cursor-pointer touch-none items-center rounded outline-offset-0 focus-visible:outline-accent"
    >
      <div className="flex w-full gap-0.5">
        {segments.map((segment) => {
          const length = segment.end - segment.start;
          const fill = (seconds: number) =>
            `${Math.min(Math.max((seconds - segment.start) / length, 0), 1) * 100}%`;
          return (
            <div
              key={segment.start}
              style={{ width: percent(length) }}
              className="relative h-1 overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/seek:h-1.5"
            >
              <div
                className="absolute inset-y-0 left-0 bg-white/35"
                style={{ width: fill(buffered) }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-accent"
                style={{ width: fill(current) }}
              />
            </div>
          );
        })}
      </div>
      <div
        className="pointer-events-none absolute size-3.5 -translate-x-1/2 rounded-full bg-accent opacity-0 transition-opacity group-hover/seek:opacity-100 group-focus-visible/seek:opacity-100"
        style={{ left: percent(current) }}
      />
      {hover && (
        <SeekPreview
          {...hover}
          storyboard={storyboard}
          title={segments.findLast((s) => s.start <= hover.seconds)?.title ?? ''}
        />
      )}
    </div>
  );
}

type SeekPreviewProps = {
  seconds: number;
  x: number;
  width: number;
  title: string;
  storyboard: StoryboardSheets | null;
};

function SeekPreview({ seconds, x, width, title, storyboard }: SeekPreviewProps) {
  const tile = storyboard && storyboardTile(storyboard.board, seconds);
  const half = (storyboard?.board.tile_width ?? 60) / 2 + 4;
  const left = Math.min(Math.max(x, half), Math.max(width - half, half));
  return (
    <div
      className="pointer-events-none absolute bottom-6 flex -translate-x-1/2 flex-col items-center gap-1 text-center text-xs font-semibold text-white"
      style={{ left }}
    >
      {tile && storyboard && (
        <div
          className="rounded-md border-2 border-white bg-black"
          style={{
            width: storyboard.board.tile_width + 4,
            height: storyboard.board.tile_height + 4,
            backgroundImage: `url("${storyboard.urls[tile.sheet]}")`,
            backgroundPosition: `-${tile.x}px -${tile.y}px`,
          }}
        />
      )}
      {title && (
        <span className="max-w-48 truncate rounded bg-black/80 px-1.5 py-0.5">{title}</span>
      )}
      <span className="rounded bg-black/80 px-1.5 py-0.5 tabular-nums">
        {formatDuration(seconds)}
      </span>
    </div>
  );
}
