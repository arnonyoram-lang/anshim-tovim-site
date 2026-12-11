// מצלם את cover.html לתמונה 1640×856 (המידה שפייסבוק ממליץ לתמונת רקע של דף).
// הרצה: node פייסבוק/render-cover.mjs   → פייסבוק/תמונת-רקע.png
// משתמש ב־Edge (או Chrome) במצב בלי חלון, עם פרופיל זמני – לא נוגע בדפדפן של יורם.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const exe = browsers.find(b => fs.existsSync(b));
if (!exe) throw new Error('לא נמצא Edge או Chrome');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-'));
const out = path.join(DIR, 'תמונת-רקע.png');
const tmp = path.join(profile, 'cover.png'); // הדפדפן לא כותב לנתיב בעברית – מצלמים לתיקייה זמנית ומעתיקים
execFileSync(exe, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--user-data-dir=${profile}`, '--window-size=1640,856', '--virtual-time-budget=8000',
  '--allow-file-access-from-files', `--screenshot=${tmp}`, pathToFileURL(path.join(DIR, 'cover.html')).href,
], { stdio: 'inherit' });
fs.copyFileSync(tmp, out);
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* הדפדפן עוד מחזיק קבצים – התיקייה הזמנית תימחק לבד */ }
console.log('נשמר:', out);
