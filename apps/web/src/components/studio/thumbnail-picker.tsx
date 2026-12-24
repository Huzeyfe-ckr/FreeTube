'use client';

import { BUCKETS } from '@freetube/shared';
import { ImageUp, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { setThumbnail } from '@/lib/actions/videos';
import { cx } from '@/lib/cx';
import { resizeImage } from '@/lib/resize-image';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { VideoRow } from '@/lib/types';
import { thumbnailUrl } from '@/lib/urls';

export function ThumbnailPicker({ video }: { video: VideoRow }) {
  const input = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(video.thumbnail_path ?? video.thumbnail_candidates[0]);
  const [uploading, setUploading] = useState(false);
  const isCustom = selected && !video.thumbnail_candidates.includes(selected);
  const options = isCustom ? [selected, ...video.thumbnail_candidates] : video.thumbnail_candidates;

  async function choose(path: string) {
    const previous = selected;
    setSelected(path);
    const result = await setThumbnail(video.id, path);
    if (result.message) {
      setSelected(previous);
      toast.error(result.message);
    }
  }

  async function upload(file: File) {
    setUploading(true);
    try {
      const path = `${video.id}/custom-${Date.now()}`;
      const storage = supabaseBrowser().storage.from(BUCKETS.thumbnails);
      for (const [size, width, height] of [
        ['lg', 1280, 720],
        ['sm', 480, 270],
      ] as const) {
        const image = await resizeImage(file, width, height);
        const { error } = await storage.upload(`${path}-${size}.webp`, image, {
          contentType: image.type,
          cacheControl: '31536000',
        });
        if (error) throw new Error("La miniature n'a pas pu être envoyée. Réessaie.");
      }
      await choose(path);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Miniature</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((path, index) => (
          <button
            key={path}
            type="button"
            onClick={() => void choose(path)}
            aria-pressed={selected === path}
            aria-label={`Miniature ${index + 1}`}
            className={cx(
              'aspect-video overflow-hidden rounded-lg outline-offset-2',
              selected === path ? 'outline-3 outline-accent' : 'opacity-75 hover:opacity-100',
            )}
          >
            <img src={thumbnailUrl(path)} alt="" className="size-full object-cover" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="flex aspect-video flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-sm text-muted hover:bg-raised"
        >
          {uploading ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (
            <ImageUp className="size-5" />
          )}
          {uploading ? 'Envoi…' : 'Importer'}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
    </fieldset>
  );
}
