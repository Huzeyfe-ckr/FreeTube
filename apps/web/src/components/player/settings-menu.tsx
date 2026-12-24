'use client';

import { Check, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { Quality } from './use-hls';

export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const rateLabel = (rate: number) => (rate === 1 ? 'Normale' : `${rate.toLocaleString('fr-FR')}×`);

type SettingsMenuProps = {
  container: HTMLElement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qualities: Quality[];
  selected: number;
  playing: string | null;
  onQuality: (index: number) => void;
  rate: number;
  onRate: (rate: number) => void;
};

export function SettingsMenu(props: SettingsMenuProps) {
  const { container, open, onOpenChange, qualities, selected, playing, onQuality, rate, onRate } =
    props;
  const [panel, setPanel] = useState<'main' | 'quality' | 'rate'>('main');
  const auto = `Auto${playing ? ` (${playing})` : ''}`;
  const chosen = qualities.find((quality) => quality.index === selected)?.label ?? auto;

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) setPanel('main');
      }}
    >
      <Popover.Trigger
        className="grid size-10 place-items-center rounded-full hover:bg-white/15"
        aria-label="Réglages de lecture"
      >
        <Settings
          className={cx('size-5 transition-transform', open && 'rotate-45')}
          aria-hidden="true"
        />
      </Popover.Trigger>
      {/* En plein écran, seul le contenu du lecteur est visible : le menu doit y rester. */}
      <Popover.Portal container={container}>
        <Popover.Content
          side="top"
          align="end"
          sideOffset={12}
          className="z-10 max-h-72 w-60 animate-pop overflow-y-auto rounded-xl bg-black/90 p-1.5 text-sm text-white"
        >
          {panel === 'main' && (
            <>
              <Row onClick={() => setPanel('quality')} disabled={qualities.length === 0}>
                Qualité
                <span className="ml-auto text-white/70">{chosen}</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Row>
              <Row onClick={() => setPanel('rate')}>
                Vitesse
                <span className="ml-auto text-white/70">{rateLabel(rate)}</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Row>
            </>
          )}
          {panel !== 'main' && (
            <Row onClick={() => setPanel('main')}>
              <ChevronLeft className="size-4" aria-hidden="true" />
              {panel === 'quality' ? 'Qualité' : 'Vitesse'}
            </Row>
          )}
          {panel === 'quality' &&
            [{ index: -1, label: auto }, ...qualities].map(({ index, label }) => (
              <Choice key={index} checked={selected === index} onClick={() => onQuality(index)}>
                {label}
              </Choice>
            ))}
          {panel === 'rate' &&
            RATES.map((value) => (
              <Choice key={value} checked={rate === value} onClick={() => onRate(value)}>
                {rateLabel(value)}
              </Choice>
            ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const rowClass =
  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-white/15 focus-visible:outline-accent disabled:opacity-50';

const Row = (props: { onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <button type="button" className={rowClass} {...props} />
);

const Choice = ({
  checked,
  onClick,
  children,
}: {
  checked: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button type="button" aria-pressed={checked} className={rowClass} onClick={onClick}>
    <Check className={cx('size-4 text-accent', !checked && 'invisible')} aria-hidden="true" />
    {children}
  </button>
);
