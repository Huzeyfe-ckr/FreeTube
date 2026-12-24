'use client';

import type { Chapter } from '@freetube/shared';
import {
  CircleAlert,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RotateCcw,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { formatDuration } from '@/lib/format';
import { SeekBar, type StoryboardSheets } from './seek-bar';
import { RATES, SettingsMenu } from './settings-menu';
import { useHls } from './use-hls';
import { useWatchTracking } from './use-watch-tracking';
import { useWatch } from './watch-context';

type PlayerProps = {
  videoId: string;
  title: string;
  duration: number;
  poster: string | null;
  chapters: Chapter[];
  storyboard: StoryboardSheets | null;
  startAt: number;
  signedIn: boolean;
  next: { href: string; title: string } | null;
};

const PREFS_KEY = 'freetube-player';
type Prefs = { volume: number; muted: boolean; rate: number; autoplay: boolean };
const DEFAULT_PREFS: Prefs = { volume: 1, muted: false, rate: 1, autoplay: true };

function loadPrefs(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return DEFAULT_PREFS;
  }
}
function savePrefs(update: Partial<Prefs>) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...loadPrefs(), ...update }));
  } catch {
    // Navigation privée : les préférences durent le temps de la page.
  }
}

const AUTOPLAY_DELAY = 5;

export function Player(props: PlayerProps) {
  const { videoId, title, duration, poster, chapters, storyboard, startAt, signedIn, next } = props;
  const router = useRouter();
  const { videoRef, theater, setTheater } = useWatch()!;
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const hls = useHls(videoRef, `/api/stream/${videoId}/master.m3u8`, startAt);
  useWatchTracking(videoRef, videoId, duration, signedIn);

  const [paused, setPaused] = useState(true);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [current, setCurrent] = useState(startAt);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState({ level: 1, muted: false });
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [active, setActive] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const controlsVisible = active || paused || settingsOpen;
  const chapter = chapters.findLast((c) => c.start <= current);

  // Préférences, puis lecture automatique. Le navigateur peut la refuser si l'utilisateur
  // n'a pas encore interagi avec le site : le bouton de lecture reste alors affiché.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const prefs = loadPrefs();
    video.volume = prefs.volume;
    video.muted = prefs.muted;
    video.defaultPlaybackRate = prefs.rate;
    video.playbackRate = prefs.rate;
    const play = () => void video.play().catch(() => setWaiting(false));
    video.addEventListener('canplay', play, { once: true });
    return () => video.removeEventListener('canplay', play);
  }, [videoRef]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      clearTimeout(idleTimer.current);
    };
  }, []);

  useEffect(() => {
    if (countdown === null || !next) return;
    const timer = setTimeout(() => {
      if (countdown <= 1) router.push(next.href);
      else setCountdown(countdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, next, router]);

  function wake() {
    setActive(true);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setActive(false), 2500);
  }
  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  }
  function seek(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(seconds, 0), duration);
    setCurrent(video.currentTime);
    setCountdown(null);
    wake();
  }
  function changeVolume(level: number) {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.min(Math.max(level, 0), 1);
    video.muted = video.volume === 0;
    wake();
  }
  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 0.5;
  }
  function changeRate(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = value;
    savePrefs({ rate: value });
  }
  function stepRate(direction: 1 | -1) {
    const value = RATES[RATES.indexOf(rate) + direction];
    if (value) changeRate(value);
  }
  async function toggleFullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (frame?.requestFullscreen) return frame.requestFullscreen();
    // iPhone : seule la balise vidéo peut passer en plein écran.
    (videoRef.current as { webkitEnterFullscreen?: () => void } | null)?.webkitEnterFullscreen?.();
  }
  async function togglePip() {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else await videoRef.current?.requestPictureInPicture?.().catch(() => undefined);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable], [role=dialog], [role=menu]'))
      return;
    // Espace et flèches gardent leur rôle habituel sur un bouton, un lien ou un curseur.
    const onControl = target.closest('button, a, [role=slider]');
    if (onControl && (event.key === ' ' || event.key.startsWith('Arrow'))) return;

    const time = videoRef.current?.currentTime ?? 0;
    const level = videoRef.current?.volume ?? 1;
    const actions: Record<string, () => void> = {
      ' ': togglePlay,
      k: togglePlay,
      j: () => seek(time - 10),
      l: () => seek(time + 10),
      ArrowLeft: () => seek(time - 5),
      ArrowRight: () => seek(time + 5),
      ArrowUp: () => changeVolume(level + 0.1),
      ArrowDown: () => changeVolume(level - 0.1),
      m: toggleMute,
      f: () => void toggleFullscreen(),
      t: () => setTheater((value) => !value),
      i: () => void togglePip(),
      '<': () => stepRate(-1),
      '>': () => stepRate(1),
    };
    const action = /^[0-9]$/.test(event.key)
      ? () => seek((Number(event.key) / 10) * duration)
      : actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!action) return;
    event.preventDefault();
    action();
    wake();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const VolumeIcon = volume.muted ? VolumeX : volume.level < 0.5 ? Volume1 : Volume2;

  return (
    <div
      ref={setFrame}
      onPointerMove={wake}
      onPointerLeave={() => setActive(false)}
      className={cx(
        'group relative w-full overflow-hidden bg-black text-white',
        fullscreen ? 'h-dvh' : 'aspect-video max-h-[calc(100dvh-9rem)] sm:rounded-xl',
        theater && !fullscreen && 'sm:rounded-none',
        !controlsVisible && 'cursor-none',
      )}
    >
      <video
        ref={videoRef}
        poster={poster ?? undefined}
        playsInline
        aria-label={title}
        className="size-full"
        onPointerUp={(event) => {
          // Au doigt, un appui affiche d'abord les commandes.
          if (event.pointerType === 'mouse') togglePlay();
          else if (controlsVisible) togglePlay();
          else wake();
        }}
        onDoubleClick={() => void toggleFullscreen()}
        onPlay={() => {
          setPaused(false);
          setEnded(false);
          setCountdown(null);
          wake();
        }}
        onPause={() => setPaused(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onWaiting={() => setWaiting(true)}
        onSeeking={() => setEnded(false)}
        onEnded={() => {
          setEnded(true);
          if (next && loadPrefs().autoplay) setCountdown(AUTOPLAY_DELAY);
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onProgress={(event) => {
          const { buffered: ranges, currentTime } = event.currentTarget;
          for (let i = 0; i < ranges.length; i++) {
            if (ranges.start(i) <= currentTime + 0.5 && ranges.end(i) >= currentTime) {
              setBuffered(ranges.end(i));
            }
          }
        }}
        onVolumeChange={(event) => {
          const { volume: level, muted } = event.currentTarget;
          setVolume({ level, muted });
          savePrefs({ volume: level, muted });
        }}
        onRateChange={(event) => setRate(event.currentTarget.playbackRate)}
      />

      {hls.failed ? (
        <Overlay>
          <CircleAlert className="size-8" aria-hidden="true" />
          <p className="font-semibold">La vidéo ne répond pas.</p>
          <Button variant="primary" onClick={hls.retry}>
            Réessayer
          </Button>
        </Overlay>
      ) : countdown !== null && next ? (
        <Overlay>
          <p className="text-white/70">À suivre dans {countdown} s</p>
          <p className="line-clamp-2 max-w-md px-6 font-display text-xl font-bold">{next.title}</p>
          <div className="flex gap-2">
            <Button
              className="!bg-white/15 !text-white hover:!bg-white/25"
              onClick={() => setCountdown(null)}
            >
              Annuler
            </Button>
            <Button variant="primary" onClick={() => router.push(next.href)}>
              Lire maintenant
            </Button>
          </div>
        </Overlay>
      ) : waiting && !ended ? (
        <LoaderCircle
          className="pointer-events-none absolute top-1/2 left-1/2 size-12 -translate-1/2 animate-spin text-white/80"
          aria-label="Chargement"
        />
      ) : (
        paused && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={ended ? 'Revoir' : 'Lire'}
            className="absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full bg-accent text-accent-ink transition-transform hover:scale-105"
          >
            {ended ? (
              <RotateCcw className="size-7" />
            ) : (
              <Play className="size-7 translate-x-0.5 fill-current" />
            )}
          </button>
        )
      )}

      <div
        className={cx(
          'absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/50 to-transparent px-3 pt-16 pb-2 transition-opacity duration-200 sm:px-4',
          controlsVisible
            ? 'opacity-100'
            : 'pointer-events-none opacity-0 focus-within:opacity-100',
        )}
      >
        <SeekBar
          duration={duration}
          current={current}
          buffered={buffered}
          chapters={chapters}
          storyboard={storyboard}
          onSeek={seek}
        />
        <div className="mt-1 flex items-center">
          <Control
            icon={ended ? RotateCcw : paused ? Play : Pause}
            label={ended ? 'Revoir' : paused ? 'Lire (k)' : 'Pause (k)'}
            onClick={togglePlay}
            fill
          />
          {next && (
            <Control
              icon={SkipForward}
              label="Vidéo suivante"
              onClick={() => router.push(next.href)}
              fill
            />
          )}
          <div className="group/volume flex items-center max-sm:hidden">
            <Control
              icon={VolumeIcon}
              label={volume.muted ? 'Activer le son (m)' : 'Couper le son (m)'}
              onClick={toggleMute}
            />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume.muted ? 0 : volume.level}
              onChange={(event) => changeVolume(Number(event.target.value))}
              aria-label="Volume"
              className="h-1 w-0 cursor-pointer accent-accent opacity-0 transition-all group-focus-within/volume:mx-2 group-focus-within/volume:w-20 group-focus-within/volume:opacity-100 group-hover/volume:mx-2 group-hover/volume:w-20 group-hover/volume:opacity-100"
            />
          </div>
          <span className="ml-2 text-sm whitespace-nowrap tabular-nums">
            {formatDuration(current)}{' '}
            <span className="text-white/60">/ {formatDuration(duration)}</span>
          </span>
          {chapter && (
            <span className="ml-3 hidden min-w-0 truncate text-sm text-white/80 md:block">
              {chapter.title}
            </span>
          )}
          <div className="ml-auto flex items-center">
            <SettingsMenu
              container={frame}
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
              qualities={hls.qualities}
              selected={hls.selected}
              playing={hls.playing}
              onQuality={hls.select}
              rate={rate}
              onRate={changeRate}
            />
            <Control
              icon={PictureInPicture2}
              label="Image dans l'image (i)"
              onClick={() => void togglePip()}
              className="max-sm:hidden"
            />
            {!fullscreen && (
              <Control
                icon={RectangleHorizontal}
                label={theater ? 'Vue normale (t)' : 'Mode cinéma (t)'}
                onClick={() => setTheater((value) => !value)}
                className="max-lg:hidden"
              />
            )}
            <Control
              icon={fullscreen ? Minimize : Maximize}
              label={fullscreen ? 'Quitter le plein écran (f)' : 'Plein écran (f)'}
              onClick={() => void toggleFullscreen()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const Overlay = ({ children }: { children: React.ReactNode }) => (
  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/75 text-center">
    {children}
  </div>
);

type ControlProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  fill?: boolean;
  className?: string;
};

const Control = ({ icon: Icon, label, onClick, fill, className }: ControlProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={cx(
      'grid size-10 place-items-center rounded-lg hover:bg-white/15 focus-visible:outline-accent',
      className,
    )}
  >
    <Icon className={cx('size-5', fill && 'fill-current')} aria-hidden="true" />
  </button>
);
