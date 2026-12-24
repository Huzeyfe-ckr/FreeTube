import { describe, expect, it } from 'vitest';
import { parseChapters, parseTags, storyboardTile, timestampToSeconds } from './index.ts';

describe('parseChapters', () => {
  it('lit les formats courants', () => {
    const text = 'Sommaire\n0:00 Intro\n01:30 - Le montage\n(1:02:03) Fin';
    expect(parseChapters(text, 4000)).toEqual([
      { start: 0, title: 'Intro' },
      { start: 90, title: 'Le montage' },
      { start: 3723, title: 'Fin' },
    ]);
  });
  it('ignore une description qui cite seulement un horaire', () => {
    expect(parseChapters('Rendez-vous à\n18:30 devant le cinéma', 4000)).toEqual([]);
  });
  it('refuse les chapitres dans le désordre ou qui ne partent pas de zéro', () => {
    expect(parseChapters('0:00 A\n2:00 B\n1:00 C', 4000)).toEqual([]);
    expect(parseChapters('0:10 A\n2:00 B', 4000)).toEqual([]);
  });
  it('écarte les chapitres au-delà de la durée', () => {
    expect(parseChapters('0:00 A\n0:30 B\n9:00 C', 60)).toHaveLength(2);
  });
});

it('timestampToSeconds rejette les secondes impossibles', () => {
  expect(timestampToSeconds('1:05')).toBe(65);
  expect(timestampToSeconds('1:75')).toBeNull();
  expect(timestampToSeconds('abc')).toBeNull();
});

it('parseTags nettoie et dédoublonne', () => {
  expect(parseTags(' Rock, #live ,rock,, ')).toEqual(['rock', 'live']);
});

describe('storyboardTile', () => {
  const board = { interval: 2, columns: 5, rows: 2, tile_width: 160, tile_height: 90, sheets: 2 };
  it('localise la vignette dans sa planche', () => {
    expect(storyboardTile(board, 0)).toEqual({ sheet: 0, x: 0, y: 0 });
    expect(storyboardTile(board, 13)).toEqual({ sheet: 0, x: 160, y: 90 });
    expect(storyboardTile(board, 20)).toEqual({ sheet: 1, x: 0, y: 0 });
  });
  it('reste dans les limites', () => {
    expect(storyboardTile(board, -5)).toEqual({ sheet: 0, x: 0, y: 0 });
    expect(storyboardTile(board, 9999)).toEqual({ sheet: 1, x: 640, y: 90 });
  });
});
