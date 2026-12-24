import { Clapperboard, Flame, History, House, Library, ThumbsUp, Users } from 'lucide-react';

export const MAIN_NAV = [
  { href: '/', label: 'Accueil', icon: House },
  { href: '/trending', label: 'Tendances', icon: Flame },
  { href: '/subscriptions', label: 'Abonnements', icon: Users },
];

export const PERSONAL_NAV = [
  { href: '/library', label: 'Bibliothèque', icon: Library },
  { href: '/history', label: 'Historique', icon: History },
  { href: '/liked', label: "Vidéos j'aime", icon: ThumbsUp },
  { href: '/studio', label: 'Studio', icon: Clapperboard },
];

export const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
