import { defineConfig } from 'vite';

const previewHost = '65d92aa660e4819181e529432ebe06b9--3000--preview.chatgpt.site';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/SkyGyimes/' : '/',
  server: { allowedHosts: [previewHost] },
  preview: { allowedHosts: [previewHost] },
}));
