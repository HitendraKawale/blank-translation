import { type Suite, term } from '../src/case.ts';

/**
 * Counts and gender. Polish and Russian need three or four plural forms and Arabic six, so the
 * library asks for one sentence per form, each with a sample number.
 */
export const plurals: Suite = {
  name: 'plurals',
  title: 'Plurals, ordinals and gender',
  cases: [
    {
      id: 'files-deleted',
      source: '{count, plural, one {# file was deleted} other {# files were deleted}}',
      why: 'Polish has one, few, many and other; the verb agrees with the count in each.',
      checks: [
        term('file', {
          de: ['Datei'],
          fr: ['fichier'],
          es: ['archivo'],
          pl: ['plik'],
          ru: ['файл'],
          ja: ['ファイル'],
          zh: ['文件'],
          ko: ['파일'],
          ar: ['ملف'],
          hi: ['फ़ाइल', 'फाइल'],
        }),
      ],
    },
    {
      id: 'trial-days',
      source: '{count, plural, one {# day left in your trial} other {# days left in your trial}}',
      why: 'A countdown that every user of a trial sees, with the count inside the phrase.',
      checks: [
        term('day', {
          de: ['Tag'],
          fr: ['jour'],
          es: ['día'],
          pl: ['dzie', 'dni'],
          ru: ['дн', 'день'],
          ja: ['日'],
          zh: ['天'],
          ko: ['일'],
          ar: ['يوم', 'أيام'],
          hi: ['दिन'],
        }),
      ],
    },
    {
      id: 'zero-case',
      source:
        '{count, plural, =0 {No unread messages} one {# unread message} other {# unread messages}}',
      why: 'An exact case for zero next to the plural forms.',
    },
    {
      id: 'photos-added',
      source: '{name} added {count, plural, one {# photo} other {# photos}} to {album}.',
      why: 'A plural between two names; the word order changes in most languages.',
      checks: [
        term('photo', {
          de: ['Foto', 'Bild'],
          fr: ['photo'],
          es: ['foto'],
          pl: ['zdj'],
          ru: ['фото', 'фотографи', 'снимк', 'снимок'],
          ja: ['写真'],
          zh: ['照片'],
          ko: ['사진'],
          ar: ['صور'],
          hi: ['फ़ोटो', 'फोटो', 'तस्वीर'],
        }),
      ],
    },
    {
      id: 'gender-reply',
      source:
        '{gender, select, female {She replied to your comment} male {He replied to your comment} other {They replied to your comment}}',
      why: 'Gender changes the verb in Polish, Russian, Arabic and Hindi, not only the pronoun.',
      checks: [
        term('comment', {
          de: ['Kommentar'],
          fr: ['commentaire'],
          es: ['comentario'],
          pl: ['komentarz'],
          ru: ['комментари'],
          ja: ['コメント'],
          zh: ['评论'],
          ko: ['댓글', '코멘트'],
          ar: ['تعليق'],
          hi: ['टिप्पणी', 'कमेंट'],
        }),
      ],
    },
    {
      id: 'seats-left',
      source: 'You have {count, plural, one {# seat} other {# seats}} left on the {plan} plan.',
      why: 'A plural noun in the middle of a sentence, with a plan name after it.',
    },
    {
      id: 'ordinal',
      source:
        'You finished in {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}} place.',
      why: 'English ordinal suffixes do not exist in most languages; the forms must change, not copy.',
    },
    {
      id: 'nested',
      source:
        '{hosts, plural, one {# host} other {# hosts}} invited {guests, plural, one {# guest} other {# guests}}.',
      why: 'Two plurals in one sentence multiply the forms to translate.',
    },
  ],
};
