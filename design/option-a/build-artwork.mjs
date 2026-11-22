import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const reads = (path, encoding) => readFile(resolve(root, path), encoding);
const writes = (path, content) => writeFile(resolve(root, path), content);
const familyArt = {
  'lithium-salts': 'lithium', 'battery-solvents': 'solvents',
  'electrolyte-additives': 'additives', 'next-generation-salts': 'sodium',
  'solid-state-electrolytes': 'solid', 'mxene-materials': 'mxene',
  'custom-formulations': 'custom', 'active-materials': 'active',
  'functional-coatings': 'coatings'
};
const sectionFigures = new Map([
  ['knowledge.html', 2],
  ['applications.html', 4],
]);
const retiredArticlePlacements = [
  'knowledge/lifsi-lithium-metal-batteries.html',
  'knowledge/battery-materials-optimization-chemistry-cell-performance.html',
  'knowledge/coin-cell-to-pouch-cell-battery-material-validation.html',
];
const formulations = 'products/custom-electrolyte-formulations.html';
const catalogPage = 'products.html';
const catalogCss = 'assets/css/winigen-catalog-artwork.css';
const catalogJs = 'assets/js/winigen-catalog-artwork.js';
const css = 'assets/css/winigen-artwork-corrected.css';
const js = 'assets/js/winigen-artwork-corrected.js';
const homeCss = 'assets/css/winigen-home-artwork.css';
const formulationsCss = 'assets/css/winigen-formulations-art.css';
const proofPages = [
  'index.html', 'knowledge.html', 'applications.html', 'products.html',
  'products/lithium-bis-fluorosulfonyl-imide-lifsi.html',
  'products/ti3c2tx-mxene-multilayer-powder.html',
  'products/custom-electrolyte-formulations.html'
];
const legacyLandingPages = {
  'products/alumina-functional-coating-materials.html': 'coatings',
  'products/mesoporous-alumina-materials.html': 'coatings',
  'products/wbm-s10-boehmite-ceramic-coating-slurry.html': 'coatings'
};
const directory = 'assets/images/ambient-art';
const manifestPath = 'cloudflare-site/public-assets.txt';
const marker = name => new RegExp(`<!-- winigen-art:${name} -->[\\s\\S]*?<!-- /winigen-art:${name} -->`, 'g');
const block = (name, content) => `<!-- winigen-art:${name} -->${content}<!-- /winigen-art:${name} -->`;
async function url(path) {
  const hash = createHash('sha256').update(await reads(path)).digest('hex').slice(0, 12);
  return `/${path}?v=${hash}`;
}
function insert(html, match, replacement, path) {
  if (!match.test(html)) throw new Error(`Artwork insertion point missing in ${path}: ${match}`);
  return html.replace(match, replacement);
}

async function artworkContext() {
  const catalog = JSON.parse(await reads('catalog/products.source.json', 'utf8'));
  const placements = new Map([['products.html', 'materials'], ...Object.entries(legacyLandingPages)]);
  for (const row of [...catalog.families, ...catalog.products]) {
    const family = row.family ?? row.slug;
    if (!familyArt[family]) throw new Error(`Unmapped material family: ${family}`);
    placements.set(row.url.replace(/^\//, ''), familyArt[family]);
  }
  placements.set(formulations, 'formulations-solvation');
  const shared = `<link rel="stylesheet" href="${await url(css)}"><script src="${await url(js)}" defer></script>`;
  const hero = (await reads('design/option-a/artwork-home.html', 'utf8')).trim();
  return {placements, shared, hero};
}

// One presentation transform shared by bounded renderers and the full artwork build.
// It returns HTML only; public-manifest updates belong to buildArtwork.
export async function renderArtworkPage(path, source, context) {
  if (path.startsWith('private-orders/')) return source;
  if (path !== 'index.html' && path !== catalogPage && !path.startsWith('products/') &&
      !sectionFigures.has(path) && !retiredArticlePlacements.includes(path)) return source;
  const {placements, shared, hero} = context ?? await artworkContext();
  if (path !== 'index.html' && !placements.has(path) && !sectionFigures.has(path) &&
      !retiredArticlePlacements.includes(path)) return source;
  let html = source;
  for (const name of ['assets','hero','motif','figure']) html = html.replace(marker(name), '');
  // Other generators can relocate scripts outside their original artwork block.
  html = html.replace(/<script src="\/assets\/js\/winigen-(?:artwork-corrected|catalog-artwork)\.js(?:\?v=[a-f0-9]+)?" defer><\/script>\n?/g, '');
  if (sectionFigures.has(path)) html = html.replace(/ figure-proof-hero fig-[24](?=">)/, '');
  if (retiredArticlePlacements.includes(path)) {
    return html;
  }
  const pageCss = path === 'index.html' ? homeCss : path === catalogPage ? catalogCss : path === formulations ? formulationsCss : null;
  const extra = pageCss ? `<link rel="stylesheet" href="${await url(pageCss)}">` : '';
  const pageScript = path === catalogPage ? `<script src="${await url(catalogJs)}" defer></script>` : '';
  html = insert(html, /<\/head>/, block('assets', shared + extra + pageScript) + '</head>', path);
  if (path === 'index.html') {
    html = insert(html, /<section class="oa-hero(?: winigen-art-hero)?">/,
      '<section class="oa-hero winigen-art-hero">' + block('hero', hero), path);
    html = insert(html, /<div class="oa-container oa-hero-grid"><div(?: class="oa-hero-copy")?>/,
      '<div class="oa-container oa-hero-grid"><div class="oa-hero-copy">', path);
  }
  if (placements.has(path)) {
    const surface = '<div class="ambient-surface"><span class="ambient-reflections"></span></div>';
    const motif = path === catalogPage
      ? `<div class="catalog-artwork" aria-hidden="true">${Object.entries({all: 'materials', ...familyArt}).map(([family, art]) =>
        `<div class="ambient-art ${art}${family === 'all' ? ' is-current' : ''}" data-catalog-motif="${family}">${surface}</div>`
      ).join('')}</div>`
      : `<div class="ambient-art ${placements.get(path)}" aria-hidden="true">${surface}</div>`;
    html = insert(html, /<main\b[^>]*>/, tag => {
      const scoped = /class="/.test(tag)
        ? tag.replace(/class="(?:extended-proof )?/, 'class="extended-proof ')
        : tag.replace(/>$/, ' class="extended-proof">');
      return scoped + block('motif', motif);
    }, path);
  }
  if (sectionFigures.has(path)) {
    const number = sectionFigures.get(path);
    const art = `<div class="figure-proof-art fig-${number}" aria-hidden="true">${number === 2 ? '<span></span>' : ''}</div>`;
    html = insert(html, /<section class="section dark(?: applications-hero)?">/,
      tag => tag.replace(/">$/, ` figure-proof-hero fig-${number}">`) + block('figure', art), path);
  }
  if (path === 'knowledge.html') {
    const intro = html.match(/<section class="section dark figure-proof-hero fig-2">[\s\S]*?<\/section>/);
    if (!intro) throw new Error('Knowledge Center introduction missing');
    const styledIntro = intro[0].replace(
      '<h1>Battery Materials Knowledge Center</h1>',
      '<h1>Battery Materials <span>Knowledge Center</span></h1>',
    );
    html = insert(html.replace(intro[0], ''), /<div class="oa-knowledge-content">/,
      tag => styledIntro + tag, path);
  }
  return html;
}

export async function buildArtwork({proof = false, fig5Proof = false, homeOnly = false, catalogOnly = false, materialsOnly = false} = {}) {
  const context = await artworkContext();
  const {placements} = context;
  const manifest = new Set((await reads(manifestPath, 'utf8')).trimEnd().split('\n'));
  const pages = new Map();
  const scopedPages = [...(homeOnly ? ['index.html'] : []), ...(catalogOnly ? [catalogPage] : []), ...(materialsOnly ? [...placements.keys()].filter(path => path !== formulations) : [])];
  for (const path of scopedPages.length ? scopedPages : fig5Proof ? [formulations] : proof ? proofPages : new Set(['index.html', ...placements.keys(), ...sectionFigures.keys(), ...retiredArticlePlacements])) {
    if (!manifest.has(path)) throw new Error(`Artwork page missing from public manifest: ${path}`);
    pages.set(path, await renderArtworkPage(path, await reads(path, 'utf8'), context));
  }
  for (const [path, html] of pages) await writes(path, html);
  if (scopedPages.length) {
    const required = [...(homeOnly ? [homeCss] : []), ...(catalogOnly ? [catalogCss, catalogJs] : [])];
    if (required.some(path => !manifest.has(path))) {
      required.forEach(path => manifest.add(path));
      await writes(manifestPath, [...manifest].sort().join('\n') + '\n');
    }
    console.log(`Artwork: ${scopedPages.join(', ')} generated.`);
    return;
  }
  for (const retired of [
    'assets/css/winigen-artwork.css',
    'assets/js/winigen-artwork.js',
    ...['figure-1.webp', 'figure-2.webp', 'figure-3.webp'].map(name => `${directory}/${name}`),
  ]) manifest.delete(retired);
  for (const path of [css, js, homeCss, catalogCss, catalogJs, formulationsCss, ...[...Object.values(familyArt), 'materials', 'pouch-v2', 'figure-2-knowledge', 'figure-4', 'figure-5'].map(name => `${directory}/${name}.webp`)]) manifest.add(path);
  await writes(manifestPath, [...manifest].sort().join('\n') + '\n');
  console.log(`Artwork: ${pages.size} pages generated.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildArtwork({proof: process.argv.includes('--proof'), fig5Proof: process.argv.includes('--fig5-proof'), homeOnly: process.argv.includes('--home-only'), catalogOnly: process.argv.includes('--catalog-only'), materialsOnly: process.argv.includes('--materials-only')});
