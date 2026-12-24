import { expect, it } from 'vitest';
import { hlsArgs, parseProgress, type SourceInfo } from './ffmpeg.ts';
import { buildLadder } from './ladder.ts';

const info: SourceInfo = { duration: 60, width: 1280, height: 720, fps: 30, hasAudio: true };

it('associe une piste son à chaque qualité', () => {
  const args = hlsArgs('in.mp4', info, buildLadder(1280, 720, 30), 0);
  expect(args[args.indexOf('-var_stream_map') + 1]).toBe(
    'v:0,a:0,name:720p v:1,a:1,name:480p v:2,a:2,name:360p v:3,a:3,name:240p',
  );
});

it("n'essaie pas de mapper le son d'une vidéo muette", () => {
  const args = hlsArgs('in.mp4', { ...info, hasAudio: false }, buildLadder(1280, 720, 30), 0);
  expect(args).not.toContain('0:a:0');
  expect(args[args.indexOf('-var_stream_map') + 1]).not.toContain('a:');
});

it("lit le dernier instant d'un bloc de progression", () => {
  expect(parseProgress('out_time_us=1000000\nprogress=continue\nout_time_us=2500000\n')).toBe(2.5);
  expect(parseProgress('out_time_us=N/A\n')).toBeNull();
});
