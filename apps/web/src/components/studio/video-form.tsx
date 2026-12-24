'use client';

import { Globe, Link2, Lock } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { updateVideo } from '@/lib/actions/videos';
import type { Category, VideoRow } from '@/lib/types';

const VISIBILITIES = [
  { value: 'public', label: 'Publique', hint: 'Tout le monde peut la trouver', icon: Globe },
  { value: 'unlisted', label: 'Non répertoriée', hint: 'Seulement avec le lien', icon: Link2 },
  { value: 'private', label: 'Privée', hint: 'Toi uniquement', icon: Lock },
] as const;

type VideoFormProps = { video: VideoRow; categories: Category[] };

export function VideoForm({ video, categories }: VideoFormProps) {
  const [state, formAction, pending] = useActionState(updateVideo.bind(null, video.id), {});
  // Champs contrôlés : React ne les réinitialise pas après l'envoi du formulaire.
  const [values, setValues] = useState({
    title: video.title,
    description: video.description,
    category_slug: video.category_slug,
    tags: video.tags.join(', '),
    visibility: video.visibility,
    comments_enabled: video.comments_enabled,
  });
  const set = (update: Partial<typeof values>) => setValues((old) => ({ ...old, ...update }));

  useEffect(() => {
    if (state.message) toast[state.ok ? 'success' : 'error'](state.message);
  }, [state]);

  return (
    <form action={formAction} className="space-y-6">
      <Field label="Titre" errors={state.errors?.title}>
        {(props) => (
          <Input
            {...props}
            name="title"
            maxLength={100}
            value={values.title}
            onChange={(event) => set({ title: event.target.value })}
          />
        )}
      </Field>
      <Field
        label="Description"
        errors={state.errors?.description}
        hint="Pour créer des chapitres, écris une ligne par chapitre : « 0:00 Intro », « 1:30 Le montage »."
      >
        {(props) => (
          <Textarea
            {...props}
            name="description"
            maxLength={5000}
            rows={7}
            value={values.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        )}
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Catégorie" errors={state.errors?.category_slug}>
          {(props) => (
            <Select
              {...props}
              name="category_slug"
              value={values.category_slug}
              onChange={(event) => set({ category_slug: event.target.value })}
            >
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          label="Tags"
          errors={state.errors?.tags}
          hint="Séparés par des virgules, 15 au maximum."
        >
          {(props) => (
            <Input
              {...props}
              name="tags"
              placeholder="montage, tutoriel"
              value={values.tags}
              onChange={(event) => set({ tags: event.target.value })}
            />
          )}
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Visibilité</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {VISIBILITIES.map(({ value, label, hint, icon: Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer gap-3 rounded-xl border bg-surface p-3 hover:bg-raised has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-link"
            >
              <input
                type="radio"
                name="visibility"
                value={value}
                checked={values.visibility === value}
                onChange={() => set({ visibility: value })}
                className="sr-only"
              />
              <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="text-sm text-muted">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          name="comments_enabled"
          checked={values.comments_enabled}
          onChange={(event) => set({ comments_enabled: event.target.checked })}
          className="size-4.5 accent-link"
        />
        Autoriser les commentaires
      </label>

      <Button type="submit" variant="primary" loading={pending}>
        Enregistrer
      </Button>
    </form>
  );
}
