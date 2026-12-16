import type { APIRoute } from 'astro';
import { SITE, STYLE } from '../site.config';
import { withBase } from '../utils/url';

export const GET: APIRoute = () => {
  const manifest = {
    name: SITE.title,
    short_name: SITE.title,
    description: SITE.description,
    lang: SITE.lang,
    start_url: withBase('/'),
    scope: withBase('/'),
    display: 'standalone',
    background_color: STYLE === 'aurora' ? '#030014' : '#101411',
    theme_color: STYLE === 'aurora' ? '#030014' : '#2b6a4f',
    icons: [
      { src: withBase('images/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: withBase('images/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
