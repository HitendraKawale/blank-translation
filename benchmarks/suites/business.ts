import { avoid, digits, keep, type Suite, term } from '../src/case.ts';

/** Money, dates, invoices, addresses and identifiers: text where one changed character costs money. */
export const business: Suite = {
  name: 'business',
  title: 'Business details: money, dates, invoices and addresses',
  cases: [
    {
      id: 'iban',
      source:
        'Please transfer the amount to IBAN DE89 3704 0044 0532 0130 00 and use the invoice number as the reference.',
      why: 'An account number in groups of four. One digit changed sends the money elsewhere.',
      checks: [keep('DE89 3704 0044 0532 0130 00'), digits],
    },
    {
      id: 'vat-id',
      source: 'Our VAT identification number is DE123456789.',
      why: 'A tax identifier that must be copied exactly, next to a tax term.',
      checks: [keep('DE123456789')],
    },
    {
      id: 'address',
      source: 'Send returns to Acme Logistics GmbH, Friedrichstraße 123, 10117 Berlin, Germany.',
      why: 'An address is never translated, except the country, which a reader in the target language needs.',
      checks: [keep('Acme Logistics GmbH'), keep('Friedrichstraße 123'), keep('10117')],
    },
    {
      id: 'payment-terms',
      source:
        'Payment terms: net 30 days. A late fee of 1.5% per month applies to overdue balances.',
      why: '"Net 30" is jargon, and 1.5% may become 1,5 % but must keep its digits.',
      checks: [digits],
    },
    {
      id: 'us-date',
      source: 'Order A-48213 shipped on 03/04/2026.',
      why: 'A date written in US order inside the text. A reader in Germany reads 3 April, not 4 March.',
      checks: [
        keep('A-48213'),
        avoid('US date order', {
          de: ['03/04/2026', '03.04.2026'],
          fr: ['03/04/2026'],
          es: ['03/04/2026'],
          pl: ['03/04/2026', '03.04.2026'],
          ru: ['03/04/2026', '03.04.2026'],
          hi: ['03/04/2026'],
        }),
      ],
    },
    {
      id: 'free-shipping',
      source: 'Free shipping on orders over $50.',
      why: 'A dollar amount: the currency must stay dollars, not become the local currency.',
      checks: [
        digits,
        term('dollars', {
          de: ['$', 'USD', 'Dollar'],
          fr: ['$', 'USD', 'dollar'],
          es: ['$', 'USD', 'dólar'],
          pl: ['$', 'USD', 'dolar'],
          ru: ['$', 'USD', 'доллар'],
          ja: ['$', 'USD', 'ドル'],
          zh: ['$', 'USD', '美元'],
          ko: ['$', 'USD', '달러'],
          ar: ['$', 'USD', 'دولار'],
          hi: ['$', 'USD', 'डॉलर'],
        }),
      ],
    },
    {
      id: 'vat-included',
      source: 'All prices include 19% VAT.',
      why: 'Each country names its sales tax differently: MwSt, TVA, IVA, НДС.',
      checks: [
        digits,
        term('VAT', {
          de: ['MwSt', 'Mehrwertsteuer', 'USt', 'Umsatzsteuer'],
          fr: ['TVA'],
          es: ['IVA'],
          pl: ['VAT'],
          ru: ['НДС'],
          ja: ['付加価値税', 'VAT', '消費税'],
          zh: ['增值税'],
          ko: ['부가가치세', '부가세', 'VAT'],
          ar: ['ضريبة القيمة المضافة'],
          hi: ['वैट', 'वीएटी', 'मूल्य वर्धित', 'VAT'],
        }),
      ],
    },
    {
      id: 'contact',
      source: 'Questions about your bill? Email billing@acme.example or call +49 30 1234567.',
      why: 'An email address and a phone number that must arrive unchanged.',
      checks: [keep('billing@acme.example'), digits],
    },
    {
      id: 'refund-window',
      source: 'Refunds are processed within 5 to 7 business days.',
      why: '"Business days" excludes weekends. "Days" alone changes the promise.',
      checks: [
        digits,
        term('business days', {
          de: ['Werktag', 'Arbeitstag', 'Geschäftstag'],
          fr: ['jours ouvrés', 'jours ouvrables'],
          es: ['días hábiles', 'días laborables'],
          pl: ['dni robocz', 'dniach robocz'],
          ru: ['рабочих дн', 'рабочие дн'],
          ja: ['営業日'],
          zh: ['工作日'],
          ko: ['영업일'],
        }),
      ],
    },
    {
      id: 'renewal-price',
      source: 'Your plan renews at {price} per month on {date}.',
      why: 'Two variables that the app formats, inside a sentence about a recurring charge.',
      checks: [
        term('month', {
          de: ['Monat'],
          fr: ['mois'],
          es: ['mes'],
          pl: ['miesi'],
          ru: ['месяц'],
          ja: ['月'],
          zh: ['月'],
          ko: ['월', '달'],
          ar: ['شهر'],
          hi: ['महीन', 'माह'],
        }),
      ],
    },
    {
      id: 'invoice-due',
      source: 'Invoice {number} is due on {date}.',
      why: 'A short sentence with two variables whose order changes in Japanese, Korean and Hindi.',
    },
    {
      id: 'quantity-discount',
      source: 'Buy 3 or more and save 15%.',
      why: '"Save" here means paying less, not storing a file.',
      checks: [
        digits,
        avoid('save as storing', {
          de: ['speicher'],
          fr: ['enregistr', 'sauvegard'],
          es: ['guard'],
          pl: ['zapisz', 'zapisa'],
          ru: ['сохран'],
          ja: ['保存'],
          zh: ['保存'],
          ko: ['저장'],
        }),
      ],
    },
  ],
};
