import { digits, keep, type Suite, term } from '../src/case.ts';

/**
 * Codes, file names and Latin text inside another script. In Arabic the direction changes around
 * them; in every language they must arrive unchanged.
 */
export const embedded: Suite = {
  name: 'embedded',
  title: 'Codes and Latin text inside other scripts',
  cases: [
    {
      id: 'version',
      source: 'Version 2.4.1 is now available for iOS and Android.',
      why: 'A version number whose dots must not become decimal commas.',
      checks: [digits, keep('2.4.1')],
    },
    {
      id: 'file-and-email',
      source: 'Send the file report_2026.pdf to finance@acme.example.',
      why: 'A file name and an email address inside a right-to-left sentence.',
      checks: [keep('report_2026.pdf'), keep('finance@acme.example')],
    },
    {
      id: 'one-time-code',
      source: 'Your code is 482913. It expires in 10 minutes.',
      why: 'A sign-in code that the user types back.',
      checks: [keep('482913'), digits],
    },
    {
      id: 'api-key',
      source: 'Use the API key that starts with sk_live_.',
      why: 'A prefix with underscores that a model may "fix".',
      checks: [keep('sk_live_')],
    },
    {
      id: 'temperature',
      source: 'It is 21°C in Dubai today.',
      why: 'A unit and a place name that has its own spelling in each script.',
      checks: [
        digits,
        term('Dubai', {
          de: ['Dubai'],
          fr: ['Dubaï', 'Dubai'],
          es: ['Dubái', 'Dubai'],
          pl: ['Dubaj'],
          ru: ['Дубай', 'Дубае'],
          ja: ['ドバイ'],
          zh: ['迪拜'],
          ko: ['두바이'],
          ar: ['دبي'],
          hi: ['दुबई'],
        }),
      ],
    },
    {
      id: 'mixed-quote',
      source: 'Search results for "wireless headphones" in Electronics.',
      why: 'A quoted search term the user typed, which must not be translated.',
      checks: [keep('wireless headphones')],
    },
  ],
};
