import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { Page, PageTitle } from '@/components/page';
import { DeleteAccountForm, ImageField, ProfileForm } from '@/components/studio/settings-form';
import { getChannel } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { avatarUrl } from '@/lib/urls';

export const metadata: Metadata = { title: 'Paramètres' };

export default async function SettingsPage() {
  const viewer = await requireViewer('/settings');
  const profile = await getChannel(viewer.handle);
  if (!profile) notFound();

  return (
    <Page className="max-w-3xl">
      <PageTitle>Paramètres de la chaîne</PageTitle>
      <div className="space-y-10">
        <section className="grid gap-8 sm:grid-cols-[auto_1fr]">
          <ImageField
            userId={viewer.id}
            kind="avatar_path"
            label="Photo"
            width={256}
            height={256}
            hasImage={Boolean(profile.avatar_path)}
          >
            <Avatar
              name={profile.display_name}
              path={profile.avatar_path}
              className="size-28 text-5xl"
            />
          </ImageField>
          <ImageField
            userId={viewer.id}
            kind="banner_path"
            label="Bannière"
            width={1600}
            height={400}
            hasImage={Boolean(profile.banner_path)}
          >
            {profile.banner_path ? (
              <img
                src={avatarUrl(profile.banner_path)}
                alt=""
                className="aspect-[4/1] w-full rounded-xl object-cover"
              />
            ) : (
              <div className="grid h-28 place-items-center rounded-xl border border-dashed text-sm text-muted">
                1600 × 400 pixels
              </div>
            )}
          </ImageField>
        </section>
        <ProfileForm profile={profile} />
        <section className="border-t pt-8">
          <h2 className="mb-4 text-xl font-bold">Supprimer le compte</h2>
          <DeleteAccountForm handle={profile.handle} />
        </section>
      </div>
    </Page>
  );
}
