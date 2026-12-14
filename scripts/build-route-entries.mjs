import { mkdir, readFile, writeFile } from 'node:fs/promises';

// Pages serves directory index files with HTTP 200. Keep 404.html only as
// the existing fallback for unknown URLs, not as the entry for known routes.
const root = new URL('../dist/', import.meta.url);
const template = await readFile(new URL('index.html', root), 'utf8');
const sitemap = await readFile(new URL('sitemap.xml', root), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
if (!urls.length) throw new Error('No routes found in sitemap');

for (const url of urls) {
  if (url.origin !== 'https://vyshakbellur.github.io' || !/^\/(?:[a-z-]+\/)?$/.test(url.pathname)) {
    throw new Error(`Unexpected sitemap route: ${url}`);
  }
  const html = template
    .replace(/(<link rel="canonical" href=")[^"]+("\s*\/?>)/, `$1${url.href}$2`)
    .replace(/(<meta property="og:url" content=")[^"]+("\s*\/?>)/, `$1${url.href}$2`);
  const directory = new URL(`.${url.pathname}`, root);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), html);
}
await writeFile(new URL('404.html', root), template);
console.log(`Generated ${urls.length} route entry documents from sitemap.xml`);
