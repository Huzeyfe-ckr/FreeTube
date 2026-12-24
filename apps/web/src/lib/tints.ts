/** Un pastel par catégorie : la couleur d'une vidéo dit de quoi elle parle. */
const CATEGORY_TINTS: Record<string, string> = {
  tech: 'bg-pastel-sky',
  musique: 'bg-pastel-lilac',
  science: 'bg-pastel-mint',
  art: 'bg-pastel-pink',
  jeux: 'bg-pastel-butter',
  cuisine: 'bg-pastel-peach',
  sport: 'bg-pastel-mint',
  voyage: 'bg-pastel-sky',
  education: 'bg-pastel-butter',
  autre: 'bg-pastel-lilac',
};
export const categoryTint = (slug: string) => CATEGORY_TINTS[slug] ?? 'bg-raised';
