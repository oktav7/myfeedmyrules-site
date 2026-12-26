// Fills src/ with the facts from site.config.js and writes docs/, which GitHub Pages serves.
// No dependencies. Run: bun build.js          with the link-preview image too: bun build.js --images
//
// In a page: {{name}} is a fact; <!--if store-->...<!--else-->...<!--end--> depends on one.

const { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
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

// src/top.html, the line with the brand and the button, goes on every page.
const [topStyle, topLine] = readFileSync(join(here, 'src/top.html'), 'utf8').replace(/<!--(?!if|else|end)[\s\S]*?-->\n/, '').split('</style>\n');
function withTop(page, file) {
  if (!page.includes('</head>') || !page.includes('<body>\n')) problems.push(`${file}: no place for the top line`);
  return page.replace('</head>', () => `  ${topStyle}  </style>\n</head>`).replace('<body>\n', () => `<body>\n${topLine}`);
}

const out = join(here, 'docs');
rmSync(out, { recursive: true, force: true });
for (const name of readdirSync(join(here, 'src'), { recursive: true })) {
  if (!name.endsWith('.html') || name === 'og.html' || name === 'top.html') continue;
  const page = fill(withTop(readFileSync(join(here, 'src', name), 'utf8'), name), name);
  if (page.includes('\u2014')) problems.push(`${name}: an em dash`);
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), page);
}
mkdirSync(join(out, 'img'), { recursive: true });
cpSync(join(here, site.extension, 'icons/icon-32.png'), join(out, 'img/icon-32.png'));
cpSync(join(here, site.extension, '../tools/icon.svg'), join(out, 'img/icon.svg'));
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
for (const [from, to] of [['og.png', 'img/og.png'], ['apple-touch-icon.png', 'apple-touch-icon.png']]) {
  if (existsSync(join(here, 'img', from))) cpSync(join(here, 'img', from), join(out, to));
}

console.log(`Built docs/ for "${site.name}".`);
if (problems.length) console.log('Before it goes public:\n- ' + [...new Set(problems)].join('\n- '));
if (process.argv.includes('--strict') && problems.length) process.exit(1);
