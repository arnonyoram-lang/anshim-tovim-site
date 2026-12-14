// בדיקות אוטומטיות לאתר הבנוי (docs/). הרצה: npm test  (בונה ואז בודק)
// 1. כל כתובת של האתר הישן (כולל הגרסה בערבית) מגיעה לדף אמיתי – לא ל-404.
// 2. כל קישור ותמונה פנימיים קיימים.  3. לכל דף: כותרת, תיאור, canonical, h1 אחד, עברית מימין לשמאל.
// 4. מפת האתר תקינה.  5. סימוני גוגל (JSON-LD) תקינים.  6. אין "גאורגיה".  7. לכל תמונה יש alt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'docs');
// תיקיית הבסיס שהאתר נבנה איתה ("/" בדומיין, "/anshim-tovim-site/" בכתובת התצוגה) – נלקחת מדף הבית הבנוי
const BASE = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/href="([^"]*)assets\/css\/style\.css/) || [, '/'])[1];
// קישור פנימי → נתיב בתוך docs/ (קישור שלא מתחיל בתיקיית הבסיס ישבור באוויר → null)
const local = s => { const d = decodeURIComponent(s); return d.startsWith(BASE) ? d.slice(BASE.length) : null; };
// הדומיין שהאתר נבנה אליו: לפי קובץ CNAME (מצב ביניים / live), אחרת הדומיין הראשי
const MAIN = 'https://www.good-people10.co.il';
const CNAME = path.join(ROOT, 'CNAME');
const DOMAIN = fs.existsSync(CNAME) ? 'https://' + fs.readFileSync(CNAME, 'utf8').trim() : MAIN;
// כל דומיין שאינו הראשי חייב להישאר סגור לגוגל (שלא יהיו שני אתרים עם אותו תוכן בגוגל)
const MUST_BE_CLOSED = DOMAIN !== MAIN;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('✗ ' + msg); } };

// הכתובות שגוגל מכיר היום – ברשימה אחת משותפת
import { OLD_ALL } from './src/old-urls.mjs';

// מתנהג כמו GitHub Pages: מחזיר את הקובץ שיוגש, או null (=404)
function resolve(rel) {
  if (rel == null) return null;
  const p = path.join(ROOT, rel);
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) { const i = path.join(p, 'index.html'); return fs.existsSync(i) ? i : null; }
  if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  return null;
}
const isRedirect = html => /http-equiv="refresh"/.test(html);
const refreshTarget = html => (html.match(/content="0; url=([^"]+)"/) || [])[1];

// --- 1. כתובות ישנות ---
for (const old of OLD_ALL) {
  let file = resolve(old), hops = 0, html = file && fs.readFileSync(file, 'utf8');
  while (html && isRedirect(html) && hops < 3) { // עוקבים אחרי הפניה
    const to = local(refreshTarget(html).split('#')[0]);
    file = resolve(to); html = file && fs.readFileSync(file, 'utf8'); hops++;
  }
  ok(file && html && !isRedirect(html) && !/<title>הדף לא נמצא/.test(html), `כתובת ישנה לא מגיעה לדף: /${old}`);
}

// --- 2–7. כל דף ---
const htmlFiles = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.html')) htmlFiles.push(f); } })(ROOT);
let pages = 0;
for (const f of htmlFiles) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  const html = fs.readFileSync(f, 'utf8');
  ok(!/גאורגיה|גרוזיה/.test(html), `מופיעה גאורגיה: ${rel}`);
  if (isRedirect(html)) { const t = local(refreshTarget(html).split('#')[0]); ok(resolve(t), `הפניה לדף שלא קיים: ${rel} → ${t}`); if (!MUST_BE_CLOSED) ok(!/noindex/.test(html), `דף הפניה מסומן noindex (הערך שלו בגוגל לא יעבור): ${rel}`); continue; }
  pages++;
  ok(/<html lang="he" dir="rtl">/.test(html), `חסר lang/dir: ${rel}`);
  ok((html.match(/<h1[\s>]/g) || []).length === 1, `צריך בדיוק h1 אחד: ${rel}`);
  ok(/<title>[^<]{10,}<\/title>/.test(html), `כותרת חסרה/קצרה: ${rel}`);
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  ok(desc.length >= 30 || rel === '404.html', `תיאור חסר/קצר: ${rel}`);
  ok(desc.length <= 200, `תיאור ארוך מדי (${desc.length}): ${rel}`);
  ok(new RegExp('<link rel="canonical" href="' + esc(DOMAIN) + '/').test(html), `canonical חסר: ${rel}`);
  if (MUST_BE_CLOSED) ok(/<meta name="robots" content="noindex/.test(html), `דף פתוח לגוגל בדומיין ${DOMAIN}: ${rel}`);
  else if (rel !== '404.html') ok(!/<meta name="robots" content="noindex/.test(html), `דף אמיתי סגור לגוגל באתר החי: ${rel}`);
  // קישורים ומקורות פנימיים
  for (const m of html.matchAll(/(?:href|src|data-full)="(\/[^"]*)"/g)) {
    const raw = m[1].split('#')[0].split('?')[0];
    if (!raw || raw.startsWith('//')) continue;
    let target; try { target = local(raw); } catch { ok(false, `קישור לא תקין ${raw} ב-${rel}`); continue; }
    ok(resolve(target), `קישור שבור ב-${rel}: ${raw}`);
  }
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) for (const part of m[1].split(',')) { const s = part.trim().split(' ')[0]; ok(local(s) !== null && resolve(local(s)), `תמונה חסרה ב-${rel}: ${s}`); }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) ok(/\salt="/.test(m[0]), `תמונה בלי alt ב-${rel}`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(x => x[1]);
  ok(ids.length === new Set(ids).size, `id כפול ב-${rel}: ${ids.filter((x, i) => ids.indexOf(x) !== i).join(', ')}`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); passes++; } catch { ok(false, `JSON-LD שבור ב-${rel}`); } }
}

// --- מפת אתר ---
const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
ok(locs.length >= 19, `מעט מדי כתובות במפת האתר: ${locs.length}`);
for (const l of locs) {
  ok(l.startsWith(DOMAIN + '/'), `כתובת זרה במפת האתר: ${l}`);
  const rel = decodeURIComponent(l.slice(DOMAIN.length + 1));
  const f = resolve(rel); ok(f && !isRedirect(fs.readFileSync(f, 'utf8')), `במפת האתר כתובת שאינה דף: ${l}`);
  ok(!/[^\x20-\x7e]/.test(l), `כתובת לא מקודדת במפת האתר: ${l}`);
}
ok(fs.existsSync(path.join(ROOT, '404.html')), 'חסר 404.html');
ok(fs.existsSync(path.join(ROOT, 'robots.txt')), 'חסר robots.txt');
if (MUST_BE_CLOSED) ok(/Disallow: \/\s*$/m.test(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')), `robots.txt לא חוסם את גוגל בדומיין ${DOMAIN}`);

console.log(`\n${fails ? '✗' : '✓'} ${passes} בדיקות עברו, ${fails} נכשלו · ${pages} דפים · ${OLD_ALL.length} כתובות ישנות נבדקו`);
process.exit(fails ? 1 : 0);
