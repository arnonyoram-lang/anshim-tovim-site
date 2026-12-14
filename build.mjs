// בונה את האתר כולו לתיקייה docs/ (משם GitHub Pages מגיש אותו).
// הרצה:  node build.mjs                      → האתר החי (ברירת מחדל מ-11.12.2026, מה שנמצא ב-git): www.good-people10.co.il, פתוח לגוגל + קובץ CNAME
//         node build.mjs --mode=interim       → דרך חזרה בלבד: האתר על www.good-people.co.il, סגור לגוגל (כמו לפני המעבר)
//         node build.mjs --mode=preview       → כתובת התצוגה הישנה ב-GitHub Pages (/anshim-tovim-site/), סגור לגוגל
//         node build.mjs --mode=local         → בסיס / לבדיקה במחשב (לא נכנס לגוגל)
// אין ספריות חיצוניות. כל התוכן ב-src/content.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SITE, SERVICES, TOPICS, ROUTER, FACTS, JOBS, GALLERY, ARTICLES, ABOUT, TERMS } from './src/content.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ARGS = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v = '1'] = a.replace(/^--/, '').split('='); return [k, v]; }));
const MODE = ARGS.mode || 'live'; // ברירת מחדל = האתר החי על good-people10.co.il (יורם, 11.12.2026: "תתחיל לעשות את כל הצעדים")
if (!['local', 'preview', 'interim', 'live'].includes(MODE)) throw new Error('mode must be local | preview | interim | live');
// מצב ביניים (היה בשימוש 11.12.2026 עד המעבר): האתר על הדומיין השני, סגור לגוגל. נשאר רק כדרך חזרה.
if (MODE === 'interim') SITE.domain = 'https://www.good-people.co.il';
const BASE = ARGS.base || (MODE === 'preview' ? '/anshim-tovim-site/' : '/');
const INDEXABLE = MODE === 'live';
const OUT = path.join(ROOT, 'docs');
const SRC = path.join(ROOT, 'src');
const YEAR = new Date().getFullYear();
const TODAY = new Date().toISOString().slice(0, 10);

// ---------- כלים ----------
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const u = p => BASE + (p || '');                       // קישור פנימי (עם תיקיית הבסיס)
const abs = p => SITE.domain + encodeURI('/' + (p || '')); // כתובת מלאה בדומיין (canonical, sitemap, og)
const hash = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const img = (name, size) => u(`assets/img/${name}-${size}.webp`);
// תמונה עם שני גדלים (קטן/גדול). תמונות הגלריה (p1..p8) נשמרו ב-600/1400, השאר ב-800/1600; לא מגדילים תמונה קטנה.
function pic(name, w, h, alt, sizes, attrs = 'loading="lazy" decoding="async"') {
  const [s, l] = /^p\d$/.test(name) ? [600, 1400] : [800, 1600];
  const ws = Math.min(w, s), wl = Math.min(w, l);
  const set = ws === wl ? '' : ` srcset="${img(name, s)} ${ws}w, ${img(name, l)} ${wl}w" sizes="${sizes}"`;
  return `<img src="${img(name, s)}"${set} alt="${esc(alt)}" width="${w}" height="${h}" ${attrs}>`;
}
const waText = key => `שלום יורם, הגעתי דרך האתר. ${(TOPICS[key] || TOPICS.other).wa}`;
const wa = (key, text) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text || waText(key))}`;
const tel = `tel:${SITE.phoneTel}`;
const mail = (subject, body = '') => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}${body ? '&body=' + encodeURIComponent(body) : ''}`;
const readLabel = n => n === 1 ? 'דקת קריאה' : `${n} דקות קריאה`;
const readMin = a => Math.max(1, Math.round(a.paragraphs.map(p => (typeof p === 'string' ? p : p.list.join(' '))).join(' ').split(/\s+/).length / 180));
const svcBy = k => SERVICES.find(s => s.key === k);

const ICONS = {
  helmet: '<path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M10 11V7.5a2 2 0 0 1 4 0V11"/>',
  person: '<circle cx="10" cy="8" r="4"/><path d="M3 20a7 7 0 0 1 14 0"/><path d="m16 11 2 2 4-4"/>',
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.2A8.4 8.4 0 1 1 21 11.5z"/><path d="M8.5 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-.9-.8.8a4 4 0 0 1-2.6-2.6l.8-.8-.9-1.8z"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  arrow: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  a11y: '<circle cx="12" cy="4.5" r="2"/><path d="m5 8.5 7 1.5 7-1.5"/><path d="M12 10v5l-3 6M12 15l3 6"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  question: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n]}</svg>`;
const MARK = '<svg class="mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="11" fill="#C63135"/><ellipse cx="23.5" cy="22" rx="4.2" ry="7" fill="#fff"/><ellipse cx="40.5" cy="22" rx="4.2" ry="7" fill="#fff"/><path d="M14 33.5Q32 57 50 33.5" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>';

// ---------- רכיבים משותפים ----------
const NAV = [
  ...SERVICES.map(s => ({ label: s.nav, to: s.path, color: s.color })),
  { label: 'משרות', to: 'משרות-חדשות/' },
  { label: 'שאלות ותשובות', href: SITE.faqUrl, ext: true },
  { label: 'מאמרים', to: 'מאמרים/' },
  { label: 'אודות', to: 'about-1/' },
];

function header(cur) {
  const links = NAV.map(n => {
    const href = n.ext ? n.href : u(n.to);
    const here = !n.ext && cur && (cur === n.to || cur.startsWith(n.to));
    return `<li><a href="${esc(href)}"${n.ext ? ' target="_blank" rel="noopener"' : ''}${here ? ' aria-current="page"' : ''}${n.color ? ` data-c="${n.color}"` : ''}>${esc(n.label)}${n.ext ? '<span class="sr"> (נפתח בחלון חדש)</span>' : ''}</a></li>`;
  }).join('');
  return `<header class="hdr" data-hdr>
  <div class="wrap hdr-in">
    <a class="brand" href="${u('')}" aria-label="אנשים טובים – לדף הבית">${MARK}<span class="brand-t"><b>אנשים טובים</b><small>${esc(SITE.tagline)}</small></span></a>
    <nav class="nav" id="nav" aria-label="ניווט ראשי"><ul>${links}</ul>
      <div class="nav-cta"><a class="btn btn-wa" href="${wa('other')}" target="_blank" rel="noopener">${icon('chat')}וואטסאפ</a><a class="btn btn-ghost" href="${tel}">${icon('phone')}${esc(SITE.phone)}</a></div>
    </nav>
    <a class="btn btn-red hdr-cta" href="${u('contact/')}">דבר איתנו</a>
    <button class="burger" type="button" aria-controls="nav" aria-expanded="false" data-burger><span class="sr">תפריט</span>${icon('menu', 'i-open')}${icon('close', 'i-close')}</button>
  </div>
</header>`;
}

function footer() {
  return `<footer class="ftr">
  <div class="wrap ftr-grid">
    <div class="ftr-brand">
      <a class="brand brand-light" href="${u('')}">${MARK}<span class="brand-t"><b>אנשים טובים</b><small>${esc(SITE.tagline)}</small></span></a>
      <p>עובדים זרים, השמת כוח אדם מקצועי וחיבור קבלנים למזמיני עבודה – לענף הבניין, מאז ${SITE.since}.</p>
    </div>
    <div><h2 class="ftr-h">הפעילויות שלנו</h2><ul>${SERVICES.map(s => `<li><a href="${u(s.path)}">${esc(s.name)}</a></li>`).join('')}<li><a href="${u('שירותים/')}">כל השירותים</a></li></ul></div>
    <div><h2 class="ftr-h">באתר</h2><ul>
      <li><a href="${u('משרות-חדשות/')}">משרות חדשות</a></li>
      <li><a href="${esc(SITE.faqUrl)}" target="_blank" rel="noopener">שאלות ותשובות<span class="sr"> (נפתח בחלון חדש)</span></a></li>
      <li><a href="${u('פרויקטים/')}">פרויקטים</a></li>
      <li><a href="${u('מאמרים/')}">מאמרים</a></li>
      <li><a href="${u('about-1/')}">אודות</a></li>
    </ul></div>
    <div><h2 class="ftr-h">צור קשר</h2><ul class="ftr-contact">
      <li><a href="${tel}">${icon('phone')}${esc(SITE.phone)} · ${esc(SITE.person)}</a></li>
      <li><a href="${wa('other')}" target="_blank" rel="noopener">${icon('chat')}וואטסאפ</a></li>
      <li><a href="mailto:${esc(SITE.email)}">${icon('mail')}${esc(SITE.email)}</a></li>
      <li>${icon('pin')}${esc(SITE.address.street)}, ${esc(SITE.address.city)}</li>
      <li><a href="${esc(SITE.facebook)}" target="_blank" rel="noopener">${icon('globe')}העמוד שלנו בפייסבוק<span class="sr"> (נפתח בחלון חדש)</span></a></li>
    </ul></div>
  </div>
  <div class="wrap ftr-bottom">
    <p>© ${YEAR} ${esc(SITE.legalName)} · ח.פ. ${esc(SITE.companyId)} · כל הזכויות שמורות</p>
    <p><a href="${u('terms/')}">תנאי שימוש</a> · <a href="${u('privacy/')}">פרטיות</a> · <a href="${u('accessibility/')}">נגישות</a></p>
  </div>
</footer>
<nav class="mbar" aria-label="פנייה מהירה">
  <a href="${wa('other')}" target="_blank" rel="noopener" class="mbar-wa">${icon('chat')}<span>וואטסאפ</span></a>
  <a href="${tel}">${icon('phone')}<span>התקשר</span></a>
  <a href="${u('contact/')}#lead" data-lead-link>${icon('doc')}<span>השאר פרטים</span></a>
</nav>
<button class="a11y-btn" type="button" aria-controls="a11y" aria-expanded="false" data-a11y-btn><span class="sr">תפריט נגישות</span>${icon('a11y')}</button>
<div class="a11y" id="a11y" role="dialog" aria-label="התאמות נגישות" hidden data-a11y>
  <p class="a11y-t">התאמות נגישות</p>
  <button type="button" data-a11y-act="bigger">הגדלת טקסט</button>
  <button type="button" data-a11y-act="smaller">הקטנת טקסט</button>
  <button type="button" data-a11y-act="contrast" aria-pressed="false">ניגודיות גבוהה</button>
  <button type="button" data-a11y-act="links" aria-pressed="false">הדגשת קישורים</button>
  <button type="button" data-a11y-act="motion" aria-pressed="false">עצירת אנימציות</button>
  <button type="button" data-a11y-act="reset">איפוס</button>
  <a href="${u('accessibility/')}">הצהרת הנגישות</a>
</div>`;
}

function ctaBand() {
  return `<section class="cta-band" aria-labelledby="cta-h">
  <div class="wrap cta-in">
    <div><h2 id="cta-h">יש לך פרויקט? צריך עובדים? כוח אדם מקצועי?</h2><p>דבר איתנו – נמצא לך את הפתרון.</p></div>
    <div class="cta-btns"><a class="btn btn-wa btn-lg" href="${wa('other')}" target="_blank" rel="noopener">${icon('chat')}כתוב לנו בוואטסאפ</a><a class="btn btn-light btn-lg" href="${tel}">${icon('phone')}${esc(SITE.phone)}</a></div>
  </div>
</section>`;
}

function leadForm(topic = 'other', heading = 'השאר פרטים ונחזור אליך') {
  const chips = Object.entries(TOPICS).map(([k, t]) => `<label class="chip"><input type="radio" name="topic" value="${k}"${k === topic ? ' checked' : ''}><span>${esc(t.label)}</span></label>`).join('');
  // לאן נשלחת הפנייה: נקרא מכאן ב-main.js (הפרטים נשמרים רק ב-content.mjs)
  return `<form class="leadform" id="lead" data-lead data-wa="${esc(SITE.whatsapp)}" data-mail="${esc(SITE.email)}" novalidate aria-labelledby="lead-h">
  <h2 id="lead-h" class="lead-h">${esc(heading)}</h2>
  <fieldset class="chips"><legend>במה אפשר לעזור?</legend>${chips}</fieldset>
  <div class="row2">
    <label class="fld"><span>שם מלא</span><input name="name" autocomplete="name" required maxlength="80"></label>
    <label class="fld"><span>טלפון</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" dir="ltr"></label>
  </div>
  <label class="fld"><span>כמה מילים על מה שצריך <em>(לא חובה)</em></span><textarea name="msg" rows="3" maxlength="800"></textarea></label>
  <p class="form-err" role="alert" data-err hidden></p>
  <div class="lead-actions">
    <button class="btn btn-wa btn-lg" type="submit" value="wa">${icon('chat')}שליחה בוואטסאפ</button>
    <button class="btn btn-ghost btn-lg" type="submit" value="mail">${icon('mail')}שליחה במייל</button>
  </div>
  <p class="form-note">הפרטים לא נשמרים באתר: הם עוברים ישירות אלינו בוואטסאפ או במייל, לפי מה שבחרת.</p>
</form>`;
}

function contactCard() {
  return `<div class="ccard">
  <h2 class="ccard-h">או פשוט תתקשר</h2>
  <p>${esc(SITE.person)} עונה בעצמו.</p>
  <ul>
    <li><a href="${tel}">${icon('phone')}<span><b>${esc(SITE.phone)}</b><small>טלפון</small></span></a></li>
    <li><a href="${wa('other')}" target="_blank" rel="noopener">${icon('chat')}<span><b>וואטסאפ</b><small>תשובה מהירה</small></span></a></li>
    <li><a href="mailto:${esc(SITE.email)}">${icon('mail')}<span><b dir="ltr">${esc(SITE.email)}</b><small>מייל</small></span></a></li>
    <li><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.address.street + ' ' + SITE.address.city)}" target="_blank" rel="noopener">${icon('pin')}<span><b>${esc(SITE.address.street)}, ${esc(SITE.address.city)}</b><small>${esc(SITE.legalName)}</small></span></a></li>
  </ul>
</div>`;
}

function contactSection(topic = 'other', heading) {
  return `<section class="sec contact-sec" id="contact" aria-label="יצירת קשר"><div class="wrap contact-grid">${leadForm(topic, heading)}${contactCard()}</div></section>`;
}

function crumbs(list) {
  const items = [{ name: 'אנשים טובים', to: '' }, ...list];
  const html = `<nav class="crumbs" aria-label="פירורי לחם"><ol>${items.map((c, i) => i === items.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${u(c.to)}">${esc(c.name)}</a></li>`).join('')}</ol></nav>`;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.to) })) };
  return { html, ld };
}

const ORG = {
  '@context': 'https://schema.org',
  '@type': 'EmploymentAgency',
  '@id': SITE.domain + '/#org',
  name: SITE.name,
  alternateName: 'אנשים טובים – חיבור בין קבלנים ויזמים בענף הבניין',
  legalName: SITE.legalName,
  slogan: SITE.tagline,
  url: SITE.domain + '/',
  logo: abs('assets/img/logo.png'),
  image: abs('assets/img/og.jpg'),
  telephone: SITE.phoneTel,
  email: SITE.email,
  address: { '@type': 'PostalAddress', streetAddress: SITE.address.street, addressLocality: SITE.address.city, postalCode: SITE.address.zip, addressCountry: 'IL' },
  areaServed: { '@type': 'Country', name: 'ישראל' },
  sameAs: [SITE.facebook],
  knowsAbout: ['עובדים זרים לבניין', 'השמת מנהלי עבודה', 'מהנדסי ביצוע', 'חיבור קבלנים ויזמים'],
};

// ---------- מעטפת הדף ----------
const ASSET_V = {};
function page({ path: p, title, desc, body, ld = [], cta = true, image = 'assets/img/og.jpg', type = 'website', bodyClass = '', noindex = false }) {
  const canonical = abs(p);
  const robots = (!INDEXABLE || noindex) ? '<meta name="robots" content="noindex, nofollow">\n' : '<meta name="robots" content="index, follow, max-image-preview:large">\n';
  const ldTags = ld.filter(Boolean).map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
${robots}<meta property="og:type" content="${type}">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="אנשים טובים">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#C63135">
<link rel="icon" href="${u('assets/img/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${u('assets/img/favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${u('assets/img/apple-touch-icon.png')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700&family=Rubik:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="${u('assets/css/style.css')}?v=${ASSET_V.css}">
${ldTags}
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">דלג לתוכן הראשי</a>
${header(p)}
<main id="main" tabindex="-1">
${body}
</main>
${cta ? ctaBand() : ''}
${footer()}
<script src="${u('assets/js/main.js')}?v=${ASSET_V.js}" defer></script>
</body>
</html>
`;
}

// ---------- דפים ----------
const PAGES = []; // { path, html, sitemap: bool, priority }
const add = (p, html, priority = 0.7, inSitemap = true) => PAGES.push({ path: p, html, priority, inSitemap });

function serviceTeaser(s, i) {
  return `<article class="act act-${s.color}${i % 2 ? ' act-flip' : ''}" data-reveal>
  <a class="act-media" href="${u(s.path)}" tabindex="-1" aria-hidden="true">${pic(s.image.src, s.image.w, s.image.h, '', '(max-width: 900px) 100vw, 560px')}</a>
  <div class="act-body">
    <p class="act-num"><span>${s.num}</span>${icon(s.icon)}</p>
    <h3><a href="${u(s.path)}">${esc(s.name)}</a></h3>
    <p class="act-short">${esc(s.short)}</p>
    <ul class="ticks">${s.points.map(t => `<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>
    <div class="act-btns"><a class="btn btn-dark" href="${u(s.path)}">לכל הפרטים${icon('arrow')}</a><a class="btn btn-ghost" href="${wa(s.topic)}" target="_blank" rel="noopener">${icon('chat')}שאלה בוואטסאפ</a></div>
  </div>
</article>`;
}

function articleCard(a) {
  return `<article class="acard" data-reveal><a href="${u('מאמרים/' + a.slug + '/')}">
  <p class="acard-tag">${esc(a.tag)}</p>
  <h3>${esc(a.title)}</h3>
  <p>${esc(a.excerpt)}</p>
  <span class="more">לקריאה${icon('arrow')}</span>
</a></article>`;
}

function jobCard(j) {
  const text = `שלום יורם, הגעתי דרך האתר. ראיתי את המשרה "${j.title}" (${j.location}) ואשמח לפרטים.`;
  return `<article class="job" id="${esc(j.id)}" data-reveal>
  <div class="job-head"><span class="job-cat">${esc(j.category)}</span><span class="job-loc">${icon('pin')}${esc(j.location)}</span></div>
  <h3>${esc(j.title)}</h3>
  <p>${esc(j.text)}</p>
  <div class="job-btns"><a class="btn btn-wa" href="${wa('job', text)}" target="_blank" rel="noopener">${icon('chat')}אני רוצה את המשרה</a><a class="btn btn-ghost" href="${mail('קורות חיים – ' + j.title, 'שלום יורם,\nמצורפים קורות החיים שלי למשרה "' + j.title + '".\n\nשם:\nטלפון:\n')}">${icon('mail')}שליחת קורות חיים</a></div>
</article>`;
}

// --- דף הבית ---
function buildHome() {
  const body = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <p class="eyebrow">כוח אדם ופרויקטים לענף הבניין · מאז ${SITE.since}</p>
      <h1>חיבור מוצלח<br>מתחיל עם <span class="hl">אנשים טובים</span></h1>
      <p class="lead">עובדים זרים מקצועיים, מנהלי עבודה מוסמכים, והפרויקט הבא לקבלן. שלוש פעילויות, ניסיון אחד מהשטח.</p>
      <div class="hero-btns"><a class="btn btn-wa btn-lg" href="${wa('other')}" target="_blank" rel="noopener">${icon('chat')}דבר איתנו בוואטסאפ</a><a class="btn btn-ghost btn-lg" href="${tel}">${icon('phone')}${esc(SITE.phone)}</a></div>
    </div>
    <div class="hero-media">
      ${pic('workers', 1600, 1200, 'עובדים באתר בנייה בווסטים זוהרים וקסדות', '(max-width: 900px) 100vw, 560px', 'fetchpriority="high"')}
      <div class="hero-badge"><b>${SITE.since}</b><span>בענף הבניין מאז</span></div>
      <ul class="hero-tags">${SERVICES.map(s => `<li class="tag-${s.color}"><a href="${u(s.path)}">${icon(s.icon)}${esc(s.nav)}</a></li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="router-sec" aria-labelledby="router-h">
  <div class="wrap">
    <div class="router">
      <h2 id="router-h">מה אתה מחפש?</h2>
      <ul>${ROUTER.map(r => `<li><a class="route route-${r.color}" href="${u(r.to)}">${icon(r.icon)}<span>${esc(r.label)}</span>${icon('arrow', 'route-arrow')}</a></li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="acts-h">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">הפעילויות שלנו</p><h2 id="acts-h">שלוש פעילויות. לכל אחת מחלקה משלה.</h2><p>כל פעילות מקבלת יחס של עסק בפני עצמו: צוות, תהליך ושפה של השטח.</p></div>
    <div class="acts">${SERVICES.map(serviceTeaser).join('')}</div>
  </div>
</section>

<section class="facts" aria-label="במספרים">
  <div class="wrap facts-grid">${FACTS.map(f => `<div class="fact" data-reveal><b>${esc(f.big)}</b><span>${esc(f.small)}</span></div>`).join('')}</div>
</section>

<section class="sec sec-alt" aria-labelledby="jobs-h">
  <div class="wrap split">
    <div class="split-text">
      <p class="eyebrow">משרות חדשות</p>
      <h2 id="jobs-h">מנהל עבודה? יש לנו משרות בשבילך</h2>
      <p>שלח לנו פרטים – ותן לנו לדייק לך את הקריירה. אנחנו מחברים מנהלי עבודה, מהנדסי ביצוע ומנהלי פרויקטים לחברות בנייה בכל הארץ.</p>
      <a class="btn btn-dark" href="${u('משרות-חדשות/')}">לכל המשרות${icon('arrow')}</a>
    </div>
    <div class="split-cards">${JOBS.slice(0, 2).map(jobCard).join('')}</div>
  </div>
</section>

<section class="sec" aria-labelledby="about-h">
  <div class="wrap about-teaser" data-reveal>
    <div class="about-mark">${MARK}</div>
    <div>
      <p class="eyebrow">מי אנחנו</p>
      <h2 id="about-h">${esc(ABOUT.title)}</h2>
      <blockquote><p>${esc(ABOUT.lead)} ${esc(ABOUT.paragraphs[0])}</p></blockquote>
      <a class="btn btn-ghost" href="${u('about-1/')}">הסיפור המלא${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="sec sec-dark" aria-labelledby="proj-h">
  <div class="wrap">
    <div class="sec-head sec-head-row"><div><p class="eyebrow">פרויקטים</p><h2 id="proj-h">מהשטח</h2></div><a class="btn btn-light" href="${u('פרויקטים/')}">לגלריה המלאה${icon('arrow')}</a></div>
    <ul class="strip">${GALLERY.map((g, i) => `<li><a href="${u('פרויקטים/')}#p${i + 1}"><img src="${img(g.img, 600)}" alt="${esc(g.alt)}" loading="lazy" decoding="async"></a></li>`).join('')}</ul>
  </div>
</section>

<section class="sec" aria-labelledby="art-h">
  <div class="wrap">
    <div class="sec-head sec-head-row"><div><p class="eyebrow">מאמרים</p><h2 id="art-h">מחשבות מהשטח</h2></div><a class="btn btn-ghost" href="${u('מאמרים/')}">לכל המאמרים${icon('arrow')}</a></div>
    <div class="agrid">${ARTICLES.slice(0, 3).map(articleCard).join('')}</div>
  </div>
</section>

${contactSection('other', 'השאר פרטים ונחזור אליך')}`;
  const ld = [ORG, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE.domain + '/#site', url: SITE.domain + '/', name: 'אנשים טובים', inLanguage: 'he-IL', publisher: { '@id': SITE.domain + '/#org' } }];
  add('', page({ path: '', title: 'אנשים טובים – עובדים זרים, השמת מנהלי עבודה וחיבור קבלנים ויזמים', desc: 'אנשים טובים – חיבור בין קבלנים ויזמים בענף הבניין: עובדים זרים מקצועיים, השמת מנהלי עבודה ומהנדסי ביצוע, ואיתור הפרויקט הבא לקבלן. בענף מאז 1995.', body, ld, cta: false, bodyClass: 'home' }), 1.0);
}

// --- דפי הפעילויות ---
function serviceHero(s, cr, h1, lead) {
  return `<section class="phero phero-${s.color}">
  <div class="wrap">${cr.html}
    <div class="phero-grid">
      <div>
        <p class="act-num"><span>${s.num}</span>${icon(s.icon)}<em>${esc(s.name)}</em></p>
        <h1>${h1}</h1>
        <p class="lead">${esc(lead)}</p>
        <div class="hero-btns"><a class="btn btn-wa btn-lg" href="${wa(s.topic)}" target="_blank" rel="noopener">${icon('chat')}שאלה בוואטסאפ</a><a class="btn btn-ghost btn-lg" href="#lead">${icon('doc')}השארת פרטים</a></div>
      </div>
      <figure class="phero-media">${pic(s.image.src, s.image.w, s.image.h, s.image.alt, '(max-width: 900px) 100vw, 520px', 'fetchpriority="high"')}</figure>
    </div>
  </div>
</section>`;
}

function otherServices(cur) {
  return `<section class="sec sec-alt" aria-labelledby="more-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">עוד אצלנו</p><h2 id="more-h">הפעילויות האחרות שלנו</h2></div>
  <div class="mini-acts">${SERVICES.filter(s => s.key !== cur).map(s => `<a class="mini-act mini-${s.color}" href="${u(s.path)}" data-reveal><span class="act-num"><span>${s.num}</span>${icon(s.icon)}</span><b>${esc(s.name)}</b><small>${esc(s.short)}</small><span class="more">לפרטים${icon('arrow')}</span></a>`).join('')}</div>
</div></section>`;
}

function serviceLd(s) {
  return { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.desc, serviceType: s.name, areaServed: { '@type': 'Country', name: 'ישראל' }, provider: { '@id': SITE.domain + '/#org' }, url: abs(s.path) };
}

function buildForeign() {
  const s = svcBy('foreign');
  const cr = crumbs([{ name: 'עובדים זרים', to: s.path }]);
  const countries = ['סרילנקה', 'תאילנד', 'אוזבקיסטן', 'הודו'];
  const trades = [['טפסנים', 'שלד'], ['ברזלנים', 'שלד'], ['טייחים', 'גמר'], ['רצפים', 'גמר']];
  const body = `${serviceHero(s, cr, 'מחפשים עובדים זרים לבניין?', 'אנחנו הפתרון שלך לכוח אדם איכותי בענף הבנייה בישראל. אנו מתמחים בגיוס עובדים זרים מיומנים לתחום הבנייה, עם ניסיון מוכח ויכולת מוכחת בשטח.')}

<section class="sec" aria-labelledby="trades-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">מקצועות השלד והגמר</p><h2 id="trades-h">אנשי המקצוע שאנחנו מביאים</h2><p>בעלי ניסיון מוכח כטפסנים, ברזלנים, טייחים ורצפים.</p></div>
  <ul class="trades">${trades.map(([t, k]) => `<li data-reveal><b>${t}</b><span>${k}</span></li>`).join('')}</ul>
</div></section>

<section class="sec sec-alt" aria-labelledby="from-h"><div class="wrap split">
  <div class="split-text">
    <p class="eyebrow">מדינות המוצא</p>
    <h2 id="from-h">נבחרים בקפידה במדינת המוצא</h2>
    <p>העובדים שלנו מגיעים ממדינות שבהן מתקיימת בחינה קפדנית לפני ההגעה לישראל. כל עובד עובר סינון מקצועי במדינת המוצא ומגיע עם ניסיון מוכח בבנייה.</p>
    <ul class="ticks">${['כל עובד עובר סינון מקצועי במדינת המוצא', 'בעלי ניסיון מוכח כטפסנים, ברזלנים, טייחים ורצפים', 'הצטרף לעשרות קבלנים שכבר נעזרים בנו'].map(t => `<li>${icon('check')}${t}</li>`).join('')}</ul>
  </div>
  <ul class="countries">${countries.map(c => `<li data-reveal>${esc(c)}</li>`).join('')}</ul>
</div></section>

<section class="sec" aria-labelledby="steps-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">איך זה עובד</p><h2 id="steps-h">שלושה צעדים פשוטים</h2></div>
  <ol class="steps">
    <li data-reveal><b>ספר לנו מה צריך</b><span>כמה עובדים, באילו מקצועות, ולאיזה פרויקט.</span></li>
    <li data-reveal><b>אנחנו מאתרים</b><span>עובדים מיומנים שעברו סינון מקצועי במדינת המוצא.</span></li>
    <li data-reveal><b>מתקדמים בפרויקט</b><span>עובדים עם ניסיון מוכח בשטח – בלי כאב ראש.</span></li>
  </ol>
</div></section>

<section class="sec sec-tight" aria-labelledby="faq-h"><div class="wrap">
  <a class="faq-box" href="${esc(SITE.faqUrl)}" target="_blank" rel="noopener" data-reveal>${icon('question')}<span><b id="faq-h">שאלות ותשובות על העסקת עובדים זרים</b><small>ריכזנו את השאלות שקבלנים שואלים אותנו הכי הרבה.</small></span>${icon('arrow', 'route-arrow')}<span class="sr"> (נפתח בחלון חדש)</span></a>
</div></section>

${contactSection('foreign', 'רוצה עובדים לפרויקט? השאר פרטים')}
${otherServices('foreign')}`;
  add(s.path, page({ path: s.path, title: s.seoTitle, desc: s.desc, body, ld: [serviceLd(s), cr.ld], image: 'assets/img/og.jpg', bodyClass: 'svc svc-yellow' }), 0.9);
}

function buildPlacement() {
  const s = svcBy('placement');
  const cr = crumbs([{ name: 'השמת כוח אדם מקצועי', to: s.path }]);
  const why = [
    ['הבנה עמוקה של התחום', 'אנחנו מגיעים מהשטח. מבינים את הדרישות. מדברים את השפה.'],
    ['דיוק בגיוס', 'לא נמליץ על מועמד אם הוא לא באמת מתאים.'],
    ['שירות עם לב', 'אצלנו כל מועמד וכל קבלן מקבל יחס אישי, חם ואכפתי.'],
    ['חיבור מהיר וחכם', 'תהליכים אוטומטיים, בוטים, סינון ראשוני חכם ושירות אנושי מהיר – אתה מקבל תוצאות בלי כאב ראש.'],
  ];
  const roles = [['מנהלי עבודה מוסמכים', 'ההתמחות שלנו: ניסיון מוכח בביצוע וניהול בשטח'], ['מהנדסי ביצוע', 'לפרויקטים בכל רחבי הארץ'], ['מנהלי פרויקטים', 'ועוד תפקידי מפתח באתר']];
  const body = `${serviceHero(s, cr, 'השמה עם לב, דיוק ותוצאה', 'בענף שבו כל בורג קובע, אנחנו מאמינים שהדבר החשוב ביותר באתר הוא האדם. אנחנו לא רק משדכים קורות חיים למשרות – אנחנו יוצרים חיבורים מדויקים בין אנשי מקצוע מעולים לבין פרויקטים שזקוקים להם באמת, בכל רחבי הארץ.')}

<section class="sec" aria-labelledby="roles-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">את מי אנחנו משבצים</p><h2 id="roles-h">אנשי המפתח של האתר</h2></div>
  <ul class="roles">${roles.map(([t, d]) => `<li data-reveal><b>${t}</b><span>${d}</span></li>`).join('')}</ul>
</div></section>

<section class="sec sec-alt" aria-labelledby="doors-h"><div class="wrap">
  <h2 id="doors-h" class="sr">שתי דלתות</h2>
  <div class="doors">
    <div class="door door-red" data-reveal><p class="door-ic">${icon('helmet')}</p><h3>צריך עובד מקצועי לפרויקט שלך?</h3><p>תקבל 2–3 מועמדים מסוננים שמתאימים בול.</p><a class="btn btn-red" href="${wa('placement')}" target="_blank" rel="noopener">${icon('chat')}ספר לנו מה צריך</a></div>
    <div class="door door-dark" data-reveal><p class="door-ic">${icon('briefcase')}</p><h3>מחפש משרה?</h3><p>שלח לנו פרטים – ותן לנו לדייק לך את הקריירה.</p><div class="door-btns"><a class="btn btn-light" href="${u('משרות-חדשות/')}">למשרות הפתוחות${icon('arrow')}</a><a class="btn btn-wa" href="${wa('job')}" target="_blank" rel="noopener">${icon('chat')}שליחת פרטים</a></div></div>
  </div>
</div></section>

<section class="sec" aria-labelledby="why-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">למה דווקא אנחנו?</p><h2 id="why-h">ארבע סיבות</h2></div>
  <ul class="why">${why.map(([t, d], i) => `<li data-reveal><span class="why-n">0${i + 1}</span><b>${t}</b><span>${d}</span></li>`).join('')}</ul>
  <p class="pull" data-reveal>אנחנו מאמינים בקשרים שמחזיקים לאורך זמן, ולא רק בגיוס מהיר. כי כשיש התאמה אמיתית – כל הפרויקט רץ חלק.</p>
</div></section>

${contactSection('placement', 'צריך איש מקצוע, או מחפש משרה? השאר פרטים')}
${otherServices('placement')}`;
  add(s.path, page({ path: s.path, title: s.seoTitle, desc: s.desc, body, ld: [serviceLd(s), cr.ld], bodyClass: 'svc svc-red' }), 0.9);
}

function buildContractors() {
  const s = svcBy('contractors');
  const cr = crumbs([{ name: 'חיבור קבלנים למזמיני עבודה', to: s.path }]);
  const body = `${serviceHero(s, cr, 'הקבלן מתמקד בביצוע.<br>אנחנו מוצאים לו את הפרויקט הבא.', 'אנשים טובים משמשת כמחלקת המכירות של קבלני מפתח וקבלני משנה. ההתקשרות החוזית היא מול הקבלן המבצע, ואנחנו אחראים לאיתור הפרויקט ולחיבור המדויק בין הצדדים.')}

<section class="sec" aria-labelledby="sides-h"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">שני צדדים, חיבור אחד</p><h2 id="sides-h">את מי אנחנו מחברים</h2></div>
  <div class="doors">
    <div class="door door-blue" data-reveal><p class="door-ic">${icon('doc')}</p><h3>ליזם ולמזמין העבודה</h3><p>היזם מחפש קבלן איכותי שעומד בזמנים. פנה אלינו ונעזור לך לאתר את הקבלן המתאים.</p><a class="btn btn-blue" href="${wa('contractors', 'שלום יורם, הגעתי דרך האתר. יש לי פרויקט ואני מחפש קבלן מתאים.')}" target="_blank" rel="noopener">${icon('chat')}יש לי פרויקט</a></div>
    <div class="door door-dark" data-reveal><p class="door-ic">${icon('helmet')}</p><h3>לקבלן מפתח ולקבלן משנה</h3><p>הקבלן מחפש יזם רציני עם דרישות ברורות והתחייבות אמיתית. אתה מתמקד בביצוע – ואנחנו מוצאים עבורך את הפרויקט הבא.</p><a class="btn btn-light" href="${wa('contractors', 'שלום יורם, הגעתי דרך האתר. אני קבלן ומחפש את הפרויקט הבא.')}" target="_blank" rel="noopener">${icon('chat')}אני קבלן ומחפש עבודה</a></div>
  </div>
</div></section>

<section class="sec sec-alt" aria-labelledby="db-h"><div class="wrap split">
  <div class="split-text">
    <p class="eyebrow">המאגר שלנו</p>
    <h2 id="db-h">אלפי קבלנים. פרויקטים רבים. חיבור מדויק.</h2>
    <p>מאגר הנתונים שלנו מכיל אלפי קבלנים ופרויקטים רבים. אנו מתמחים בחיבור בין הקבלנים לפרויקטים המתאימים.</p>
    <p>בעשור האחרון עזרנו להרבה מאוד קבלנים ומזמיני עבודה לסגור חוזים – ביעילות, בהוגנות ובתוצאה שכולם מרוצים ממנה.</p>
    <p class="small-note">${icon('doc')}<a href="${u('terms/')}">תקנון איתור קבלן עבור מזמין העבודה</a></p>
  </div>
  <blockquote class="big-quote" data-reveal><p>למדנו לאורך השנים שכמעט כל פער במו"מ ניתן לגישור – כשיש רצון טוב ושני צדדים רציניים.</p><footer>${esc(SITE.person)}</footer></blockquote>
</div></section>

<section class="sec" aria-labelledby="ca-h"><div class="wrap">
  <div class="sec-head sec-head-row"><div><p class="eyebrow">מהבלוג</p><h2 id="ca-h">על קבלנים, יזמים ומה שביניהם</h2></div><a class="btn btn-ghost" href="${u('מאמרים/')}">לכל המאמרים${icon('arrow')}</a></div>
  <div class="agrid">${['7-big-things-a-start-up-must-have-to-succeed', '9-steps-to-starting-a-business', 'how-to-make-extra-money'].map(sl => articleCard(ARTICLES.find(a => a.slug === sl))).join('')}</div>
</div></section>

${contactSection('contractors', 'יש לך פרויקט, או שאתה קבלן? השאר פרטים')}
${otherServices('contractors')}`;
  add(s.path, page({ path: s.path, title: s.seoTitle, desc: s.desc, body, ld: [serviceLd(s), cr.ld], bodyClass: 'svc svc-blue' }), 0.9);
}

// --- משרות ---
function buildJobs() {
  const p = 'משרות-חדשות/';
  const cr = crumbs([{ name: 'משרות חדשות', to: p }]);
  const jobLd = JOBS.filter(j => j.posted).map(j => ({
    '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title, description: `<p>${esc(j.text)}</p>`, datePosted: j.posted,
    employmentType: 'FULL_TIME', hiringOrganization: { '@type': 'Organization', name: SITE.name, sameAs: SITE.domain + '/', logo: abs('assets/img/logo.png') },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.location.replace(/^אזור /, ''), addressCountry: 'IL' } },
  }));
  const body = `<section class="phero phero-red phero-slim"><div class="wrap">${cr.html}
  <h1>משרות חדשות בענף הבניין</h1>
  <p class="lead">מנהלי עבודה, מהנדסי ביצוע ומנהלי פרויקטים. מחפש משרה? שלח לנו פרטים – ותן לנו לדייק לך את הקריירה.</p>
</div></section>
<section class="sec"><div class="wrap jobs-layout">
  <div>
    <h2 class="list-h">${JOBS.length === 1 ? 'משרה פתוחה' : `${JOBS.length} משרות פתוחות`}</h2>
    <div class="jobs">${JOBS.map(jobCard).join('')}</div>
    <p class="muted">לא מצאת משרה שמתאימה לך? שלח פרטים בכל זאת – משרות חדשות נכנסות כל הזמן, ולא כולן מתפרסמות.</p>
  </div>
  <aside class="side-box" aria-label="למעסיקים">
    <p class="door-ic">${icon('person')}</p>
    <h2>מגייס לפרויקט?</h2>
    <p>תקבל 2–3 מועמדים מסוננים שמתאימים בול.</p>
    <a class="btn btn-red" href="${u('השמת-כא-לענף-הבניין/')}">השמת כוח אדם מקצועי${icon('arrow')}</a>
  </aside>
</div></section>
${contactSection('job', 'מחפש משרה? השאר פרטים')}`;
  add(p, page({ path: p, title: 'משרות חדשות – מנהלי עבודה ומהנדסי ביצוע | אנשים טובים', desc: 'משרות פתוחות בענף הבניין: מנהלי עבודה, מהנדסי ביצוע ומנהלי פרויקטים. מחפש משרה? שלח פרטים ונדייק לך את הקריירה.', body, ld: [...jobLd, cr.ld], bodyClass: 'jobs-page' }), 0.8);
}

// --- מאמרים ---
function articleBody(a) {
  return a.paragraphs.map(p => typeof p === 'string' ? `<p>${esc(p)}</p>` : `<ol>${p.list.map(li => `<li>${esc(li)}</li>`).join('')}</ol>`).join('\n');
}

function buildArticles() {
  const p = 'מאמרים/';
  const cr = crumbs([{ name: 'מאמרים', to: p }]);
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}
  <h1>מאמרים מהשטח</h1>
  <p class="lead">סיפורים, תובנות ושאלות שעולות בפגישות בין קבלנים ליזמים – מאת ${esc(SITE.person)}, בענף הבניין מאז ${SITE.since}.</p>
</div></section>
<section class="sec"><div class="wrap"><div class="agrid agrid-all">${ARTICLES.map(articleCard).join('')}</div></div></section>`;
  add(p, page({ path: p, title: 'מאמרים על קבלנים, יזמים וניהול פרויקטים | אנשים טובים', desc: 'מאמרים של יורם ארנון מהשטח: הצעות מחיר, דוח אפס, סדר באתר, שיתוף פעולה בין יזם לקבלן ועוד.', body, ld: [cr.ld], bodyClass: 'articles-page' }), 0.7);

  ARTICLES.forEach((a, i) => {
    const ap = `מאמרים/${a.slug}/`;
    const c2 = crumbs([{ name: 'מאמרים', to: p }, { name: a.title, to: ap }]);
    const others = ARTICLES.filter(x => x !== a).slice(0, 3);
    const shareText = `${a.title} – ${abs(ap)}`;
    const body2 = `<article class="post">
  <header class="post-head"><div class="wrap wrap-narrow">${c2.html}
    <p class="acard-tag">${esc(a.tag)} · ${readLabel(readMin(a))}</p>
    <h1>${esc(a.title)}</h1>
    <p class="byline">${MARK}<span><b>${esc(SITE.person)}</b><small>בענף הבניין מאז ${SITE.since}</small></span></p>
  </div></header>
  <div class="wrap wrap-narrow post-body">
${articleBody(a)}
    <div class="share" aria-label="שיתוף">
      <span>שתף:</span>
      <a class="btn btn-wa btn-sm" href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener">${icon('chat')}וואטסאפ</a>
      <button class="btn btn-ghost btn-sm" type="button" data-copy="${esc(abs(ap))}">${icon('link')}העתקת קישור</button>
    </div>
    <aside class="author" aria-label="על הכותב">${MARK}<div><b>${esc(SITE.person)}</b><p>בענף הבניין מאז ${SITE.since}. מחבר בין קבלנים ליזמים, מגייס עובדים זרים ומשבץ מנהלי עבודה – <a href="${u('about-1/')}">עוד עליי</a>.</p></div></aside>
  </div>
</article>
<section class="sec sec-alt" aria-labelledby="rel-h"><div class="wrap">
  <div class="sec-head"><h2 id="rel-h">מאמרים נוספים</h2></div>
  <div class="agrid">${others.map(articleCard).join('')}</div>
</div></section>`;
    const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.excerpt, inLanguage: 'he-IL', mainEntityOfPage: abs(ap), image: abs('assets/img/og.jpg'), author: { '@type': 'Person', name: SITE.person, url: abs('about-1/') }, publisher: { '@id': SITE.domain + '/#org' } };
    add(ap, page({ path: ap, title: `${a.title} | מאמרים – אנשים טובים`, desc: a.excerpt, body: body2, ld: [ld, c2.ld], type: 'article', bodyClass: 'post-page' }), 0.6);
  });
}

// --- אודות ---
function buildAbout() {
  const p = 'about-1/';
  const cr = crumbs([{ name: 'אודות', to: p }]);
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}
  <div class="about-hero"><div class="about-mark">${MARK}</div><div><p class="eyebrow">אודות אנשים טובים</p><h1>${esc(ABOUT.title)}</h1><p class="lead">${esc(ABOUT.lead)}</p></div></div>
</div></section>
<section class="sec"><div class="wrap wrap-narrow prose">
  ${ABOUT.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}
  <div class="depts">${ABOUT.departments.map((d, i) => `<a class="dept ${i ? 'mini-red' : 'mini-yellow'}" href="${u(d.to)}"><b>${esc(d.title)}</b><span>${esc(d.text)}</span><span class="more">לפרטים${icon('arrow')}</span></a>`).join('')}</div>
  ${ABOUT.more.map(t => `<p>${esc(t)}</p>`).join('')}
  <p><a class="btn btn-blue" href="${u('חיבור-קבלנים-למזמיני-עבודה/')}">חיבור קבלנים למזמיני עבודה${icon('arrow')}</a></p>
</div></section>
<section class="facts" aria-label="במספרים"><div class="wrap facts-grid">${FACTS.map(f => `<div class="fact"><b>${esc(f.big)}</b><span>${esc(f.small)}</span></div>`).join('')}</div></section>`;
  const ld = { '@context': 'https://schema.org', '@type': 'AboutPage', name: ABOUT.title, url: abs(p), about: { '@id': SITE.domain + '/#org' } };
  add(p, page({ path: p, title: 'אודות – נעים מאוד, שמי יורם | אנשים טובים', desc: 'יורם ארנון, בענף הבניין מאז 1995: מאות עסקאות בפרויקטים גדולים, מחלקת עובדים זרים, מחלקת השמת כוח אדם מקצועי, וחיבור קבלנים למזמיני עבודה.', body, ld: [ld, cr.ld], bodyClass: 'about-page' }), 0.7);
}

// --- כל השירותים ---
function buildServicesHub() {
  const p = 'שירותים/';
  const cr = crumbs([{ name: 'שירותים', to: p }]);
  const extra = [
    { to: 'משרות-חדשות/', icon: 'briefcase', t: 'משרות חדשות', d: 'משרות פתוחות למנהלי עבודה ואנשי מקצוע.' },
    { href: SITE.faqUrl, icon: 'question', t: 'שאלות ותשובות', d: 'כל מה ששואלים אותנו על העסקת עובדים זרים.' },
    { to: 'מאמרים/', icon: 'doc', t: 'מאמרים', d: 'סיפורים ותובנות מהשטח.' },
  ];
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}
  <h1>השירותים שלנו</h1>
  <p class="lead">שלוש פעילויות לענף הבניין, כל אחת עם מחלקה משלה – ומאחוריהן אותו ניסיון מהשטח.</p>
</div></section>
<section class="sec"><div class="wrap"><div class="acts">${SERVICES.map(serviceTeaser).join('')}</div></div></section>
<section class="sec sec-alt"><div class="wrap"><div class="mini-acts">${extra.map(e => `<a class="mini-act" href="${esc(e.href || u(e.to))}"${e.href ? ' target="_blank" rel="noopener"' : ''} data-reveal><span class="act-num">${icon(e.icon)}</span><b>${esc(e.t)}</b><small>${esc(e.d)}</small><span class="more">כניסה${icon('arrow')}</span></a>`).join('')}</div></div></section>`;
  add(p, page({ path: p, title: 'השירותים שלנו – עובדים זרים, השמה וחיבור קבלנים | אנשים טובים', desc: 'עובדים זרים למקצועות השלד והגמר, השמת מנהלי עבודה ומהנדסי ביצוע, ואיתור פרויקטים וקבלנים. כל השירותים של אנשים טובים לענף הבניין.', body, ld: [cr.ld], bodyClass: 'services-page' }), 0.8);
}

// --- פרויקטים ---
function buildProjects() {
  const p = 'פרויקטים/';
  const cr = crumbs([{ name: 'פרויקטים', to: p }]);
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}
  <h1>פרויקטים</h1>
  <p class="lead">תמונות מהשטח: שלד, גמר והדמיות. לחיצה על תמונה פותחת אותה בגדול.</p>
</div></section>
<section class="sec"><div class="wrap">
  <ul class="gallery" data-gallery>${GALLERY.map((g, i) => `<li id="p${i + 1}"><a href="${img(g.img, 1400)}" data-full="${img(g.img, 1400)}" data-alt="${esc(g.alt)}"><img src="${img(g.img, 600)}" alt="${esc(g.alt)}" width="${Math.min(g.w, 600)}" height="${Math.round(Math.min(g.w, 600) * g.h / g.w)}" loading="lazy" decoding="async"></a></li>`).join('')}</ul>
</div></section>
<div class="lightbox" data-lightbox hidden role="dialog" aria-modal="true" aria-label="תצוגת תמונה">
  <button class="lb-close" type="button" data-lb="close" aria-label="סגירה">${icon('close')}</button>
  <button class="lb-prev" type="button" data-lb="prev" aria-label="התמונה הקודמת">${icon('arrow')}</button>
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lb-next" type="button" data-lb="next" aria-label="התמונה הבאה">${icon('arrow')}</button>
</div>`;
  add(p, page({ path: p, title: 'פרויקטים – תמונות מהשטח | אנשים טובים', desc: 'תמונות מפרויקטים בענף הבניין: שלד, גמר והדמיות של בנייני מגורים.', body, ld: [cr.ld], bodyClass: 'projects-page' }), 0.5);
}

// --- צור קשר ---
function buildContact() {
  const p = 'contact/';
  const cr = crumbs([{ name: 'צור קשר', to: p }]);
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}
  <h1>צור קשר</h1>
  <p class="lead">📞 דבר איתנו. 💬 או פשוט שלח הודעה, ואנחנו כבר נדאג לכל השאר.</p>
</div></section>
${contactSection('other', 'השאר פרטים ונחזור אליך')}`;
  const ld = { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'צור קשר', url: abs(p), about: { '@id': SITE.domain + '/#org' } };
  add(p, page({ path: p, title: 'צור קשר – אנשים טובים | 050-8224522', desc: 'דבר איתנו: 050-8224522, וואטסאפ או מייל. בן גמליאל 10, תל אביב. עובדים זרים, השמת מנהלי עבודה וחיבור קבלנים ויזמים.', body, ld: [ld, ORG, cr.ld], cta: false, bodyClass: 'contact-page' }), 0.8);
}

// --- דפים משפטיים ---
function prose(blocks) {
  return blocks.map(b => typeof b === 'string' ? `<p>${esc(b)}</p>` : b.h ? `<h2>${esc(b.h)}</h2>` : `<ul>${b.list.map(li => `<li>${esc(li)}</li>`).join('')}</ul>`).join('\n');
}
function legal(p, name, title, desc, blocks) {
  const cr = crumbs([{ name, to: p }]);
  const body = `<section class="phero phero-slim"><div class="wrap">${cr.html}<h1>${esc(name)}</h1></div></section>
<section class="sec"><div class="wrap wrap-narrow prose">${prose(blocks)}</div></section>`;
  add(p, page({ path: p, title, desc, body, ld: [cr.ld], cta: false, bodyClass: 'legal' }), 0.3);
}
function buildLegal() {
  legal('terms/', 'תנאי שימוש', 'תנאי שימוש ותקנון איתור קבלן | אנשים טובים', 'תנאי השימוש באתר אנשים טובים ותקנון איתור קבלן עבור מזמין העבודה – אביבית ארנון נכסים בע"מ.', TERMS);
  legal('privacy/', 'מדיניות פרטיות', 'מדיניות פרטיות | אנשים טובים', 'איזה מידע נאסף באתר אנשים טובים, למה, ואיך פונים אלינו בנושא פרטיות.', [
    `האתר מופעל על ידי ${SITE.legalName} (ח.פ. ${SITE.companyId}), ${SITE.address.street}, ${SITE.address.city}. אנחנו מכבדים את הפרטיות שלך, ולכן האתר בנוי כך שיאסוף כמה שפחות.`,
    { h: 'מה האתר אוסף' },
    'האתר עצמו לא שומר שום פרט שאתה מקליד. טופס "השאר פרטים" מכין הודעה בדפדפן שלך, ושולח אותה אלינו רק כשאתה בוחר לשלוח בוואטסאפ או במייל. מה שנשלח אלינו הוא מה שכתבת: שם, טלפון, הנושא ומה שבחרת להוסיף.',
    'אין באתר עוגיות פרסום או מעקב. הגדרות הנגישות שבחרת (למשל גודל טקסט) נשמרות בדפדפן שלך בלבד, כדי שלא תצטרך לבחור אותן שוב.',
    { h: 'שירותים חיצוניים' },
    { list: [
      'הגופנים באתר נטענים מ-Google Fonts.',
      'שליחה בוואטסאפ עוברת דרך WhatsApp, ושליחה במייל עוברת דרך תוכנת המייל שלך. על המידע שעובר דרכם חלה גם מדיניות הפרטיות שלהם.',
      'קישורים לעמוד שאלות ותשובות, לפייסבוק ולמפות מובילים לאתרים אחרים, שיש להם מדיניות משלהם.',
    ] },
    { h: 'מה אנחנו עושים עם הפנייה' },
    'אנחנו משתמשים בפרטים רק כדי לחזור אליך ולטפל בפנייה: התאמת עובדים, מועמדים, משרות או פרויקטים. לא נמכור את הפרטים ולא נעביר אותם לאחרים, חוץ ממה שנדרש לטיפול בפנייה שלך (למשל, הצגת מועמד למעסיק בהסכמתו) או ממה שהחוק מחייב.',
    { h: 'עיון, תיקון ומחיקה' },
    `רוצה לדעת איזה מידע יש לנו עליך, לתקן אותו או לבקש למחוק אותו? פנה אלינו: ${SITE.phone} או ${SITE.email}.`,
    `עדכון אחרון: ${TODAY.split('-').reverse().join('.')}.`,
  ]);
  legal('accessibility/', 'הצהרת נגישות', 'הצהרת נגישות | אנשים טובים', 'הצהרת הנגישות של אתר אנשים טובים: ההתאמות שבוצעו, ופרטי רכז הנגישות.', [
    'אנחנו רואים חשיבות רבה בהנגשת האתר לכלל האוכלוסייה, לרבות אנשים עם מוגבלות, ופועלים כדי לאפשר לכל אדם לגלוש באתר בנוחות, בכבוד, בשוויון ובעצמאות.',
    'האתר נבנה בהתאם להנחיות התקן הישראלי ת"י 5568, המבוסס על הנחיות WCAG 2.1 ברמה AA.',
    { h: 'ההתאמות באתר' },
    { list: [
      'ניווט מלא באמצעות מקלדת, עם סימון ברור של הרכיב שבפוקוס, וקישור "דלג לתוכן הראשי" בראש כל דף.',
      'תפריט נגישות (הכפתור העגול בפינת המסך): הגדלה והקטנה של הטקסט, ניגודיות גבוהה, הדגשת קישורים ועצירת אנימציות.',
      'האתר מכבד את הגדרת "הפחתת תנועה" של מערכת ההפעלה.',
      'תיאור טקסטואלי לתמונות, היררכיה נכונה של כותרות ותוויות לכל שדות הטופס.',
      'צבעי טקסט ורקע בניגודיות שעומדת בדרישות, ואתר שמתאים את עצמו לטלפון, לטאבלט ולמחשב.',
    ] },
    { h: 'מה עוד לא מושלם' },
    'עמוד השאלות והתשובות, עמוד הפייסבוק ומפות גוגל הם אתרים חיצוניים, ואינם באחריותנו. אם נתקלת בבעיה כלשהי באתר, נשמח לשמוע ולתקן.',
    { h: 'רכז הנגישות' },
    `${SITE.person} · טלפון ${SITE.phone} · מייל ${SITE.email} · ${SITE.address.street}, ${SITE.address.city}.`,
    `ההצהרה עודכנה ב-${TODAY.split('-').reverse().join('.')}.`,
  ]);
}

// --- 404 ומפת ההפניות מהאתר הישן ---
// כל כתובת שהייתה באתר הישן (כולל הגרסה בערבית /t-ar-jo/) ממשיכה לעבוד: או דף באותה כתובת, או הפניה קבועה.
const OLD_LEAF_SAME = ['עובדים-זרים', 'השמת-כא-לענף-הבניין', 'משרות-חדשות', 'about-1', 'שירותים', 'פרויקטים', 'מאמרים', 'contact', 'terms', 'privacy', 'accessibility', ...ARTICLES.map(a => 'מאמרים/' + a.slug)];
const REDIRECTS = []; // [from, to]
GALLERY.forEach((g, i) => REDIRECTS.push(['פרויקטים/' + g.old + '/', 'פרויקטים/#p' + (i + 1)]));
REDIRECTS.push(['t-ar-jo/', '']);
OLD_LEAF_SAME.forEach(x => REDIRECTS.push(['t-ar-jo/' + x + '/', x + '/']));
GALLERY.forEach((g, i) => REDIRECTS.push(['t-ar-jo/פרויקטים/' + g.old + '/', 'פרויקטים/#p' + (i + 1)]));

// באתר החי אין בדפי ההפניה noindex: גוגל מתייחס להפניה מיידית (0 שניות) כהפניה קבועה ומעביר את הערך לדף החדש,
// ו-noindex היה אומר לו למחוק את הכתובת בלי להעביר (הודעת Search Console, 14.12.2026).
function redirectPage(to) {
  const target = abs(to.split('#')[0]) + (to.includes('#') ? '#' + to.split('#')[1] : '');
  const local = u(to);
  return `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8">
<title>הדף עבר – אנשים טובים</title>
${INDEXABLE ? '' : '<meta name="robots" content="noindex, follow">\n'}<link rel="canonical" href="${target}">
<meta http-equiv="refresh" content="0; url=${local}">
<script>location.replace(${JSON.stringify(local)});</script>
</head><body><p>הדף עבר. <a href="${local}">להמשך לחץ כאן</a>.</p></body></html>
`;
}

function build404() {
  const map = Object.fromEntries(REDIRECTS.map(([f, t]) => [f.replace(/\/$/, ''), t]));
  const body = `<section class="phero phero-slim nf"><div class="wrap">
  <p class="eyebrow">שגיאה 404</p>
  <h1>הדף הזה לא נמצא</h1>
  <p class="lead">אולי הקישור ישן, ואולי הייתה טעות הקלדה. הנה הדרכים הכי מהירות להמשיך:</p>
  <ul class="router-list">${ROUTER.map(r => `<li><a class="route route-${r.color}" href="${u(r.to)}">${icon(r.icon)}<span>${esc(r.label)}</span>${icon('arrow', 'route-arrow')}</a></li>`).join('')}</ul>
  <p><a class="btn btn-dark" href="${u('')}">לדף הבית${icon('arrow')}</a></p>
</div></section>
<script>(function(){var b=${JSON.stringify(BASE)},m=${JSON.stringify(map)};var p=decodeURIComponent(location.pathname);if(p.indexOf(b)===0)p=p.slice(b.length);p=p.replace(/\\/+$/,'');if(m[p]!==undefined){location.replace(b+m[p]);return;}if(p.indexOf('t-ar-jo')===0){location.replace(b);}})();</script>`;
  return page({ path: '404.html', title: 'הדף לא נמצא | אנשים טובים', desc: 'הדף לא נמצא.', body, noindex: true, cta: false, bodyClass: 'nf-page' });
}

// ---------- כתיבה לדיסק ----------
function rmrf(d) { if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true }); }
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
function writePage(p, html) {
  const file = p.endsWith('.html') ? path.join(OUT, p) : path.join(OUT, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

rmrf(OUT);
copyDir(path.join(SRC, 'assets'), path.join(OUT, 'assets'));
ASSET_V.css = hash(path.join(SRC, 'assets/css/style.css'));
ASSET_V.js = hash(path.join(SRC, 'assets/js/main.js'));

buildHome(); buildForeign(); buildPlacement(); buildContractors(); buildJobs(); buildArticles(); buildAbout(); buildServicesHub(); buildProjects(); buildContact(); buildLegal();
for (const pg of PAGES) writePage(pg.path, pg.html);
for (const [from, to] of REDIRECTS) writePage(from, redirectPage(to));
writePage('404.html', build404());

// sitemap + robots + קבצי GitHub Pages
const sm = PAGES.filter(p => p.inSitemap).map(p => `  <url><loc>${abs(p.path)}</loc><lastmod>${TODAY}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), INDEXABLE ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE.domain}/sitemap.xml\n` : `# סגור לגוגל עד יום המעבר (אז בונים עם --mode=live)\nUser-agent: *\nDisallow: /\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
if (MODE === 'live' || MODE === 'interim') fs.writeFileSync(path.join(OUT, 'CNAME'), new URL(SITE.domain).host + '\n');

console.log(`נבנה: ${PAGES.length} דפים, ${REDIRECTS.length} הפניות מכתובות ישנות · מצב ${MODE} · בסיס ${BASE} · ${INDEXABLE ? 'פתוח לגוגל' : 'סגור לגוגל (noindex)'}`);
