import type { ReactNode } from 'react';
import { thumbnailUrl } from '@/lib/urls';

type PlaylistLayoutProps = {
  title: string;
  cover?: string | null;
  meta: ReactNode;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

/** Fiche de la playlist à gauche, qui reste en place ; vidéos à droite. */
export const PlaylistLayout = ({
  title,
  cover,
  meta,
  description,
  actions,
  children,
}: PlaylistLayoutProps) => (
  <div className="mx-auto max-w-[110rem] gap-6 sm:p-6 lg:flex">
    <header className="flex shrink-0 flex-col gap-5 bg-linear-to-b from-pastel-pink to-pastel-lilac p-6 max-lg:mb-4 sm:rounded-2xl sm:max-lg:flex-row lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)] lg:w-90 lg:overflow-y-auto">
      {cover && (
        <img
          src={thumbnailUrl(cover, 'lg')}
          alt=""
          className="aspect-video w-full shrink-0 rounded-xl object-cover sm:max-lg:w-72 sm:max-lg:self-start"
        />
      )}
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-bold break-words">{title}</h1>
        <div className="mt-3 text-sm">{meta}</div>
        {actions && <div className="mt-5 flex flex-wrap gap-2 empty:hidden">{actions}</div>}
        {description && <p className="mt-5 text-sm whitespace-pre-line">{description}</p>}
      </div>
    </header>
    <div className="min-w-0 flex-1 max-sm:px-4">{children}</div>
  </div>
);
