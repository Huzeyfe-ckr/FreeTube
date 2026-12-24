import { describe, expect, it } from 'vitest';
import { buildLadder, planStoryboard } from './ladder.ts';

describe('buildLadder', () => {
  it("n'agrandit jamais la source", () => {
    expect(buildLadder(1280, 720, 30).map((v) => v.name)).toEqual(['720p', '480p', '360p', '240p']);
  });
  it('mesure une vidéo verticale sur son petit côté', () => {
    expect(buildLadder(1080, 1920, 30)[0]).toMatchObject({
      name: '1080p',
      width: 1080,
      height: 1920,
    });
  });
  it('produit une seule qualité pour une source minuscule', () => {
    expect(buildLadder(160, 120, 25)).toMatchObject([{ name: '120p', width: 160, height: 120 }]);
  });
  it('arrondit à des dimensions paires, exigées par H.264', () => {
    for (const v of buildLadder(1919, 803, 24)) {
      expect(v.width % 2).toBe(0);
      expect(v.height % 2).toBe(0);
    }
  });
  it('augmente le débit à 60 images/s', () => {
    expect(buildLadder(1280, 720, 60)[0]!.bitrate).toBeGreaterThan(
      buildLadder(1280, 720, 30)[0]!.bitrate,
    );
  });
});

describe('planStoryboard', () => {
  it('une vignette par seconde pour une vidéo courte', () => {
    expect(planStoryboard(45, 1920, 1080)).toMatchObject({
      interval: 1,
      sheets: 1,
      tile_width: 160,
      tile_height: 90,
    });
  });
  it('plafonne à deux planches pour une vidéo longue', () => {
    expect(planStoryboard(7200, 1920, 1080)).toMatchObject({ interval: 36, sheets: 2 });
  });
});
