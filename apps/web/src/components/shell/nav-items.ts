import {
  ChefHat,
  CircleUserRound,
  Clock,
  Flame,
  FlaskConical,
  Gamepad2,
  History,
  House,
  ListVideo,
  Music2,
  SquarePlay,
  ThumbsUp,
  Trophy,
  TvMinimalPlay,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const HOME: NavItem = { href: '/', label: 'Accueil', icon: House };
export const TRENDING: NavItem = { href: '/trending', label: 'Tendances', icon: Flame };
export const SUBSCRIPTIONS: NavItem = {
  href: '/subscriptions',
  label: 'Abonnements',
  icon: TvMinimalPlay,
};
export const YOU: NavItem = { href: '/library', label: 'Toi', icon: CircleUserRound };

export const PERSONAL_NAV: NavItem[] = [
  { href: '/history', label: 'Historique', icon: History },
  { href: '/library#playlists', label: 'Playlists', icon: ListVideo },
  { href: '/studio', label: 'Studio', icon: SquarePlay },
  { href: '/watch-later', label: 'À regarder plus tard', icon: Clock },
  { href: '/liked', label: "Vidéos j'aime", icon: ThumbsUp },
];

export const EXPLORE_NAV: NavItem[] = [
  TRENDING,
  { href: '/?c=musique', label: 'Musique', icon: Music2 },
  { href: '/?c=jeux', label: 'Jeux', icon: Gamepad2 },
  { href: '/?c=science', label: 'Science', icon: FlaskConical },
  { href: '/?c=sport', label: 'Sport', icon: Trophy },
  { href: '/?c=cuisine', label: 'Cuisine', icon: ChefHat },
];

export const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
