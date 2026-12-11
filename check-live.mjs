// בדיקה ליום המעבר: עובר על כל הכתובות של האתר הישן מול אתר שרץ באמת, ומוודא שכל אחת מגיעה לדף אמיתי.
// הרצה:
//   node check-live.mjs                                   → האתר החי (https://www.good-people10.co.il)
//   node check-live.mjs http://localhost:5194             → השרת המקומי (node serve.mjs)
//   node check-live.mjs https://arnonyoram-lang.github.io/anshim-tovim-site   → כתובת התצוגה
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

if (BASE === 'https://www.good-people10.co.il') {
  for (const alt of ['https://good-people10.co.il/', 'http://www.good-people10.co.il/', 'http://good-people10.co.il/']) {
    try { const r = await land(alt); ok(r.status === 200 && r.url.startsWith('https://www.good-people10.co.il/'), `${alt} → ${r.status} ${r.url}`); }
    catch (e) { ok(false, `${alt} → ${e.message}`); }
  }
  try {
    const robots = await (await fetch(BASE + '/robots.txt')).text();
    ok(!/Disallow: \/\s*$/m.test(robots), 'robots.txt חוסם את גוגל – האתר נבנה במצב תצוגה ולא במצב live');
    const home = await land(BASE + '/');
    ok(!/name="robots" content="noindex/.test(home.html), 'דף הבית מסומן noindex – האתר נבנה במצב תצוגה ולא במצב live');
  } catch (e) { ok(false, `בדיקת פתיחה לגוגל → ${e.message}`); }
}

console.log(`\n${fails ? '✗' : '✓'} ${passes} בדיקות עברו, ${fails} נכשלו`);
process.exit(fails ? 1 : 0);
