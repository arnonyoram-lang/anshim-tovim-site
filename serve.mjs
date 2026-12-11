// שרת מקומי לבדיקה, שמתנהג כמו GitHub Pages: תיקייה בלי "/" בסוף → הפניה 301, דף חסר → 404.html.
// הרצה: node serve.mjs [פורט]   (ברירת מחדל 5194)
// עובד גם עם בנייה לכתובת התצוגה: הקידומת /anshim-tovim-site/ מוסרת לפני חיפוש הקובץ.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'docs');
const PORT = Number(process.argv[2] || process.env.PORT || 5194);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const send = (res, code, file, headers = {}) => {
  res.writeHead(code, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...headers });
  fs.createReadStream(file).pipe(res);
};
http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end('bad url'); }
  const PREFIX = '/anshim-tovim-site';
  const shown = rel; // הכתובת כפי שהדפדפן ביקש (להפניה עם "/")
  if (rel === PREFIX || rel.startsWith(PREFIX + '/')) rel = rel.slice(PREFIX.length) || '/';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  let st = null; try { st = fs.statSync(file); } catch {}
  if (st && st.isDirectory()) {
    if (!shown.endsWith('/')) { res.writeHead(301, { Location: encodeURI(shown + '/') + (new URL(req.url, 'http://x').search) }); return res.end(); }
    const idx = path.join(file, 'index.html');
    if (fs.existsSync(idx)) return send(res, 200, idx);
  } else if (st) return send(res, 200, file);
  send(res, 404, path.join(ROOT, '404.html'));
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/`));
