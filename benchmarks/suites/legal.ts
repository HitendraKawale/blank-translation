import { digits, keep, type Suite, term } from '../src/case.ts';

const consent = term('consent', {
  de: ['Einwilligung', 'Zustimmung'],
  fr: ['consentement'],
  es: ['consentimiento'],
  pl: ['zgod'],
  ru: ['согласи'],
  ja: ['同意'],
  zh: ['同意'],
  ko: ['동의'],
  ar: ['موافق'],
  hi: ['सहमति'],
});

const gdpr = term('GDPR', {
  de: ['DSGVO', 'DS-GVO', 'Datenschutz-Grundverordnung'],
  fr: ['RGPD', 'règlement général sur la protection des données'],
  es: ['RGPD', 'Reglamento General de Protección de Datos'],
  pl: ['RODO'],
  ru: ['GDPR', 'Общего регламента по защите данных', 'Общий регламент по защите данных'],
  ja: ['GDPR', '一般データ保護規則'],
  zh: ['GDPR', '通用数据保护条例'],
  ko: ['GDPR', '일반 데이터 보호 규정', '일반개인정보보호규정'],
});

/** The text a user agrees to: terms, privacy notices, consent and EU consumer rights. */
export const legal: Suite = {
  name: 'legal',
  title: 'Legal: terms, privacy and consent',
  cases: [
    {
      id: 'accept-terms',
      source:
        'By creating an account, you agree to our Terms of Service and acknowledge our Privacy Policy.',
      why: 'Two named documents, each with an established name in every legal system.',
      checks: [
        term('terms', {
          de: ['Nutzungsbedingungen', 'Geschäftsbedingungen', 'AGB'],
          fr: ['conditions'],
          es: ['términos', 'condiciones'],
          pl: ['warunk', 'regulamin'],
          ru: ['услови', 'соглашени'],
          ja: ['利用規約'],
          zh: ['条款'],
          ko: ['약관'],
          ar: ['شروط'],
          hi: ['शर्त', 'नियम'],
        }),
        term('privacy', {
          de: ['Datenschutz'],
          fr: ['confidentialité', 'données personnelles'],
          es: ['privacidad'],
          pl: ['prywatności'],
          ru: ['конфиденциальност'],
          ja: ['プライバシー', '個人情報'],
          zh: ['隐私'],
          ko: ['개인정보'],
          ar: ['الخصوصية'],
          hi: ['गोपनीयता'],
        }),
      ],
    },
    {
      id: 'withdraw-consent',
      source:
        'You may withdraw your consent at any time. Withdrawal does not affect the lawfulness of processing carried out before the withdrawal.',
      why: 'GDPR Article 7(3) wording, where "lawfulness" has one legal term in each language.',
      checks: [
        consent,
        term('lawfulness', {
          de: ['Rechtmäßigkeit'],
          fr: ['licéité', 'légalité'],
          es: ['licitud', 'legalidad'],
          pl: ['zgodnoś', 'legalnoś'],
          ru: ['законност', 'правомерност'],
        }),
      ],
    },
    {
      id: 'legal-basis',
      source:
        'We process your personal data under Article 6(1)(b) GDPR to perform our contract with you.',
      why: 'A citation whose numbers must survive, and an acronym that changes per language.',
      checks: [digits, gdpr],
    },
    {
      id: 'termination',
      source: "Either party may terminate this Agreement with 30 days' written notice.",
      why: '"Terminate" a contract is a specific act, not "end" or "stop", and 30 must stay 30.',
      checks: [
        digits,
        term('terminate', {
          de: ['kündig', 'Kündigung'],
          fr: ['résili'],
          es: ['rescindir', 'resolver', 'rescisión', 'terminar', 'dar por terminado'],
          pl: ['wypowiedz', 'rozwiąza'],
          ru: ['расторгн', 'расторжени', 'прекрат'],
          ja: ['解約', '解除', '終了'],
          zh: ['终止', '解除'],
          ko: ['해지', '종료'],
          ar: ['إنهاء', 'فسخ'],
          hi: ['समाप्त'],
        }),
      ],
    },
    {
      id: 'liability-cap',
      source:
        'To the maximum extent permitted by law, our total liability shall not exceed the amount you paid in the twelve months preceding the claim.',
      why: 'A long clause with "shall", a limit and a time period in one sentence.',
      checks: [
        term('liability', {
          de: ['Haftung'],
          fr: ['responsabilité'],
          es: ['responsabilidad'],
          pl: ['odpowiedzialno'],
          ru: ['ответственност'],
          ja: ['責任'],
          zh: ['责任'],
          ko: ['책임'],
          ar: ['مسؤولي', 'المسؤولية'],
          hi: ['दायित्व', 'देयता', 'जिम्मेदारी', 'ज़िम्मेदारी'],
        }),
      ],
    },
    {
      id: 'governing-law',
      source:
        'This Agreement is governed by the laws of the Federal Republic of Germany. The courts of Berlin have exclusive jurisdiction.',
      why: 'A country and a city with their own names in each language, in a choice-of-law clause.',
      checks: [
        term('Berlin', {
          de: ['Berlin'],
          fr: ['Berlin'],
          es: ['Berlín'],
          pl: ['Berlin'],
          ru: ['Берлин'],
          ja: ['ベルリン'],
          zh: ['柏林'],
          ko: ['베를린'],
          ar: ['برلين'],
          hi: ['बर्लिन'],
        }),
        term('Germany', {
          de: ['Deutschland'],
          fr: ['Allemagne'],
          es: ['Alemania'],
          pl: ['Niemiec'],
          ru: ['Германи'],
          ja: ['ドイツ'],
          zh: ['德国', '德意志'],
          ko: ['독일'],
          ar: ['ألمانيا'],
          hi: ['जर्मनी'],
        }),
      ],
    },
    {
      id: 'severability',
      source:
        'If any provision of these Terms is held to be invalid, the remaining provisions remain in full force and effect.',
      why: 'A fixed formula of contract law. A literal translation of "full force and effect" reads wrong.',
      checks: [
        term('invalid', {
          de: ['unwirksam', 'ungültig', 'nichtig'],
          fr: ['nul', 'invalide'],
          es: ['nul', 'inválid'],
          pl: ['nieważn'],
          ru: ['недействительн'],
        }),
      ],
    },
    {
      id: 'complaint',
      source: 'You have the right to lodge a complaint with a supervisory authority.',
      why: 'GDPR names the regulator "supervisory authority". Each language has its fixed term.',
      checks: [
        term('supervisory authority', {
          de: ['Aufsichtsbehörde'],
          fr: ['autorité de contrôle'],
          es: ['autoridad de control'],
          pl: ['organ nadzorcz'],
          ru: ['надзорн'],
          ja: ['監督機関', '監督当局'],
          zh: ['监管机构', '监督机构'],
          ko: ['감독기관', '감독 기관', '감독당국', '감독 당국'],
        }),
      ],
    },
    {
      id: 'payment-obligation',
      source: 'The Customer shall pay all invoices within 14 days of receipt.',
      why: '"Shall" states a duty, not a future event, and the deadline must stay 14 days.',
      checks: [
        digits,
        term('invoice', {
          de: ['Rechnung'],
          fr: ['facture'],
          es: ['factura'],
          pl: ['faktur'],
          ru: ['счет', 'счёт'],
          ja: ['請求書'],
          zh: ['发票', '账单'],
          ko: ['청구서', '송장', '인보이스'],
          ar: ['فاتور', 'فواتير'],
          hi: ['चालान', 'बिल', 'इनवॉइस'],
        }),
      ],
    },
    {
      id: 'right-of-withdrawal',
      source:
        'You have the right to withdraw from this contract within fourteen days without giving any reason.',
      why: 'The EU consumer right of withdrawal has a set name: Widerruf, rétractation, desistimiento.',
      checks: [
        term('withdrawal', {
          de: ['widerruf', 'zurückzutreten', 'Rücktritt'],
          fr: ['rétract'],
          es: ['desisti'],
          pl: ['odstąpi'],
        }),
      ],
    },
    {
      id: 'consent-checkbox',
      source: 'I have read the <x0>Privacy Policy</x0> and consent to the processing of my data.',
      why: 'A link inside a consent sentence: the link must cover the same words after translation.',
      checks: [consent],
    },
    {
      id: 'company-register',
      source:
        'Acme GmbH is registered with the Local Court of Berlin-Charlottenburg under HRB 123456 B.',
      why: 'A company name and a register number that must not change, inside a legal notice.',
      checks: [keep('Acme GmbH'), keep('HRB 123456 B')],
    },
  ],
};
