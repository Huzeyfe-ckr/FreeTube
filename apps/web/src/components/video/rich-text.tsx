'use client';

import { timestampToSeconds } from '@freetube/shared';
import { Fragment } from 'react';
import { useWatch } from '@/components/player/watch-context';

const TOKEN = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]|\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b)/g;

/** Texte saisi par un utilisateur : seuls les liens http(s) et les horodatages deviennent actifs. */
export function RichText({ text }: { text: string }) {
  const watch = useWatch();
  return text.split(TOKEN).map((part, index) => {
    // split() avec un groupe capturant place les éléments reconnus aux indices impairs.
    if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
    if (part.startsWith('http')) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          className="break-all text-link underline underline-offset-3"
        >
          {part}
        </a>
      );
    }
    const seconds = timestampToSeconds(part);
    if (seconds === null || !watch) return <Fragment key={index}>{part}</Fragment>;
    return (
      <button
        key={index}
        type="button"
        onClick={() => watch.seek(seconds)}
        className="text-link underline underline-offset-3"
      >
        {part}
      </button>
    );
  });
}
