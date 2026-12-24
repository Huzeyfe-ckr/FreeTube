import { useEffect, type RefObject } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

const SAVE_EVERY_MS = 10_000;

/** Compte la vue après un vrai visionnage, et mémorise la position pour reprendre plus tard. */
export function useWatchTracking(
  videoRef: RefObject<HTMLVideoElement | null>,
  videoId: string,
  duration: number,
  signedIn: boolean,
) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const threshold = Math.min(10, duration * 0.3);
    let watched = 0;
    let previous = video.currentTime;
    let counted = false;
    let lastSave = 0;

    function save() {
      if (!signedIn || !video || watched < 2) return;
      lastSave = Date.now();
      // Une vidéo finie repart du début la prochaine fois.
      const done = video.ended || video.currentTime > duration * 0.97;
      void supabaseBrowser()
        .rpc('save_progress', { p_video_id: videoId, p_seconds: done ? 0 : video.currentTime })
        .then();
    }

    function onTimeUpdate() {
      if (!video) return;
      const delta = video.currentTime - previous;
      previous = video.currentTime;
      // Un saut dans la barre de lecture n'est pas du temps regardé.
      if (delta > 0 && delta < 2) watched += delta;
      if (!counted && watched >= threshold) {
        counted = true;
        void fetch('/api/views', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId }),
          keepalive: true,
        }).catch(() => undefined);
      }
      if (Date.now() - lastSave > SAVE_EVERY_MS) save();
    }

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('pause', save);
    window.addEventListener('pagehide', save);
    return () => {
      save();
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('pause', save);
      window.removeEventListener('pagehide', save);
    };
  }, [videoRef, videoId, duration, signedIn]);
}
