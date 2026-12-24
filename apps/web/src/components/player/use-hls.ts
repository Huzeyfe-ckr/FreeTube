import type Hls from 'hls.js/light';
import { useEffect, useRef, useState, type RefObject } from 'react';

export type Quality = { index: number; label: string };

/**
 * Branche un flux HLS sur une balise <video>, via hls.js ou nativement (Safari sur iPhone).
 * hls.js n'est chargé que sur la page de lecture.
 */
export function useHls(videoRef: RefObject<HTMLVideoElement | null>, src: string, startAt: number) {
  const hlsRef = useRef<Hls | null>(null);
  const [qualities, setQualities] = useState<Quality[]>([]);
  /** Qualité choisie par l'utilisateur ; -1 pour automatique. */
  const [selected, setSelected] = useState(-1);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;

    async function start(element: HTMLVideoElement) {
      const { default: HlsLight } = await import('hls.js/light');
      if (cancelled) return;

      if (!HlsLight.isSupported()) {
        element.src = src;
        element.addEventListener('loadedmetadata', () => (element.currentTime = startAt), {
          once: true,
        });
        return;
      }

      const hls = new HlsLight({
        startPosition: startAt,
        // En automatique, inutile de charger du 1080p pour un lecteur de 400 px de large.
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
      });
      hlsRef.current = hls;
      let mediaRecoveries = 0;

      hls.on(HlsLight.Events.MANIFEST_PARSED, (_, { levels }) => {
        const list = levels.map((level, index) => ({
          index,
          label: `${Math.min(level.width, level.height)}p`,
        }));
        setQualities(list.reverse());
      });
      hls.on(HlsLight.Events.LEVEL_SWITCHED, (_, { level }) => {
        const current = hls.levels[level];
        if (current) setPlaying(`${Math.min(current.width, current.height)}p`);
      });
      hls.on(HlsLight.Events.ERROR, (_, { fatal, type }) => {
        if (!fatal) return;
        if (type === HlsLight.ErrorTypes.MEDIA_ERROR && mediaRecoveries++ < 2)
          hls.recoverMediaError();
        else setFailed(true);
      });
      hls.loadSource(src);
      hls.attachMedia(element);
    }
    void start(video);

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // startAt ne sert qu'au premier chargement : le changer ne doit pas relancer la vidéo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, attempt, videoRef]);

  return {
    qualities,
    selected,
    playing,
    failed,
    select(index: number) {
      // nextLevel change au prochain segment, sans interrompre l'image.
      if (hlsRef.current) hlsRef.current.nextLevel = index;
      setSelected(index);
    },
    retry() {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}
