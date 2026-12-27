import { keep, type Suite, term } from '../src/case.ts';

/** Brand, product and command names that must arrive unchanged, some of them ordinary English words. */
export const terms: Suite = {
  name: 'terms',
  title: 'Names that must not be translated',
  cases: [
    {
      id: 'wallets',
      source: 'Pay with Apple Pay or Google Pay.',
      why: 'Two product names that contain the word "pay".',
      checks: [keep('Apple Pay'), keep('Google Pay')],
    },
    {
      id: 'linear',
      source: 'Notion, Slack and Linear integrations are available on the Business plan.',
      why: '"Linear" and "Slack" are also English words that a model may translate.',
      checks: [keep('Notion'), keep('Slack'), keep('Linear')],
    },
    {
      id: 'stripe',
      source: 'Stripe processes all payments securely.',
      why: 'A brand that is also the word for a line of colour.',
      checks: [keep('Stripe')],
    },
    {
      id: 'github',
      source: 'Connect your GitHub account to import repositories.',
      why: 'A brand inside an instruction.',
      checks: [keep('GitHub')],
    },
    {
      id: 'command',
      source: 'Run npm install to update the CLI.',
      why: 'A command the user types; any change breaks it.',
      checks: [keep('npm install')],
    },
    {
      id: 'shortcut',
      source: 'Press Ctrl+K to open the command menu.',
      why: 'A keyboard shortcut must name the key as printed on it, which is Strg on a German keyboard.',
      checks: [
        term('shortcut', {
          de: ['Strg+K', 'Ctrl+K'],
          pl: ['Ctrl+K'],
          ja: ['Ctrl+K'],
          ar: ['Ctrl+K'],
          fr: ['Ctrl+K'],
          es: ['Ctrl+K'],
          zh: ['Ctrl+K'],
          ko: ['Ctrl+K'],
          hi: ['Ctrl+K'],
          ru: ['Ctrl+K'],
        }),
      ],
    },
    {
      id: 'plan-name',
      source: 'Upgrade to Pro to get unlimited projects.',
      why: 'A plan name that is also a common word.',
      checks: [keep('Pro')],
    },
    {
      id: 'domain',
      source: 'Visit docs.acme.dev for setup instructions.',
      why: 'An address the user types into a browser.',
      checks: [keep('docs.acme.dev')],
    },
  ],
};
