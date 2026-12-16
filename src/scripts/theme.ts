const root = document.documentElement;

/* ---------- 1. Tema Terang / Gelap ---------- */
const toggle = document.getElementById('theme-toggle');

/* Sinkronkan warna bilah browser (Android/iOS) dan tema komentar Giscus */
const syncExternalTheme = (dark: boolean) => {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.removeAttribute('media');
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    m.content = bg || (dark ? '#101411' : '#f8faf6');
  });
  const frame = document.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
  frame?.contentWindow?.postMessage(
    { giscus: { setConfig: { theme: dark ? 'dark' : 'light' } } },
    'https://giscus.app'
  );
};
const syncThemeLabel = () => {
  if (!toggle) return;
  const dark = root.dataset.theme === 'dark';
  toggle.setAttribute('aria-label', dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
};

if (toggle) {
  syncThemeLabel();
  toggle.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    if (dark) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    try {
      localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light');
    } catch {
      // Abaikan jika storage diblokir
    }
    syncThemeLabel();
    syncExternalTheme(dark);
  });
}

/* ---------- 2. Menu Samping (Ponsel) ---------- */
const menuBtn = document.getElementById('menu-btn');
const drawer = document.getElementById('drawer');
const scrim = document.getElementById('scrim');
const closeBtn = document.getElementById('drawer-close');

if (menuBtn && drawer && scrim) {
  const setOpen = (open: boolean) => {
    drawer.dataset.open = open ? 'true' : 'false';
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    scrim.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';

    if (open) {
      const firstLink = drawer.querySelector<HTMLAnchorElement>('nav a');
      firstLink?.focus();
    } else if (document.activeElement && drawer.contains(document.activeElement)) {
      menuBtn.focus();
    }
  };

  menuBtn.addEventListener('click', () => setOpen(true));
  scrim.addEventListener('click', () => setOpen(false));
  closeBtn?.addEventListener('click', () => setOpen(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.dataset.open === 'true') setOpen(false);
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}
