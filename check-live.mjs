// בדיקה ליום המעבר: עובר על כל הכתובות של האתר הישן מול אתר שרץ באמת, ומוודא שכל אחת מגיעה לדף אמיתי.
// הרצה:
//   node check-live.mjs                                   → האתר החי (https://www.good-people10.co.il)
//   node check-live.mjs http://localhost:5194             → השרת המקומי (node serve.mjs)
//   node check-live.mjs https://www.good-people.co.il     → מצב הביניים (הדומיין השני, סגור לגוגל)
// בדומיין עצמו נבדק גם שכתובת בלי www ושכתובת http מגיעות לאתר.
import { OLD_ALL } from './src/old-urls.mjs';

const BASE = (process.argv[2] || 'https://www.good-people10.co.il').replace(/\/+$/, '');
let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('✗ ' + msg); } };

// מוריד דף, עוקב אחרי הפניות של השרת ואחרי הפניית meta refresh (עד 4 קפיצות)
async function land(url) {
  let res, html = '', hops = 0;
  for (;;) {
    res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'anshim-site-check' } });
    html = await res.text();
    const m = html.match(/http-equiv="refresh" content="0; url=([^"]+)"/);
    if (!m || hops++ >= 4) break;
    url = new URL(m[1], res.url).href;
  }
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  return { status: res.status, url: decodeURIComponent(res.url), title, html };
}

console.log(`בודק ${OLD_ALL.length} כתובות ישנות מול ${BASE} …`);
for (const old of OLD_ALL) {
  const url = BASE + '/' + old.split('/').map(encodeURIComponent).join('/');
  try {
    const r = await land(url);
    ok(r.status === 200 && !/הדף לא נמצא/.test(r.title), `/${old} → ${r.status} ${r.url} (${r.title})`);
  } catch (e) { ok(false, `/${old} → שגיאה: ${e.message}`); }
}

for (const f of ['sitemap.xml', 'robots.txt']) {
  try { const r = await fetch(BASE + '/' + f); ok(r.status === 200, `${f} → ${r.status}`); } catch (e) { ok(false, `${f} → ${e.message}`); }
}

// בדומיין אמיתי: כתובת בלי www וכתובת http מגיעות לאתר, ומצב הפתיחה לגוגל נכון
// good-people10.co.il = האתר הראשי (פתוח לגוגל ביום המעבר) · good-people.co.il = מצב ביניים (חייב להישאר סגור לגוגל)
const DOMAINS = { 'https://www.good-people10.co.il': 'open', 'https://www.good-people.co.il': 'closed' };
if (DOMAINS[BASE]) {
  const host = new URL(BASE).host.replace(/^www\./, '');
  for (const alt of [`https://${host}/`, `http://www.${host}/`, `http://${host}/`]) {
    try { const r = await land(alt); ok(r.status === 200 && r.url.startsWith(BASE + '/'), `${alt} → ${r.status} ${r.url}`); }
    catch (e) { ok(false, `${alt} → ${e.message}`); }
  }
  try {
    const robots = await (await fetch(BASE + '/robots.txt')).text();
    const home = await land(BASE + '/');
    const blocked = /Disallow: \/\s*$/m.test(robots), noindex = /name="robots" content="noindex/.test(home.html);
    if (DOMAINS[BASE] === 'open') {
      ok(!blocked, 'robots.txt חוסם את גוגל – האתר נבנה במצב סגור ולא במצב live');
      ok(!noindex, 'דף הבית מסומן noindex – האתר נבנה במצב סגור ולא במצב live');
    } else {
      ok(blocked, 'robots.txt לא חוסם את גוגל – בדומיין הזה האתר חייב להישאר סגור לגוגל');
      ok(noindex, 'דף הבית פתוח לגוגל – בדומיין הזה האתר חייב להישאר סגור לגוגל');
    }
  } catch (e) { ok(false, `בדיקת מצב גוגל → ${e.message}`); }
}

console.log(`\n${fails ? '✗' : '✓'} ${passes} בדיקות עברו, ${fails} נכשלו`);
process.exit(fails ? 1 : 0);
