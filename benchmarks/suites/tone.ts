import { digits, type Suite } from '../src/case.ts';

/**
 * Text that speaks to the reader. German, French and Russian must choose a formal or an informal
 * "you", and an app should make the same choice everywhere. The report counts both forms over every
 * translated text of a language.
 */
export const tone: Suite = {
  name: 'tone',
  title: 'Tone and the form of "you"',
  cases: [
    {
      id: 'delete-account',
      source: 'Are you sure you want to delete your account? This cannot be undone.',
      why: 'A warning that must stay serious and clear.',
    },
    {
      id: 'welcome-back',
      source: 'Welcome back! Pick up where you left off.',
      why: 'An idiom; a literal translation sounds odd.',
    },
    {
      id: 'password-rule',
      source: 'Your password must contain at least 12 characters.',
      why: 'A rule with a number the user must meet.',
      checks: [digits],
    },
    {
      id: 'card-declined',
      source: "We couldn't charge your card. Please update your payment method.",
      why: 'A payment failure: polite, without blaming the user.',
    },
    {
      id: 'oops',
      source: 'Oops! Something went wrong. Try again in a few minutes.',
      why: 'An interjection that has no direct equivalent in most languages.',
    },
    {
      id: 'order-thanks',
      source: "Thanks for your order! We'll email you when it ships.",
      why: 'Casual English that must keep its warmth without slang.',
    },
  ],
};
