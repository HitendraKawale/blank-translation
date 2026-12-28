import { type Suite, term } from '../src/case.ts';

/**
 * One or two words whose meaning depends on where they appear. A sentence model never sees the
 * context, so the pairs here show how often the guess is wrong.
 */
export const labels: Suite = {
  name: 'labels',
  title: 'Short labels that need their context',
  cases: [
    {
      id: 'open-button',
      source: 'Open',
      context: 'Button that opens a file',
      why: 'A verb here. The same word is an adjective on a support ticket.',
      checks: [
        term('open (verb)', {
          de: ['Öffnen'],
          fr: ['Ouvrir'],
          es: ['Abrir'],
          pl: ['Otwórz'],
          ru: ['Открыть'],
          ja: ['開く'],
          zh: ['打开'],
          ko: ['열기'],
          ar: ['فتح', 'افتح'],
          hi: ['खोलें'],
        }),
      ],
    },
    {
      id: 'open-status',
      source: 'Open',
      context: 'Status of a support ticket that is not resolved yet',
      why: 'An adjective here: Offen, Ouvert, Abierto.',
      checks: [
        term(
          'open (state)',
          {
            de: ['Offen', 'Geöffnet'],
            fr: ['Ouvert', 'Ouverte'],
            es: ['Abierto', 'Abierta'],
            pl: ['Otwarte', 'Otwarty', 'Otwarta'],
            ru: ['Открыт', 'Открыто', 'Открытый', 'Открыта'],
            ja: ['未解決', 'オープン', '対応中'],
            zh: ['开放', '未解决', '待处理', '进行中'],
            ko: ['열림', '미해결', '진행 중', '오픈'],
          },
          { whole: true },
        ),
      ],
    },
    {
      id: 'book-action',
      source: 'Book',
      context: 'Button that reserves a hotel room',
      why: 'A verb meaning reserve.',
      checks: [
        term('book (reserve)', {
          de: ['Buchen'],
          fr: ['Réserver'],
          es: ['Reservar'],
          pl: ['Zarezerwuj'],
          ru: ['Забронировать', 'Бронировать'],
          ja: ['予約'],
          zh: ['预订', '预约'],
          ko: ['예약'],
          ar: ['احجز', 'حجز'],
          hi: ['बुक'],
        }),
      ],
    },
    {
      id: 'book-product',
      source: 'Book',
      context: 'Product category in a shop: printed books',
      why: 'A noun here.',
      checks: [
        term(
          'book (noun)',
          {
            de: ['Buch', 'Bücher'],
            fr: ['Livre', 'Livres'],
            es: ['Libro', 'Libros'],
            pl: ['Książka', 'Książki'],
            ru: ['Книга', 'Книги'],
            ja: ['本', '書籍'],
            zh: ['书', '图书'],
            ko: ['책', '도서'],
            ar: ['كتاب', 'كتب'],
            hi: ['किताब', 'किताबें', 'पुस्तक', 'पुस्तकें'],
          },
          { whole: true },
        ),
      ],
    },
    {
      id: 'order-sort',
      source: 'Order',
      context: 'Setting that chooses how a list is sorted',
      why: 'Order as sequence.',
      checks: [
        term('order (sequence)', {
          de: ['Reihenfolge', 'Sortierung'],
          fr: ['Ordre', 'Tri'],
          es: ['Orden'],
          pl: ['Kolejność'],
          ru: ['Порядок'],
          ja: ['順序', '並び順', '並べ替え', '順番'],
          zh: ['顺序', '排序'],
          ko: ['순서', '정렬'],
        }),
      ],
    },
    {
      id: 'order-purchase',
      source: 'Order',
      context: "Heading of a customer's purchase",
      why: 'Order as a purchase.',
      checks: [
        term('order (purchase)', {
          de: ['Bestellung', 'Auftrag'],
          fr: ['Commande'],
          es: ['Pedido'],
          pl: ['Zamówienie'],
          ru: ['Заказ'],
          ja: ['注文'],
          zh: ['订单'],
          ko: ['주문'],
          ar: ['طلب'],
          hi: ['ऑर्डर'],
        }),
      ],
    },
    {
      id: 'draft',
      source: 'Draft',
      context: 'Status of an email that is not sent yet',
      why: 'Also a verb, and a word for beer and for military service.',
      checks: [
        term('draft (unsent)', {
          de: ['Entwurf'],
          fr: ['Brouillon'],
          es: ['Borrador'],
          pl: ['Wersja robocza', 'Szkic'],
          ru: ['Черновик'],
          ja: ['下書き'],
          zh: ['草稿'],
          ko: ['임시 저장', '초안', '임시저장'],
          ar: ['مسودة'],
          hi: ['ड्राफ़्ट', 'ड्राफ्ट', 'मसौदा'],
        }),
      ],
    },
    {
      id: 'close',
      source: 'Close',
      context: 'Button that closes a dialog',
      why: 'A verb, not the adjective "near".',
      checks: [
        term('close (verb)', {
          de: ['Schließen'],
          fr: ['Fermer'],
          es: ['Cerrar'],
          pl: ['Zamknij'],
          ru: ['Закрыть'],
          ja: ['閉じる'],
          zh: ['关闭'],
          ko: ['닫기'],
          ar: ['إغلاق', 'أغلق'],
          hi: ['बंद'],
        }),
      ],
    },
    {
      id: 'charge',
      source: 'Charge',
      context: "Battery level of the user's device",
      why: 'Electrical charge, not a payment.',
      checks: [
        term('charge (battery)', {
          de: ['Ladung', 'Akku', 'Ladestand', 'Laden'],
          fr: ['Charge'],
          es: ['Carga'],
          pl: ['Naładowanie', 'Ładowanie', 'Bateria'],
          ru: ['Заряд'],
          ja: ['充電', 'バッテリー'],
          zh: ['电量', '充电'],
          ko: ['충전', '배터리'],
        }),
      ],
    },
  ],
};
