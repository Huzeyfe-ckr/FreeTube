'use client';

import {
  createContext,
  use,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

type WatchContextValue = {
  videoRef: RefObject<HTMLVideoElement | null>;
  theater: boolean;
  setTheater: (update: (value: boolean) => boolean) => void;
  /** Va à un instant et lance la lecture. Utilisé par les horodatages du texte. */
  seek: (seconds: number) => void;
};

const WatchContext = createContext<WatchContextValue | null>(null);
export const useWatch = () => use(WatchContext);

/** Relie le lecteur au reste de la page : mode cinéma et horodatages cliquables. */
export function WatchProvider({ children }: { children: ReactNode }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [theater, setTheater] = useState(false);
  const value = useMemo(
    () => ({
      videoRef,
      theater,
      setTheater,
      seek(seconds: number) {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = seconds;
        void video.play().catch(() => undefined);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    }),
    [theater],
  );
  return <WatchContext value={value}>{children}</WatchContext>;
}
