import react from '@vitejs/plugin-react';
import { blankTranslation } from 'blank-translation/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [blankTranslation(), react()] });
