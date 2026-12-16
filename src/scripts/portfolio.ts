const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const low = (s: unknown) => String(s ?? '').trim().toLowerCase();

/* ---------- 1. Filter Chip ---------- */
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  const chip = target?.closest<HTMLButtonElement>('.chip');
  if (!chip) return;
  const block = chip.closest('.sheet-block');
  if (!block) return;

  $$<HTMLButtonElement>('.chip', block).forEach((c) => {
    const on = c === chip;
    c.dataset.active = on ? 'true' : 'false';
    c.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  const value = chip.dataset.chip || '';
  let shown = 0;
  $$<HTMLElement>('[data-filter-value]', block).forEach((el) => {
    const ok = !value || el.dataset.filterValue === value;
    el.hidden = !ok;
    if (ok) shown++;
  });

  const empty = $<HTMLElement>('.empty', block);
  if (empty) empty.hidden = shown > 0;
});

/* ---------- 2. Lightbox ---------- */
const lb = $<HTMLDialogElement>('#lightbox');
const lbImg = $<HTMLImageElement>('#lb-img');
let items: HTMLElement[] = [];
let idx = 0;

const showItem = () => {
  const t = items[idx];
  if (!t || !lb || !lbImg) return;
  lbImg.src = t.dataset.full || '';
  lbImg.alt = t.dataset.title || '';
  const titleEl = $('#lb-title');
  const metaEl = $('#lb-meta');
  const descEl = $('#lb-desc');
  const countEl = $('#lb-count');
  const prevBtn = $<HTMLButtonElement>('#lb-prev');
  const nextBtn = $<HTMLButtonElement>('#lb-next');

  if (titleEl) titleEl.textContent = t.dataset.title || '';
  if (metaEl) metaEl.textContent = t.dataset.meta || '';
  if (descEl) descEl.textContent = t.dataset.desc || '';
  if (countEl) countEl.textContent = items.length > 1 ? `${idx + 1} dari ${items.length}` : '';

  const many = items.length > 1;
  if (prevBtn) prevBtn.hidden = !many;
  if (nextBtn) nextBtn.hidden = !many;
};

const step = (d: number) => {
  if (items.length < 2) return;
  idx = (idx + d + items.length) % items.length;
  showItem();
};

if (lb && lbImg) {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const tile = target?.closest<HTMLElement>('.tile');
    if (!tile) return;
    if (typeof lb.showModal !== 'function') {
      if (tile.dataset.full) window.open(tile.dataset.full, '_blank', 'noopener,noreferrer');
      return;
    }
    const block = tile.closest('.sheet-block') || document;
    items = $$<HTMLElement>('.tile', block).filter((t) => !t.hidden);
    idx = Math.max(0, items.indexOf(tile));
    showItem();
    lb.showModal();
    document.body.style.overflow = 'hidden';
  });

  $('#lb-close')?.addEventListener('click', () => lb.close());
  $('#lb-prev')?.addEventListener('click', () => step(-1));
  $('#lb-next')?.addEventListener('click', () => step(1));
  lb.addEventListener('click', (e) => {
    if (e.target === lb) lb.close();
  });
  lb.addEventListener('close', () => {
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
  });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  let x0: number | null = null;
  const stage = $('#lb-stage');
  stage?.addEventListener('touchstart', (e) => {
    x0 = e.changedTouches[0]?.clientX ?? null;
  }, { passive: true });
  stage?.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const endX = e.changedTouches[0]?.clientX ?? x0;
    const dx = endX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}

/* ---------- 3. Video Lazy Embed ---------- */
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  const btn = target?.closest<HTMLButtonElement>('.video-thumb');
  if (!btn) return;
  const id = btn.dataset.videoId || '';
  if (!/^[\w-]{6,20}$/.test(id)) return;

  const iframe = document.createElement('iframe');
  iframe.className = 'absolute inset-0 w-full h-full border-0';
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  iframe.title = btn.getAttribute('aria-label') || 'Video';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  btn.replaceWith(iframe);
});
