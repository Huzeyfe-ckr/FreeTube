'use client';

import { BUCKETS } from '@freetube/shared';
import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { deleteAccount, setProfileImage, updateProfile } from '@/lib/actions/profile';
import { resizeImage } from '@/lib/resize-image';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const [values, setValues] = useState({
    display_name: profile.display_name,
    handle: profile.handle,
    bio: profile.bio,
  });
  useEffect(() => {
    if (state.message) toast[state.ok ? 'success' : 'error'](state.message);
  }, [state]);

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues({ ...values, [name]: event.target.value }),
  });
  return (
    <form action={action} className="space-y-6">
      <Field label="Nom de la chaîne" errors={state.errors?.display_name}>
        {(props) => <Input {...props} {...bind('display_name')} maxLength={60} />}
      </Field>
      <Field
        label="Identifiant"
        errors={state.errors?.handle}
        hint={`Adresse de ta chaîne : /@${values.handle}. La changer casse les anciens liens.`}
      >
        {(props) => (
          <Input
            {...props}
            {...bind('handle')}
            maxLength={30}
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>
      <Field label="Présentation" errors={state.errors?.bio}>
        {(props) => <Textarea {...props} {...bind('bio')} maxLength={1000} rows={5} />}
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        Enregistrer
      </Button>
    </form>
  );
}

type ImageFieldProps = {
  userId: string;
  kind: 'avatar_path' | 'banner_path';
  label: string;
  width: number;
  height: number;
  hasImage: boolean;
  children: ReactNode;
};

export function ImageField({
  userId,
  kind,
  label,
  width,
  height,
  hasImage,
  children,
}: ImageFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);

  async function save(file: File | null) {
    setPending(true);
    try {
      let path: string | null = null;
      if (file) {
        const image = await resizeImage(file, width, height);
        const extension = image.type === 'image/webp' ? 'webp' : 'jpg';
        // Un nom neuf à chaque fois : les anciennes copies en cache ne gênent pas.
        path = `${userId}/${kind.replace('_path', '')}-${Date.now()}.${extension}`;
        const { error } = await supabaseBrowser()
          .storage.from(BUCKETS.avatars)
          .upload(path, image, { contentType: image.type, cacheControl: '31536000' });
        if (error) throw new Error("L'image n'a pas pu être envoyée. Réessaie.");
      }
      const result = await setProfileImage(kind, path);
      if (result.message) throw new Error(result.message);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      {children}
      <div className="mt-3 flex gap-2">
        <Button loading={pending} onClick={() => input.current?.click()}>
          {hasImage ? 'Remplacer' : 'Importer'}
        </Button>
        {hasImage && (
          <Button variant="ghost" disabled={pending} onClick={() => void save(null)}>
            Retirer
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void save(file);
        }}
      />
    </div>
  );
}

export function DeleteAccountForm({ handle }: { handle: string }) {
  const [state, action, pending] = useActionState(deleteAccount, {});
  useEffect(() => {
    if (state.message) toast.error(state.message);
  }, [state]);
  return (
    <form action={action} className="space-y-4">
      <Field
        label={`Écris « ${handle} » pour confirmer`}
        errors={state.errors?.confirmation}
        hint="Tes vidéos, commentaires et playlists seront effacés définitivement."
      >
        {(props) => (
          <Input {...props} name="confirmation" autoComplete="off" className="max-w-xs" />
        )}
      </Field>
      <Button type="submit" variant="danger" loading={pending}>
        Supprimer mon compte
      </Button>
    </form>
  );
}
