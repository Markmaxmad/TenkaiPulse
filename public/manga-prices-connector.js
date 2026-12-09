document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch(`./mangas.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;

    const data = await res.json();
    const catalog = data.mangas || {};
    window.__TENKAI_MANGAS_PRICES__ = data;

    const formatPrice = (amount, currency) => {
      if (typeof amount !== 'number' || Number.isNaN(amount)) return 'No disponible';
      try {
        return new Intl.NumberFormat('es-MX', {
          style: 'currency',
          currency: currency || 'MXN',
          maximumFractionDigits: 2,
        }).format(amount);
      } catch {
        return `$${amount.toFixed(2)} ${currency || ''}`.trim();
      }
    };

    document.querySelectorAll('[data-isbn]').forEach((card) => {
      const isbn = card.getAttribute('data-isbn')?.trim();
      const manga = isbn ? catalog[isbn] : null;
      if (!manga || !manga.tiendas) return;

      ['amazon', 'mercadolibre', 'buscalibre'].forEach((storeKey) => {
        const storeEl = card.querySelector(`[data-store="${storeKey}"]`);
        const storeData = manga.tiendas[storeKey];
        if (!storeEl || !storeData) return;

        const linkEl = storeEl.tagName === 'A' ? storeEl : storeEl.querySelector('a');
        if (linkEl) {
          if (storeData.url) {
            linkEl.setAttribute('href', storeData.url);
            linkEl.setAttribute('target', '_blank');
            linkEl.setAttribute('rel', 'noopener noreferrer');
            linkEl.removeAttribute('aria-disabled');
          } else {
            linkEl.removeAttribute('href');
            linkEl.setAttribute('aria-disabled', 'true');
          }
        }

        const priceEl = storeEl.querySelector('[data-price]') || storeEl;
        if (storeData.disponible && typeof storeData.precio === 'number') {
          priceEl.textContent = formatPrice(storeData.precio, storeData.moneda);
        } else if (storeEl.querySelector('[data-price]')) {
          priceEl.textContent = 'Sin stock';
        }
      });
    });
  } catch (err) {
    console.error('Error cargando mangas.json:', err);
  }
});
