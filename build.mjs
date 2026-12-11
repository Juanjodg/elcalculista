// Genera la web estática de El Calculista: node build.mjs
// Entrada: index.html (plantilla), seo.json (textos de las calculadoras fijas), calcs/*.json (calculadoras de la fábrica)
// Salida: dist/ lista para subir a public_html en Hostinger
import fs from 'node:fs';
const DOM = 'https://elcalculista.es', BRAND = 'El Calculista';
const tpl = fs.readFileSync('index.html', 'utf8');
const seo = JSON.parse(fs.readFileSync('seo.json', 'utf8'));
// Texto de «Cómo se calcula» de las calculadoras fijas, leído de la plantilla para que esté en el HTML
const HOW = {};
for (const m of tpl.matchAll(/\{id:'([a-z-]+)',t:'[^']*',d:'[^']*',\s*f:[\s\S]*?how:'((?:[^'\\]|\\.)*)'/g)) HOW[m[1]] = m[2];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const slug = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'calc';

// Calculadoras de la fábrica (una definición JSON por archivo)
const extra = [];
if (fs.existsSync('calcs')) for (const f of fs.readdirSync('calcs').filter(f => f.endsWith('.json')).sort()) {
  try { const d = JSON.parse(fs.readFileSync('calcs/' + f, 'utf8')); d.id = slug(d.id || d.t); extra.push(d) } catch (e) { console.warn('Ignorada', f, e.message) }
}
// Lista de páginas: fijas (orden de seo.json) + fábrica
const pages = Object.entries(seo).map(([id, s]) => ({ id, path: id, title: s.title, desc: s.desc, faq: s.faq, how: HOW[id] || '', html: true }))
  .concat(extra.map(d => ({ id: 'c-' + d.id, path: d.id, title: d.t, desc: d.d, faq: d.faq || [], how: d.how || '' })));

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const extraJSON = JSON.stringify(extra).replace(/</g, '\\u003c');
const SEOCSS = `<style>
.seo{border-top:1px solid var(--rule)}.seo .wrap{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:clamp(24px,4vw,56px)}
.seo h2{font-size:26px;margin:0 0 14px}.seo h3{font:600 17px/1.4 Inter,sans-serif;margin:20px 0 6px}.seo p{margin:0;color:var(--mut);max-width:68ch}
.all{list-style:none;margin:0;padding:0;display:grid;gap:2px}.all a{display:block;padding:10px 12px;border-radius:8px;color:var(--ink);text-decoration:none;font-weight:500}
.all a:hover,.all a[aria-current]{background:var(--card);color:var(--a1)}
@media(max-width:760px){.seo .wrap{grid-template-columns:1fr}}
</style>`;

function page(p, home) {
  const url = DOM + (home ? '/' : `/${p.path}/`);
  const title = home ? `${BRAND}: calculadoras de sueldo, impuestos y finanzas 2026` : `${p.title} | ${BRAND}`;
  const desc = home ? 'Calculadoras gratis y actualizadas a 2026: sueldo neto, IRPF, finiquito, horas extra, IVA, hipoteca, interés compuesto y más. Resultados al instante.' : p.desc;
  const faq = p.faq || [];
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.title, url, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', inLanguage: 'es-ES', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } }];
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${BRAND}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="es_ES">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:image" content="${DOM}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b0b0c">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  const list = pages.map(q => `<li><a href="/${q.path}/"${q.id == p.id && !home ? ' aria-current="page"' : ''}>${esc(q.title.replace(/^Calculadora (de |del )?/i, '').replace(/^./, c => c.toUpperCase()))}</a></li>`).join('');
  const body = `${SEOCSS}<section class="band seo"><div class="wrap"><div>${faq.length ? '<h2>Preguntas frecuentes</h2>' + faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('') : ''}</div>
<aside aria-label="Todas las calculadoras"><h2>Todas las calculadoras</h2><ul class="all">${list}</ul></aside></div></section>
<script type="application/json" id="extra">${extraJSON}</script>`;
  return tpl
    .replace(/<title>[\s\S]*?<\/title>\s*<meta name="claude:search"[^>]*>/, head)
    .replace('<html lang="es">', `<html lang="es" data-static="1" data-page="${home ? '' : esc(p.id)}">`)
    .replace('<!--SEO-->', body)
    .replace('<h1 id="t"></h1>', `<h1 id="t">${esc(p.title)}</h1>`)
    .replace('<p id="d"></p>', `<p id="d">${esc(p.desc)}</p>`)
    .replace('<div id="how"></div>', `<div id="how">${p.html ? p.how : esc(p.how)}</div>`)
    .replace('<section class="band hero" id="hero" hidden>', home ? '<section class="band hero" id="hero">' : '<section class="band hero" id="hero" hidden>')
    .replace('<section class="band cats" id="cats" hidden>', home ? '<section class="band cats" id="cats">' : '<section class="band cats" id="cats" hidden>');
}

fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist');
fs.writeFileSync('dist/index.html', page(pages[0], true));
for (const p of pages) { fs.mkdirSync('dist/' + p.path, { recursive: true }); fs.writeFileSync(`dist/${p.path}/index.html`, page(p, false)) }
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${DOM}/</loc><lastmod>${today}</lastmod></url>\n` + pages.map(p => `<url><loc>${DOM}/${p.path}/</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${DOM}/sitemap.xml\n`);
fs.writeFileSync('dist/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="8" fill="#0b0b0c"/><rect x="7" y="6" width="20" height="8" rx="2" fill="#ff6a13"/><g fill="#f5f2ed"><rect x="7" y="17" width="5" height="4" rx="1"/><rect x="14.5" y="17" width="5" height="4" rx="1"/><rect x="22" y="17" width="5" height="4" rx="1"/><rect x="7" y="23.5" width="5" height="4" rx="1"/><rect x="14.5" y="23.5" width="5" height="4" rx="1"/></g><rect x="22" y="23.5" width="5" height="4" rx="1" fill="#ff6a13"/></svg>');
fs.writeFileSync('dist/404.html', page(pages[0], true).replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">'));
// Archivos estáticos tal cual (verificación de Google, imágenes, etc.)
if (fs.existsSync('public')) fs.cpSync('public', 'dist', { recursive: true });
console.log(`OK: ${pages.length} calculadoras + portada en dist/`);
