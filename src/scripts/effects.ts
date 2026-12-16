const tenang = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Sorot cahaya pada kartu ---------- */
document.addEventListener(
  'pointermove',
  (e) => {
    const card = (e.target as Element | null)?.closest<HTMLElement>('.card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - box.left}px`);
    card.style.setProperty('--my', `${e.clientY - box.top}px`);
  },
  { passive: true }
);

/* ---------- 2. Angka statistik menghitung naik ---------- */
const angka = Array.from(document.querySelectorAll<HTMLElement>('.stats strong'));

if (!tenang && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      const target = Number(el.textContent);
      io.unobserve(el);
      if (!target) continue;
      const mulai = performance.now();
      const langkah = (now: number) => {
        const p = Math.min(1, (now - mulai) / 900);
        el.textContent = String(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    }
  });
  angka.forEach((el) => io.observe(el));
}

export {};
