const input = document.getElementById('article-search') as HTMLInputElement | null;
const grid = document.getElementById('post-grid');

if (input && grid) {
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('.post-card'));
  const status = document.getElementById('search-status');
  const empty = document.getElementById('empty-state');
  const clear = document.getElementById('clear-search');

  const filterPosts = () => {
    const query = input.value.trim().toLocaleLowerCase('id');
    let shown = 0;

    cards.forEach((card) => {
      const haystack = card.dataset.search || '';
      const match = !query || haystack.includes(query);
      card.hidden = !match;
      if (match) shown++;
    });

    if (status) status.textContent = query ? `${shown} artikel ditemukan` : '';
    if (empty) empty.hidden = shown !== 0;
    if (clear) clear.hidden = !query;
  };

  input.addEventListener('input', filterPosts);
  clear?.addEventListener('click', () => {
    input.value = '';
    filterPosts();
    input.focus();
  });
}
