import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { Header } from '@/components/shell/header';
import { MobileNav } from '@/components/shell/mobile-nav';
import { Sidebar } from '@/components/shell/sidebar';
import { env } from '@/lib/env';
import { getSubscribedChannels } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import { parseTheme, THEME_COOKIE, themeScript } from '@/lib/theme';
import './globals.css';

const heading = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-heading' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: 'FreeTube', template: '%s · FreeTube' },
  description: 'Regarde, publie et partage des vidéos.',
  openGraph: { siteName: 'FreeTube', locale: 'fr_FR', type: 'website' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f7f7' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1315' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  const channels = viewer ? await getSubscribedChannels(viewer.id) : [];
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang="fr"
      className={`${heading.variable} ${body.variable} ${theme === 'dark' ? 'dark' : ''}`}
      // Le script ci-dessous peut ajouter la classe « dark » avant l'hydratation.
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a
          href="#contenu"
          className="sr-only z-50 rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>
        <Providers viewer={viewer}>
          <Header viewer={viewer} theme={theme} />
          <div className="flex">
            <Sidebar channels={channels} signedIn={Boolean(viewer)} />
            <main id="contenu" className="min-w-0 flex-1 pb-20 md:pb-10">
              {children}
            </main>
          </div>
          <MobileNav />
        </Providers>
      </body>
    </html>
  );
}
