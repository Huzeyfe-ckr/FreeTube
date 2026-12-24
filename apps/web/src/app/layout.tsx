import type { Metadata, Viewport } from 'next';
import { Roboto } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { GuideProvider, Sidebar } from '@/components/shell/guide';
import { Header } from '@/components/shell/header';
import { MobileNav } from '@/components/shell/mobile-nav';
import { env } from '@/lib/env';
import { GUIDE_COOKIE } from '@/lib/guide-cookie';
import { getSubscribedChannels } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import { parseTheme, THEME_COOKIE, themeScript } from '@/lib/theme';
import './globals.css';

const roboto = Roboto({ subsets: ['latin', 'latin-ext'], variable: '--font-body' });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: 'FreeTube', template: '%s · FreeTube' },
  description: 'Regarde, publie et partage des vidéos.',
  openGraph: { siteName: 'FreeTube', locale: 'fr_FR', type: 'website' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fefcff' },
    { media: '(prefers-color-scheme: dark)', color: '#17131f' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  const channels = viewer ? await getSubscribedChannels(viewer.id) : [];
  const store = await cookies();
  const theme = parseTheme(store.get(THEME_COOKIE)?.value);
  const collapsed = store.get(GUIDE_COOKIE)?.value === 'mini';

  return (
    <html
      lang="fr"
      className={`${roboto.variable} ${theme === 'dark' ? 'dark' : ''}`}
      // Le script ci-dessous peut ajouter la classe « dark » avant l'hydratation.
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a
          href="#contenu"
          className="sr-only z-50 rounded-full bg-accent px-4 py-2 font-medium text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>
        <Providers viewer={viewer}>
          <GuideProvider initialCollapsed={collapsed} channels={channels}>
            <Header viewer={viewer} theme={theme} />
            <div className="flex">
              <Sidebar />
              <main id="contenu" className="min-w-0 flex-1 pb-20 md:pb-10">
                {children}
              </main>
            </div>
          </GuideProvider>
          <MobileNav />
        </Providers>
      </body>
    </html>
  );
}
