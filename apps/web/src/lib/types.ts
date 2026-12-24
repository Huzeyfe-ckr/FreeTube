import type { Database, Storyboard, Visibility } from '@freetube/shared';

type Tables = Database['public']['Tables'];
type Cards = Database['public']['Views']['video_cards']['Row'];

export type Profile = Tables['profiles']['Row'];
export type VideoRow = Tables['videos']['Row'];
export type Category = Tables['categories']['Row'];
export type Playlist = Tables['playlists']['Row'];
export type VideoStatus = VideoRow['status'];

/** Postgres déclare toute colonne de vue comme nullable ; seules celles-ci peuvent l'être. */
type NullableCard = 'thumbnail_path' | 'preview_path' | 'channel_avatar_path';
export type VideoCard = {
  [K in keyof Cards]: K extends NullableCard ? Cards[K] : NonNullable<Cards[K]>;
};

/** Résultat de la fonction SQL get_video(). */
export type VideoDetail = {
  id: string;
  title: string;
  description: string;
  category_slug: string;
  category_label: string;
  tags: string[];
  visibility: Visibility;
  status: VideoStatus;
  comments_enabled: boolean;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  media_prefix: string | null;
  storyboard: Storyboard | null;
  thumbnail_path: string | null;
  view_count: number;
  like_count: number;
  comment_count: number;
  published_at: string | null;
  created_at: string;
  channel: Pick<Profile, 'id' | 'handle' | 'display_name' | 'avatar_path' | 'subscriber_count'>;
  viewer: {
    is_owner: boolean;
    reaction: 1 | -1 | null;
    subscribed: boolean;
    progress_seconds: number | null;
  };
};

/** Résultat de la fonction SQL studio_overview(). */
export type StudioOverview = {
  views: number;
  likes: number;
  comments: number;
  videos: number;
  subscribers: number;
  series: { day: string; views: number }[];
};

/** Utilisateur connecté, tel que transmis aux composants client. */
export type Viewer = Pick<Profile, 'id' | 'handle' | 'display_name' | 'avatar_path'>;

/** Réponse d'une Server Action de formulaire. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
};
