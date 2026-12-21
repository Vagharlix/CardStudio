// Téléchargements depuis mtgcardbuilder.com, partagés par les scripts d'import
// (import-site-frames.mjs, import-site-custom-frames.mjs).

export const SITE = 'https://mtgcardbuilder.com';

// contenu d'une adresse du site ; null si elle n'existe pas (404) ou est
// refusée (403) ; quatre essais espacés pour les erreurs passagères
export async function get(url, attempt = 1) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (card-studio import)' } });
    if (res.status === 404 || res.status === 403) return null;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return Buffer.from(await res.arrayBuffer());
  } catch (e) {
    if (attempt >= 4) throw new Error(url + ': ' + e.message, { cause: e });
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    return get(url, attempt + 1);
  }
}

// applique fn à chaque élément, au plus size à la fois
export async function pool(items, size, fn) {
  const queue = items.slice();
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}
