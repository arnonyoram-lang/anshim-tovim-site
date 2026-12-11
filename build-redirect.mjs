// בונה את אתר ההפניה של הדומיין השני www.good-people.co.il → האתר הראשי www.good-people10.co.il.
// הרצה (אחרי node build.mjs, כי הוא קורא את רשימת הדפים מ-docs/):  node build-redirect.mjs
// הפלט נכתב לתיקייה הפניה/ – מאגר git נפרד (arnonyoram-lang/anshim-tovim-redirect, GitHub Pages מהשורש).
// כל כתובת שקיימת באתר הראשי מקבלת כאן דף הפניה לאותה כתובת בדיוק; כתובת לא מוכרת (404.html) מועברת עם אותו נתיב.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DOCS = path.join(ROOT, 'docs');
const OUT = path.join(ROOT, 'הפניה');
const MAIN = 'https://www.good-people10.co.il';
const HOST = 'www.good-people.co.il';

if (!fs.existsSync(path.join(DOCS, 'CNAME')) || fs.readFileSync(path.join(DOCS, 'CNAME'), 'utf8').trim() !== new URL(MAIN).host) {
  throw new Error('docs/ לא נבנה במצב live – קודם node build.mjs');
}

// כל הדפים באתר הראשי (index.html בכל תיקייה, בלי assets)
const rels = [];
(function walk(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!(rel === '' && e.name === 'assets')) walk(path.join(dir, e.name), rel + e.name + '/'); }
    else if (e.name === 'index.html') rels.push(rel);
  }
})(DOCS, '');

const target = rel => MAIN + '/' + rel.split('/').map(encodeURIComponent).join('/');
const page = (to, js) => `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8">
<title>אנשים טובים – האתר עבר</title>
<link rel="canonical" href="${to}">
<script>${js}</script>
<meta http-equiv="refresh" content="0; url=${to}">
</head><body><p>האתר של אנשים טובים נמצא בכתובת <a href="${to}">www.good-people10.co.il</a>.</p></body></html>
`;
// שומר על החלק שאחרי # (למשל תמונה בגלריה) ועל פרמטרים
const keep = `location.replace(${JSON.stringify(MAIN)}+location.pathname+location.search+location.hash);`;

// מנקה את התיקייה בלי לגעת ב-.git
fs.mkdirSync(OUT, { recursive: true });
for (const e of fs.readdirSync(OUT)) if (e !== '.git') fs.rmSync(path.join(OUT, e), { recursive: true, force: true });

for (const rel of rels) {
  const file = path.join(OUT, rel, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page(target(rel), keep));
}
fs.writeFileSync(path.join(OUT, '404.html'), page(MAIN + '/', keep));
fs.writeFileSync(path.join(OUT, 'CNAME'), HOST + '\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n');
fs.writeFileSync(path.join(OUT, 'README.md'), `# הפניה: www.good-people.co.il → www.good-people10.co.il

הדומיין השני של אנשים טובים מפנה לאתר הראשי, לאותו דף בדיוק.
הקבצים כאן נוצרים אוטומטית מהמאגר \`anshim-tovim-site\` (\`node build-redirect.mjs\`) – לא לערוך ידנית.
`);
console.log(`נבנה אתר הפניה: ${rels.length} דפים → ${MAIN} · דומיין ${HOST}`);
