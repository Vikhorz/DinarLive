// Run with node tests/verify-responsive.cjs after npm run build.
// This checks compiled rules, not rendering or measured text widths.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const postcss = require('postcss');
const dir = './dist/assets/';
const css = fs.readdirSync(dir).filter(f => f.endsWith('.css')).map(f => fs.readFileSync(dir + f, 'utf8')).join('\n');
const rules = postcss.parse(css);
const html = fs.readFileSync('./dist/index.html', 'utf8');
assert.match(html, /<html\b[^>]*lang="ku"[^>]*dir="rtl"/, 'Start in Kurdish before JavaScript runs');
assert.match(read('body', 'font-family', 390), /Noto Kufi Arabic/);
assert.match(read('.font-data', 'font-family', 390), /JetBrains Mono/);
function read(selector, prop, width, reduce = false) {
  let result;
  rules.walkRules(r => {
    if (!r.selectors.includes(selector)) return;
    const query = r.parent.params || '';
    const limit = query.match(/max-width:\s*(\d+)px/);
    if ((limit && width > Number(limit[1])) || (query.includes('reduced-motion') && !reduce)) return;
    r.walkDecls(prop, d => {result = d.value;});
  });
  return result;
}
for (const width of [320,375,390,620,768,880,881,1024,1280,1440]) {
  const mobile = width <= 880;
  assert.equal(read('.site-footer', 'flex-direction', width), 'column');
  assert.ok(parseInt(read('.creator-credit', 'min-height', width), 10) >= 44, 'Keep the GitHub credit easy to tap');
  assert.equal(read('.creator-credit', 'flex-wrap', width), 'wrap');
  if (width <= 420) assert.ok(parseInt(read('.site-footer', 'padding-bottom', width), 10) >= 52, 'Clear the back-to-top button');
  const goldColumns = read('.gold', 'grid-template-columns', width);
  assert.match(goldColumns, /^\d+px minmax\(0,\s*1fr\) \d+px$/, 'Keep the price between the gold icon and arrow');
  assert.ok(parseInt(goldColumns, 10) <= 64, 'Keep the gold icon compact');
  assert.equal(read('.bullion', 'max-width', width), '100%', 'Constrain the gold SVG to its column');
  assert.equal(read('.bullion', 'height', width), 'auto');
  assert.equal(read('.gold-copy', 'min-width', width), '0');
  const columns = read('.dashboard', 'grid-template-columns', width);
  assert.equal((columns.match(/minmax/g)||[]).length, mobile ? 1 : 2);
  assert.equal(read('.masthead nav','position',width) === 'fixed', mobile);
  if (mobile) assert.match(read('main.wrap','padding-bottom',width), /safe-area-inset-bottom/);
  assert.equal(read('*','animation',width,true), 'none');
  assert.equal(read('*','transition',width,true), 'none');
  assert.equal(read('.price-strip','overflow-x',width),'auto');
  assert.equal(read('.price-strip', 'display', width), 'flex');
  assert.equal(read('.price-group', 'flex', width), 'none');
  assert.equal(read('.price-group bdi', 'white-space', width), 'nowrap');
  assert.match(read('.periods', 'grid-template-columns', width), /^repeat\(4,\s*minmax\(0,\s*1fr\)\)$/);
  console.log(width + 'px: ' + columns + ', ' + (mobile ? 'safe-area bottom nav' : 'header nav') + ', reduced motion OK');
}
assert.ok(!css.includes('cdn.tailwindcss.com'));
for (const code of ['iq','us','gb','tr','eu','ir']) assert.match(read('.flag-'+code,'background-image',390), /url\(/);
console.log('Six currency flags in production CSS');
