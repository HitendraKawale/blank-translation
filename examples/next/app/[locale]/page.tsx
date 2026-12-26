import { T } from 'blank-translation/react';
import Link from 'next/link';
import { locale } from 'next/root-params';
import { locales } from '../../locales';
import { Inbox } from './inbox';

const NAMES: Record<string, string> = { en: 'English', pl: 'Polski', ja: '日本語', ar: 'العربية' };

export default async function Page() {
  const user = { name: 'Ada' };
  return (
    <main>
      <nav>
        {locales.locales.map((locale) => (
          <Link key={locale} href={`/${locale}`} lang={locale}>
            {NAMES[locale]}
          </Link>
        ))}
      </nav>
      <h1>
        <T>
          Good morning, <em>{user.name}</em>
        </T>
      </h1>
      <p id="server">
        <T>
          New here? Read <a href="#guide">the guide</a> before you{' '}
          <a href="#invite">invite your team</a>.
        </T>
      </p>
      <Inbox />
      <p>
        <Link href={`/${await locale()}/settings`}>
          <T>Settings</T>
        </Link>
      </p>
    </main>
  );
}
