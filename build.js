// Fills src/ with the facts from site.config.js and writes docs/, which GitHub Pages serves.
// No dependencies. Run: bun build.js          with the link-preview image too: bun build.js --images
//
// In a page: {{name}} is a fact; <!--if store-->...<!--else-->...<!--end--> depends on one.

const { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { homedir } = require('node:os');
const { dirname, join } = require('node:path');

const here = import.meta.dir;
const site = require('./site.config.js');
const plan = require(join(here, site.extension, 'config.js'));
const problems = [];
if (plan.name !== site.name) problems.push(`The extension is called "${plan.name}", the site "${site.name}".`);
if (plan.checkout !== site.checkout || plan.portal !== site.portal) problems.push('The extension and the site have different payment links.');
for (const fact of ['domain', 'email', 'owner']) if (!site[fact]) problems.push(`site.config.js: "${fact}" is empty.`);
if (site.store && !(site.checkout && site.portal)) problems.push('The store link is there, and nothing can be bought yet.');
if (Boolean(site.checkout) !== Boolean(site.portal)) problems.push('Of checkout and portal, one is empty.');
if (/youtube|google/i.test(site.domain)) problems.push('The address contains someone else\'s mark.');
if (plan.fullDays !== 7 || plan.freeMinutes !== 30) problems.push('The pages say "a week" and "30 minutes a day", and the extension does not.');

const facts = {
  ...site,
  month: plan.price.month,
  year: plan.price.year,
  once: plan.price.once,
  url: site.domain ? `https://${site.domain}` : '',
  buy: site.store && site.checkout && `${site.checkout}?utm_source=site`, // no buying before it can be installed
  places: plan.places,
};

function fill(text, file) {
  const chosen = text.replace(/<!--if (\w+)-->([\s\S]*?)(?:<!--else-->([\s\S]*?))?<!--end-->/g, (_, fact, yes, no = '') => {
    if (!(fact in facts)) problems.push(`${file}: unknown fact "${fact}"`);
    return facts[fact] ? yes : no;
  });
  return chosen.replace(/\{\{(\w+)\}\}/g, (_, fact) => {
    if (!(fact in facts)) problems.push(`${file}: unknown fact "${fact}"`);
    else if (!facts[fact]) problems.push(`${file}: "${fact}" is still empty`);
    return String(facts[fact]).replaceAll('&', '&amp;');
  });
}

// Every page gets src/top.html, the line with the brand and the button, and src/bottom.html, the links and the small print.
const [topStyle, topLine] = readFileSync(join(here, 'src/top.html'), 'utf8').replace(/<!--(?!if|else|end)[\s\S]*?-->\n/, '').split('</style>\n');
const bottom = readFileSync(join(here, 'src/bottom.html'), 'utf8');
function framed(page, file) {
  for (const place of ['</head>', '<body>\n', '<!--bottom-->\n']) if (page.split(place).length !== 2) problems.push(`${file}: ${place.trim()} has to be there once`);
  return page.replace('</head>', () => `  ${topStyle}  </style>\n</head>`).replace('<body>\n', () => `<body>\n${topLine}`).replace('<!--bottom-->\n', () => bottom);
}

// What Google needs from every page, checked at each build. Returns the page's address.
const seen = {};
function findable(page, file) {
  const address = `${facts.url}/${file.replace(/index\.html$/, '')}`;
  const one = (what, found) => { if (found.length !== 1) problems.push(`${file}: ${found.length} of ${what}, not 1`); return found[0]?.[1] ?? ''; };
  const title = one('<title>', [...page.matchAll(/<title>([^<]*)<\/title>/g)]);
  const about = one('description', [...page.matchAll(/<meta name="description" content="([^"]*)"/g)]);
  const home = one('canonical', [...page.matchAll(/<link rel="canonical" href="([^"]*)"/g)]);
  one('<h1>', [...page.matchAll(/<h1[^>]*>([^<]*)/g)]);
  if (title.length > 65) problems.push(`${file}: the title has ${title.length} characters, more than Google tends to show`);
  if (about.length > 160) problems.push(`${file}: the description has ${about.length} characters, more than Google tends to show`);
  if (home !== address) problems.push(`${file}: canonical is ${home}, the page is ${address}`);
  for (const text of [title, about]) { if (seen[text]) problems.push(`${file}: the same title or description as ${seen[text]}`); seen[text] = file; }
  return address;
}

const out = join(here, 'docs');
const pages = [];
rmSync(out, { recursive: true, force: true });
for (const name of readdirSync(join(here, 'src'), { recursive: true })) {
  if (!name.endsWith('.html') || ['og.html', 'top.html', 'bottom.html'].includes(name)) continue;
  const page = fill(framed(readFileSync(join(here, 'src', name), 'utf8'), name), name);
  if (page.includes('\u2014')) problems.push(`${name}: an em dash`);
  pages.push([name, page, findable(page, name)]);
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), page);
}
for (const [name, page] of pages) for (const [, path, id] of page.matchAll(/href="(\/[^"#]*)(?:#([^"]*))?"/g)) {
  const to = pages.find(([file]) => `/${file.replace(/index\.html$/, '')}` === path);
  if (path.endsWith('/') && !to) problems.push(`${name}: a link to ${path}, which is no page`);
  if (id && to && !to[1].includes(`id="${id}"`)) problems.push(`${name}: a link to #${id}, which is not on ${path}`);
}
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([, , address]) => `  <url><loc>${address}</loc></url>`).sort().join('\n')}
</urlset>
`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${facts.url}/sitemap.xml\n`);
mkdirSync(join(out, 'img'), { recursive: true });
cpSync(join(here, site.extension, 'icons/icon-32.png'), join(out, 'img/icon-32.png'));
cpSync(join(here, site.extension, '../tools/icon.svg'), join(out, 'img/icon.svg'));
cpSync(join(here, 'film'), join(out, 'film'), { recursive: true, filter: (from) => !from.endsWith('.DS_Store') });
for (const [name, page] of pages) for (const [, path] of page.matchAll(/(?:src|poster)="(\/film\/[^"]*)"/g)) {
  if (!existsSync(join(out, path))) problems.push(`${name}: ${path} is not there`);
  else if (statSync(join(out, path)).size > 60e6) problems.push(`${path} is over 60 MB: GitHub Pages gives us about 100 GB of traffic a month`);
}
writeFileSync(join(out, '.nojekyll'), '');
if (site.domain) writeFileSync(join(out, 'CNAME'), site.domain + '\n');

if (process.argv.includes('--images')) {
  const { chromium } = require(join(homedir(), '.claude/skills/gstack/node_modules/playwright'));
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  const draw = async (html, width, height, file, options = {}) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(html);
    await page.screenshot({ path: join(here, 'img', file), ...options });
  };
  mkdirSync(join(here, 'img'), { recursive: true });
  const icon = readFileSync(join(here, site.extension, '../tools/icon.svg'), 'utf8');
  await Promise.all([
    draw(fill(readFileSync(join(here, 'src/og.html'), 'utf8'), 'og.html'), 1200, 630, 'og.png'),
    draw(`<style>body{margin:0;background:#229286}svg{display:block}</style>${icon}`, 180, 180, 'apple-touch-icon.png'),
  ]);
  await browser.close();
}
for (const [from, to] of [['og.png', 'img/og.png'], ['popup.png', 'img/popup.png'], ['apple-touch-icon.png', 'apple-touch-icon.png']]) {
  if (existsSync(join(here, 'img', from))) cpSync(join(here, 'img', from), join(out, to));
}

console.log(`Built docs/ for "${site.name}".`);
if (problems.length) console.log('Before it goes public:\n- ' + [...new Set(problems)].join('\n- '));
if (process.argv.includes('--strict') && problems.length) process.exit(1);
