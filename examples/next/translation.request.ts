import { defineRequest } from 'blank-translation/server';
import { locale } from 'next/root-params';
import { locales } from './locales';

export default defineRequest({ locales, locale });
