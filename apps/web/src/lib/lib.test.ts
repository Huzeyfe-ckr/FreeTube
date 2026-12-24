import { describe, expect, it } from 'vitest';
import { formatBytes, formatDuration, formatViews, timeAgo } from './format';
import { listSegments, MANIFEST_PATH, signSegments } from './manifest';

/** Intl utilise des espaces insécables : on les ramène à des espaces simples. */
const plain = (value: string) => value.replace(/[\u00a0\u202f]/g, ' ');

describe('format', () => {
  it('formate les durées', () => {
    expect([0, 65, 3725].map(formatDuration)).toEqual(['0:00', '1:05', '1:02:05']);
  });
  it('accorde les vues en français', () => {
    expect([0, 1, 2, 1500, 2_300_000].map((n) => plain(formatViews(n)))).toEqual([
      '0 vue',
      '1 vue',
      '2 vues',
      '1,5 k vues',
      '2,3 M de vues',
    ]);
  });
  it('exprime une date passée', () => {
    const now = Date.parse('2026-12-24T12:00:00Z');
    expect(timeAgo('2026-12-24T11:59:50Z', now)).toBe("à l'instant");
    expect(timeAgo('2026-12-23T11:00:00Z', now)).toBe('hier');
    expect(plain(timeAgo('2026-12-24T09:00:00Z', now))).toBe('il y a 3 heures');
  });
  it('formate les tailles', () => {
    expect(formatBytes(2 * 1024 ** 3)).toBe('2 Go');
    expect(formatBytes(1536)).toBe('1,5 Ko');
  });
});

describe('manifest', () => {
  const playlist =
    '#EXTM3U\n#EXTINF:4.0,\nseg-0000.ts\n#EXTINF:2.0,\nseg-0001.ts\n#EXT-X-ENDLIST\n';

  it("n'accepte que les playlists attendues", () => {
    for (const ok of ['master.m3u8', '1080p/index.m3u8']) expect(ok).toMatch(MANIFEST_PATH);
    for (const ko of [
      '../master.m3u8',
      '720p/seg-0000.ts',
      '720p/../x/index.m3u8',
      'master.m3u8\n',
    ]) {
      expect(ko).not.toMatch(MANIFEST_PATH);
    }
  });
  it('remplace chaque segment par son adresse signée', () => {
    expect(listSegments(playlist)).toEqual(['seg-0000.ts', 'seg-0001.ts']);
    const signed = new Map([
      ['seg-0000.ts', 'https://a'],
      ['seg-0001.ts', 'https://b'],
    ]);
    expect(signSegments(playlist, signed)).toBe(
      '#EXTM3U\n#EXTINF:4.0,\nhttps://a\n#EXTINF:2.0,\nhttps://b\n#EXT-X-ENDLIST\n',
    );
  });
  it('échoue plutôt que de servir un segment sans signature', () => {
    expect(() => signSegments(playlist, new Map())).toThrow(/seg-0000/);
  });
});
