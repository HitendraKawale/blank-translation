import { withBlankTranslation } from 'blank-translation/next';

export default withBlankTranslation({
  redirects: () => [{ source: '/', destination: '/en', permanent: false }],
});
