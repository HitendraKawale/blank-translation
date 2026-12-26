import { blankTranslation } from 'blank-translation';
import { aiSdk } from 'blank-translation/ai-sdk';

// Any AI SDK model works. This one uses the Vercel AI Gateway and needs AI_GATEWAY_API_KEY in .env.local.
export const bt = blankTranslation({
  sourceLocale: 'en',
  locales: ['en', 'pl', 'ja', 'ar'],
  model: aiSdk('anthropic/claude-haiku-5-5'),
  instructions: 'The app is a shared team inbox. Speak to the reader informally.',
});
