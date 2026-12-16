export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

export function sanitizeUrl(raw: string | undefined | null): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript):/i.test(s)) return '';
  if (/^https?:\/\//i.test(s) || /^mailto:[^\s]+$/i.test(s) || (s.startsWith('/') && !s.startsWith('//'))) {
    return s;
  }
  return '';
}

export function resolveImgSrc(raw: string | undefined | null): string {
  const s = String(raw ?? '').trim();
  if (!s) return withBase('images/post-default.svg');
  if (/^(javascript|data|vbscript):/i.test(s)) return withBase('images/post-default.svg');

  const driveMatch =
    s.match(/drive\.google\.com\/file\/d\/([\w-]+)/) ||
    s.match(/drive\.google\.com\/open\?id=([\w-]+)/);
  if (driveMatch) {
    return `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w1200`;
  }

  if (/^https?:\/\//i.test(s)) return s;

  // Normalisasi path lama Jekyll ('assets/images/...') ke struktur public/ Astro ('images/...')
  const normalized = s.replace(/^\/+/, '').replace(/^assets\/images\//, 'images/');
  return withBase(normalized);
}

export function extractYoutubeId(raw: string | undefined | null): string {
  const value = String(raw ?? '').trim();
  if (/^[\w-]{6,20}$/.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0]?.match(/^[\w-]{6,20}$/)?.[0] ?? '';
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtube-nocookie.com') return '';
    const id = url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed)\/([\w-]{6,20})/)?.[1] || '';
    return /^[\w-]{6,20}$/.test(id) ? id : '';
  } catch {
    return '';
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
