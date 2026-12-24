/**
 * Contenu de démonstration.
 *
 * Les vidéos sont générées par ffmpeg (fractales, automates, ondes…) : aucun droit
 * d'auteur en jeu, rien à télécharger. Elles suivent ensuite le vrai pipeline, donc
 * ce script vérifie aussi que le worker fonctionne. Il peut être relancé sans doublon.
 * Les vues, likes et commentaires créés ici sont fictifs.
 */
import { execFile } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { BUCKETS, type Database } from '@freetube/shared';
import { createClient } from '@supabase/supabase-js';
import { config } from './config.ts';

const exec = promisify(execFile);
const db = createClient<Database>(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const host = new URL(config.SUPABASE_URL).hostname;
const isLocal = ['localhost', '127.0.0.1', 'host.docker.internal'].includes(host);
if (!isLocal && process.env.SEED_ALLOW_REMOTE !== 'true') {
  console.error(
    `Refus de remplir ${host} : ce n'est pas une base locale (SEED_ALLOW_REMOTE=true pour forcer).`,
  );
  process.exit(1);
}
const password = process.env.SEED_PASSWORD;
if (!password) {
  console.error('SEED_PASSWORD est vide : lance `pnpm bootstrap` ou renseigne .env.');
  process.exit(1);
}

type Channel = { handle: string; name: string; bio: string };
const CHANNELS: Channel[] = [
  { handle: 'demo', name: 'Compte démo', bio: 'Le compte à utiliser pour visiter FreeTube.' },
  {
    handle: 'formes_libres',
    name: 'Formes libres',
    bio: 'Des images nées de formules. Une nouvelle forme chaque semaine.',
  },
  {
    handle: 'atelier_signal',
    name: 'Atelier Signal',
    bio: "Le son et l'image vus comme des signaux : ondes, spectres, mires.",
  },
  {
    handle: 'automate',
    name: 'Automate',
    bio: 'Des règles simples, des comportements inattendus.',
  },
  {
    handle: 'plein_calme',
    name: 'Plein calme',
    bio: 'Des boucles lentes pour lire, travailler ou ne rien faire.',
  },
];

/** Accord tenu, doux, avec un léger battement. */
const chord = (...hz: number[]) =>
  `aevalsrc='${hz.map((f) => `0.06*sin(2*PI*${f}*t)*(0.7+0.3*sin(2*PI*0.2*t+${f}))`).join('+')}':s=48000`;

type Clip = {
  channel: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  seconds: number;
  daysAgo: number;
  views: number;
  video: string;
  audio: string;
};

const CLIPS: Clip[] = [
  {
    channel: 'formes_libres',
    title: "Plongée dans l'ensemble de Mandelbrot",
    description:
      "Un zoom continu vers le bord de l'ensemble de Mandelbrot, là où les motifs se répètent sans jamais être identiques.\n\n0:00 Vue d'ensemble\n0:12 Premières spirales\n0:28 Dans la vallée\n\nCalculé image par image avec ffmpeg.",
    category: 'science',
    tags: ['fractale', 'mathématiques', 'mandelbrot'],
    seconds: 44,
    daysAgo: 2,
    views: 420,
    video:
      'mandelbrot=s=960x540:r=30:end_pts=1300:end_scale=0.00002:maxiter=900,scale=1920:1080:flags=lanczos',
    audio: chord(110, 164.81, 220),
  },
  {
    channel: 'automate',
    title: 'Le jeu de la vie de Conway, en couleur',
    description:
      'Quatre règles, une grille, et des formes qui naissent, se déplacent et meurent. Les cellules mortes laissent une trace qui s’efface.\n\n0:00 Départ aléatoire\n0:10 Les premiers planeurs\n0:25 Stabilisation',
    category: 'tech',
    tags: ['automate', 'conway', 'simulation'],
    seconds: 36,
    daysAgo: 5,
    views: 310,
    video:
      'life=s=320x180:mold=12:r=20:ratio=0.18:seed=42:death_color=#123c4a:life_color=#ffd23f:mold_color=#0b1d26,scale=1280:720:flags=neighbor',
    audio: chord(146.83, 220, 293.66),
  },
  {
    channel: 'plein_calme',
    title: 'Dégradés lents pour se concentrer',
    description:
      'Une boucle de couleurs qui glissent très doucement. À laisser tourner sur un deuxième écran.',
    category: 'art',
    tags: ['ambiance', 'concentration', 'dégradé'],
    seconds: 60,
    daysAgo: 1,
    views: 265,
    video:
      'gradients=s=1280x720:r=30:speed=0.012:n=5:seed=7:c0=#0b3954:c1=#ff6663:c2=#ffd23f:c3=#087e8b:c4=#3c1642',
    audio: chord(98, 146.83, 196, 246.94),
  },
  {
    channel: 'atelier_signal',
    title: 'Interférences : quand deux ondes se croisent',
    description:
      'Deux sources émettent la même onde. Là où les crêtes se rencontrent, elles s’additionnent ; ailleurs, elles s’annulent.',
    category: 'science',
    tags: ['ondes', 'physique', 'simulation'],
    seconds: 30,
    daysAgo: 9,
    views: 180,
    video:
      "color=c=black:s=480x270:r=24,format=yuv444p,geq=lum='128+55*(sin(hypot(X-160,Y-135)/6-T*5)+sin(hypot(X-320,Y-135)/6-T*5))':cb=150:cr=110,scale=1280:720:flags=bicubic",
    audio: chord(220, 222),
  },
  {
    channel: 'atelier_signal',
    title: "Voir un balayage sonore, du grave à l'aigu",
    description:
      'Le son monte de 60 Hz à 4 000 Hz. En bas, chaque note apparaît sur le clavier au moment où tu l’entends. Baisse un peu le volume.',
    category: 'musique',
    tags: ['son', 'spectre', 'ondes'],
    seconds: 32,
    daysAgo: 12,
    views: 150,
    video: '',
    audio: "aevalsrc='0.12*sin(2*PI*60*32/log(66.7)*(exp(t/32*log(66.7))-1))':s=48000",
  },
  {
    channel: 'automate',
    title: 'La règle 110, ligne après ligne',
    description:
      'Chaque ligne est calculée à partir de la précédente. Cette règle minuscule est pourtant capable de n’importe quel calcul.',
    category: 'education',
    tags: ['automate', 'informatique', 'mathématiques'],
    seconds: 28,
    daysAgo: 16,
    views: 95,
    video:
      'cellauto=s=320x180:rule=110:r=24:seed=3:ratio=0.4,scale=1280:720:flags=neighbor,colorize=hue=190:saturation=0.5:lightness=0.4:mix=0.6',
    audio: chord(130.81, 196, 261.63),
  },
  {
    channel: 'formes_libres',
    title: 'Le tapis de Sierpiński en mouvement',
    description:
      'On retire le carré central, puis on recommence dans chaque carré restant. Indéfiniment.',
    category: 'art',
    tags: ['fractale', 'mathématiques', 'géométrie'],
    seconds: 26,
    daysAgo: 20,
    views: 120,
    video: 'sierpinski=s=1280x720:r=30:type=carpet:seed=11:jump=40',
    audio: chord(123.47, 185, 246.94),
  },
  {
    channel: 'atelier_signal',
    title: 'Mire animée pour régler ton écran',
    description:
      'Une mire à passer en plein écran pour vérifier les couleurs, la netteté et la fluidité.\n\nAstuce : change la qualité dans le lecteur et compare les détails.',
    category: 'tech',
    tags: ['mire', 'écran', 'réglage'],
    seconds: 40,
    daysAgo: 25,
    views: 210,
    video: 'testsrc2=s=1920x1080:r=30',
    audio: chord(440),
  },
  {
    channel: 'plein_calme',
    title: 'Respiration en couleurs (format vertical)',
    description: 'Inspire quand la lumière monte, expire quand elle descend.',
    category: 'art',
    tags: ['ambiance', 'vertical', 'dégradé'],
    seconds: 24,
    daysAgo: 3,
    views: 140,
    video:
      'gradients=s=720x1280:r=30:speed=0.02:n=3:seed=21:type=radial:c0=#ffd23f:c1=#ff6663:c2=#0b3954',
    audio: chord(87.31, 130.81, 174.61),
  },
];

const COMMENTS: [title: string, author: string, body: string, replies?: [string, string][]][] = [
  [
    "Plongée dans l'ensemble de Mandelbrot",
    'automate',
    'Le passage à 0:28 est superbe. Tu montes à combien d’itérations ?',
    [
      ['formes_libres', 'Merci ! 900 au maximum, au-delà ça devient très lent.'],
      ['plein_calme', 'On pourrait le regarder pendant des heures.'],
    ],
  ],
  [
    "Plongée dans l'ensemble de Mandelbrot",
    'plein_calme',
    'Parfait en fond pendant que je dessine.',
  ],
  [
    'Le jeu de la vie de Conway, en couleur',
    'formes_libres',
    'La trace laissée par les cellules rend tout beaucoup plus lisible.',
    [['automate', 'C’était le but, contente que ça se voie.']],
  ],
  [
    'Dégradés lents pour se concentrer',
    'atelier_signal',
    'Très doux. Une version plus longue serait bienvenue.',
  ],
  [
    "Voir un balayage sonore, du grave à l'aigu",
    'automate',
    'Mon enceinte abandonne vers 0:03, bon test.',
  ],
  [
    'Mire animée pour régler ton écran',
    'plein_calme',
    'J’ai enfin corrigé le bleu de mon écran, merci.',
  ],
];

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }, label: string) {
  if (error) throw new Error(`${label} : ${error.message}`);
  return data as NonNullable<T>;
}

async function ensureChannel(channel: Channel): Promise<string> {
  const { data: existing } = await db
    .from('profiles')
    .select('id')
    .eq('handle', channel.handle)
    .maybeSingle();
  if (existing) return existing.id;

  const created = await db.auth.admin.createUser({
    email: `${channel.handle}@freetube.test`,
    password,
    email_confirm: true,
    user_metadata: { handle: channel.handle, display_name: channel.name },
  });
  if (created.error) throw new Error(`compte ${channel.handle} : ${created.error.message}`);
  const { user } = created.data;
  const { error } = await db.from('profiles').update({ bio: channel.bio }).eq('id', user.id);
  if (error) throw error;
  return user.id;
}

async function render(clip: Clip, file: string) {
  // La vidéo « balayage » dessine son propre son ; les autres ont une image indépendante.
  const inputs = clip.video
    ? [
        '-f',
        'lavfi',
        '-i',
        clip.video,
        '-f',
        'lavfi',
        '-i',
        clip.audio,
        '-map',
        '0:v',
        '-map',
        '1:a',
      ]
    : [
        ...['-f', 'lavfi', '-i', clip.audio],
        ...[
          '-filter_complex',
          '[0:a]asplit[a][b];[b]showcqt=s=1280x720:r=30[v]',
          '-map',
          '[v]',
          '-map',
          '[a]',
        ],
      ];
  await exec('ffmpeg', [
    ...['-hide_banner', '-v', 'error', '-y', ...inputs, '-t', String(clip.seconds)],
    ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'],
    ...['-c:a', 'aac', '-b:a', '128k', file],
  ]);
}

async function ensureVideo(
  clip: Clip,
  channelId: string,
  workDir: string,
): Promise<{ id: string; created: boolean }> {
  const { data: existing } = await db
    .from('videos')
    .select('id')
    .eq('channel_id', channelId)
    .eq('title', clip.title)
    .maybeSingle();
  if (existing) return { id: existing.id, created: false };

  const file = path.join(workDir, `${clip.channel}-${clip.daysAgo}.mp4`);
  await render(clip, file);

  const { id } = unwrap(
    await db
      .from('videos')
      .insert({
        channel_id: channelId,
        title: clip.title,
        description: clip.description,
        category_slug: clip.category,
        tags: clip.tags,
        visibility: 'public',
      })
      .select('id')
      .single(),
    clip.title,
  );
  const source = `${channelId}/${id}/source.mp4`;
  const upload = await db.storage
    .from(BUCKETS.sources)
    .upload(source, await readFile(file), { contentType: 'video/mp4' });
  if (upload.error) throw upload.error;

  const { error } = await db
    .from('videos')
    .update({ source_path: source, status: 'queued' })
    .eq('id', id);
  if (error) throw error;
  const job = await db.from('video_jobs').insert({ kind: 'transcode', video_id: id });
  if (job.error) throw job.error;
  console.log(`  envoyée : ${clip.title}`);
  return { id, created: true };
}

async function waitUntilReady(ids: string[]) {
  const deadline = Date.now() + 15 * 60_000;
  let previous = -1;
  while (Date.now() < deadline) {
    const rows = unwrap(
      await db.from('videos').select('id, title, status, error_message').in('id', ids),
      'statuts',
    );
    const failed = rows.find((row) => row.status === 'failed');
    if (failed) throw new Error(`« ${failed.title} » a échoué : ${failed.error_message}`);
    const ready = rows.filter((row) => row.status === 'ready').length;
    if (ready !== previous) console.log(`  traitées : ${ready}/${ids.length}`);
    if (ready === ids.length) return;
    previous = ready;
    await sleep(1500);
  }
  throw new Error('Délai dépassé. Le worker tourne-t-il ? (docker compose logs worker)');
}

/** Répartit des vues fictives sur la vie de la vidéo, avec un pic au lancement. */
async function addViews(videoId: string, clip: Clip) {
  const rows = Array.from({ length: clip.views }, (_, i) => {
    const age = clip.daysAgo * (1 - ((i + 0.5) / clip.views) ** 1.6);
    const at = new Date(Date.now() - age * 86_400_000);
    return {
      video_id: videoId,
      viewer_key: `seed-${i}`,
      time_bucket: Math.floor(at.getTime() / 21_600_000),
      created_at: at.toISOString(),
    };
  });
  const { error } = await db.from('video_views').insert(rows);
  if (error) throw error;
  await db.from('videos').update({ view_count: clip.views }).eq('id', videoId);
}

/** Donne au compte démo un historique, des vidéos aimées et une playlist, une seule fois. */
async function fillDemoAccount(userId: string, videos: Map<string, string>) {
  const title = 'Pour se détendre';
  const existing = await db.from('playlists').select('id').match({ owner_id: userId, title });
  if (existing.data?.length) return;

  const ids = CLIPS.map((clip) => videos.get(clip.title)!);
  const history = await db.from('watch_history').upsert(
    ids.slice(0, 5).map((video_id, i) => ({
      user_id: userId,
      video_id,
      progress_seconds: [12, 21, 8, 17, 14][i]!,
      watched_at: new Date(Date.now() - (i + 1) * 5 * 3_600_000).toISOString(),
    })),
  );
  if (history.error) throw history.error;
  const likes = await db
    .from('video_reactions')
    .upsert(ids.slice(0, 4).map((video_id) => ({ video_id, user_id: userId, value: 1 })));
  if (likes.error) throw likes.error;

  const playlist = unwrap(
    await db
      .from('playlists')
      .insert({
        owner_id: userId,
        title,
        description: 'Des images lentes, à laisser tourner.',
        visibility: 'public',
      })
      .select('id')
      .single(),
    title,
  );
  const watchLater = unwrap(
    await db
      .from('playlists')
      .select('id')
      .match({ owner_id: userId, kind: 'watch_later' })
      .single(),
    'à regarder plus tard',
  );
  // Un par un : la position dans la liste est calculée à chaque ajout.
  for (const [playlist_id, video_id] of [
    ...ids.slice(5).map((id) => [playlist.id, id] as const),
    ...ids.slice(2, 4).map((id) => [watchLater.id, id] as const),
  ]) {
    const { error } = await db.from('playlist_items').insert({ playlist_id, video_id });
    if (error) throw error;
  }
}

const workDir = path.join(config.WORK_DIR, 'seed');
await rm(workDir, { recursive: true, force: true });
await mkdir(workDir, { recursive: true });

console.log('Chaînes…');
const channelIds = new Map<string, string>();
for (const channel of CHANNELS) channelIds.set(channel.handle, await ensureChannel(channel));
const idOf = (handle: string) => channelIds.get(handle)!;

// Avant les vidéos : les abonnés reçoivent ainsi une notification à chaque publication.
const follows = CHANNELS.flatMap((a) =>
  CHANNELS.filter((b) => b.handle !== a.handle && b.handle !== 'demo').map((b) => ({
    subscriber_id: idOf(a.handle),
    channel_id: idOf(b.handle),
  })),
).filter((f) => f.subscriber_id !== idOf('demo') || f.channel_id !== idOf('atelier_signal'));
await db.from('subscriptions').upsert(follows, { ignoreDuplicates: true });

console.log('Vidéos…');
const videoIds = new Map<string, string>();
const created: { id: string; clip: Clip }[] = [];
for (const clip of CLIPS) {
  const { id, created: isNew } = await ensureVideo(clip, idOf(clip.channel), workDir);
  videoIds.set(clip.title, id);
  if (isNew) created.push({ id, clip });
}
await rm(workDir, { recursive: true, force: true });
if (created.length > 0) await waitUntilReady(created.map((video) => video.id));

console.log('Interactions…');
for (const { id, clip } of created) {
  const published = new Date(Date.now() - clip.daysAgo * 86_400_000).toISOString();
  await db.from('videos').update({ published_at: published, created_at: published }).eq('id', id);
  await addViews(id, clip);
  const fans = CHANNELS.filter((c) => c.handle !== clip.channel && c.handle !== 'demo');
  await db
    .from('video_reactions')
    .upsert(fans.map((fan) => ({ video_id: id, user_id: idOf(fan.handle), value: 1 })));
}

const isNew = (title: string) => created.some((video) => video.clip.title === title);
for (const [title, author, body, replies = []] of COMMENTS.filter(([t]) => isNew(t))) {
  const videoId = videoIds.get(title)!;
  const { id } = unwrap(
    await db
      .from('comments')
      .insert({ video_id: videoId, author_id: idOf(author), body })
      .select('id')
      .single(),
    'commentaire',
  );
  for (const [replyAuthor, replyBody] of replies) {
    await db
      .from('comments')
      .insert({ video_id: videoId, author_id: idOf(replyAuthor), parent_id: id, body: replyBody });
  }
}

console.log('Compte démo…');
await fillDemoAccount(idOf('demo'), videoIds);

console.log(
  'Terminé. Connecte-toi avec demo@freetube.test et le mot de passe SEED_PASSWORD de ton .env.',
);
