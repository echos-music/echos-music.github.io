/* =========================================================================
   Echos Music — un player unico per Spotify, YouTube, YouTube Music, Amazon Music
   Vanilla JS, nessun build. Funziona come PWA su telefono e laptop.
   ========================================================================= */

// Puoi pre-impostare qui i Client ID (altrimenti si inseriscono dalla pagina Account).
const CONFIG = {
  spotifyClientId: '',
  googleClientId: '581828282689-pk8v9grmdl9pvgug1s79ns07eqoukrve.apps.googleusercontent.com',
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get: (k, d = null) => { try { const v = localStorage.getItem('onda.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => localStorage.setItem('onda.' + k, JSON.stringify(v)),
  del: k => localStorage.removeItem('onda.' + k),
};
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const loadScript = src => new Promise((res, rej) => {
  if ($(`script[src="${src}"]`)) return res();
  const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s);
});

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

const SRC = {
  spotify: { name: 'Spotify', color: '#1ed760' },
  ytmusic: { name: 'YouTube Music', color: '#ff0055' },
  youtube: { name: 'YouTube', color: '#ff3b30' },
  podcast: { name: 'Podcast', color: '#f59e0b' },
  amazon: { name: 'Amazon Music', color: '#25d1da' },
  demo: { name: 'Demo', color: '#a78bfa' },
  local: { name: 'Sul telefono', color: '#a9e48d' },
  echos: { name: 'Echos', color: '#f0c4c7' },
  reco: { name: 'Consigliato', color: '#d8c0f5' },
};
const LOGOS = {
  spotify: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-1a.6.6 0 1 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.6.3.9zm1.2-2.7a.8.8 0 0 1-1 .3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 1 1-.5-1.5c3.7-1.1 8.3-.6 11.4 1.4.4.2.5.7.2 1zm.1-2.8C14.6 9 9.4 8.8 6.3 9.7a.9.9 0 1 1-.5-1.8c3.5-1 9.3-.8 13 1.4a.9.9 0 0 1-.9 1.6z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  ytmusic: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15.5a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zm0-10a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm-1.5 6.6V9.9l3.6 2.1z"/></svg>',
  amazon: '<svg viewBox="0 0 24 24"><path d="M4 15.5c4.6 2.7 10.6 2.9 15.6.4.4-.2.8.3.4.6-4.6 3.4-11.5 3.4-16.3-.3-.3-.3 0-.8.3-.7zm15.8-.9c.4.5-.1 3-1.4 4.1-.2.2-.4.1-.3-.2.3-.9 1-2.8.6-3.3-.3-.4-2-.2-2.8-.1-.2 0-.3-.2 0-.3 1.4-1 3.5-.7 3.9-.2zM14 4.3c1.8 0 3 1 3 3.1v5.4h-1.8l-.2-1a3.5 3.5 0 0 1-2.9 1.3c-1.7 0-2.8-1-2.8-2.6 0-2.3 2-3 5.4-3.1V7c0-1-.5-1.4-1.4-1.4-.8 0-1.4.4-1.6 1.1l-1.8-.2C10.2 5 11.8 4.3 14 4.3zm.6 4.6c-1.9.1-3 .5-3 1.6 0 .7.5 1.1 1.2 1.1 1.2 0 1.8-1 1.8-2.2z"/></svg>',
};

const G_LOGO = '<svg viewBox="0 0 48 48" class="g-logo"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
const G_LOGO_SM = G_LOGO.replace('class="g-logo"', 'class="g-logo sm"');

/* ------------------------------------------------------------------ art */
function genGradient(seed) {
  const h = hash(seed), a = h % 360, b = (a + 40 + (h >> 8) % 80) % 360;
  return `linear-gradient(135deg, hsl(${a} 75% 55%), hsl(${b} 70% 35%))`;
}
function thumb(item, cls = '') {
  if (item?.image) return `<div class="thumb ${cls}" style="background-image:url('${esc(item.image)}')"></div>`;
  const letter = esc((item?.title || item?.name || '♪').trim()[0] || '♪');
  return `<div class="thumb gen ${cls}" style="background:${genGradient(item?.title || item?.name || 'x')}">${letter}</div>`;
}
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
const ic = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICON = {
  chev: ic('M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z'),
  sync: ic('M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z'),
  playc: ic('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z'),
  palette: ic('M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z'),
  eq: ic('M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z'),
  queue: ic('M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z'),
  cloud: ic('M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z'),
  info: ic('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z'),
  heart: ic('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'),
  thumb: ic('M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z'),
  spark: ic('M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z'),
  mic: ic('M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z'),
  logout: ic('M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z'),
  refresh: ic('M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'),
  close: ic('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'),
  link: ic('M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z'),
  vol: ic('M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'),
  mute: ic('M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z'),
  share: ic('M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z'),
  more: ic('M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'),
  add: ic('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z'),
  upload: ic('M5 20h14v-2H5v2zm0-10h4v6h6v-6h4l-7-7-7 7z'),
  phone: ic('M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm0 18H7V5h10v14z'),
  trash: ic('M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z'),
  offline: ic('M23.64 7c-.45-.34-4.93-4-11.64-4-1.5 0-2.89.19-4.15.48L18.18 13.8 23.64 7zm-6.6 8.22L3.27 1.44 2 2.72l2.05 2.06C1.91 5.76.59 6.82.36 7l11.63 14.49.01.01.01-.01 3.9-4.86 3.32 3.32 1.27-1.27-3.46-3.46z'),
  shuffle: ic('M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z'),
};

/* ------------------------------------------------------------------ preferenze */
const THEMES = {
  rosa:  { name: 'Rosa',   primary: '#f0c4c7', on: '#44191d', c: '#6e3438', onc: '#ffdadb', sec: '#4e3c3e', ter: '#56552f' },
  oliva: { name: 'Oliva',  primary: '#d9d79f', on: '#2f2f0c', c: '#56552f', onc: '#f4f1c6', sec: '#46443a', ter: '#6e3438' },
  verde: { name: 'Neon',   primary: '#a9e48d', on: '#0f2a05', c: '#2f5a22', onc: '#c8f7b0', sec: '#37432f', ter: '#56552f' },
  blu:   { name: 'Notte',  primary: '#b8c9f2', on: '#142449', c: '#34466e', onc: '#dbe2ff', sec: '#3d4150', ter: '#4d4f2f' },
  viola: { name: 'Viola',  primary: '#d8c0f5', on: '#2e1747', c: '#533b70', onc: '#efdbff', sec: '#463e4f', ter: '#56552f' },
};
const PREF_DEFAULT = { theme: 'rosa', glass: true, dyn: true, podcast: true, showMix: true, showQuick: true, showPodcast: true };
const prefs = { ...PREF_DEFAULT, ...store.get('prefs', {}) };
function setPref(k, v) { prefs[k] = v; store.set('prefs', prefs); if (k === 'theme' || k === 'glass') applyTheme(); }
// La rifrazione vera (filtro SVG dietro al vetro) funziona solo nei browser Chromium (Chrome, Edge, Android)
if (navigator.userAgentData?.brands?.some(b => /Chromium/.test(b.brand))) document.documentElement.classList.add('lg-refract');
function applyTheme() {
  document.body.classList.toggle('glass', !!prefs.glass);
  const t = THEMES[prefs.theme] || THEMES.rosa, r = document.documentElement.style;
  r.setProperty('--primary', t.primary); r.setProperty('--on-primary', t.on); r.setProperty('--primary-c', t.c);
  r.setProperty('--on-primary-c', t.onc); r.setProperty('--secondary-c', t.sec); r.setProperty('--tertiary-c', t.ter);
}
applyTheme();

async function dominantColor(item) {
  const fallback = () => { const h = hash(item?.title || 'x') % 360; return hslToRgb(h, .7, .5); };
  if (!item?.image) return fallback();
  try {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = item.image;
    await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let best = null, bestScore = -1;
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
      const score = sat * (max / 255) * (max > 40 ? 1 : 0);
      if (score > bestScore) { bestScore = score; best = [r, g, b]; }
    }
    return best || fallback();
  } catch { return fallback(); }
}
// Three vivid, distinct colours from the artwork, for the liquid aurora (falls back to a hue triad).
async function artPalette(item) {
  const triad = h => [hslToRgb(h, .75, .6), hslToRgb((h + 50) % 360, .7, .55), hslToRgb((h + 300) % 360, .7, .6)];
  if (!item?.image) return triad(hash(item?.title || 'x') % 360);
  try {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = item.image;
    await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data, buckets = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max < 45) continue;
      const sat = (max - min) / max; if (sat < .2) continue;
      const hue = rgbHue(r, g, b), key = Math.round(hue / 30) % 12;
      const e = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, w: 0 };
      const w = sat * (max / 255); e.n++; e.w += w; e.r += r * w; e.g += g * w; e.b += b * w; buckets.set(key, e);
    }
    const top = [...buckets.values()].sort((a, b) => b.w - a.w).slice(0, 3).map(e => boost([e.r / e.w, e.g / e.w, e.b / e.w]));
    const base = top[0] ? rgbHue(...top[0]) : hash(item.title) % 360;
    const fill = triad(base);
    while (top.length < 3) top.push(fill[top.length]);
    return top;
  } catch { return triad(hash(item.title || 'x') % 360); }
}
function rgbHue(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min; if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
// Lift dark/dull colours so the aurora always glows.
function boost([r, g, b]) { const m = Math.max(r, g, b) || 1, k = Math.max(1, 200 / m); return [r, g, b].map(v => Math.min(255, Math.round(v * k))); }

function hslToRgb(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
}

/* ============================================================ SPOTIFY */
const Spotify = {
  scopes: 'user-read-private user-read-email user-library-read playlist-read-private playlist-read-collaborative user-top-read user-read-recently-played streaming user-read-playback-state user-modify-playback-state',
  get clientId() { return store.get('spotifyClientId') || CONFIG.spotifyClientId; },
  get redirect() { return location.origin + location.pathname; },
  get connected() { return !!store.get('sp.token'); },

  async login() {
    if (!this.clientId) { toast('Inserisci prima il Client ID di Spotify'); return; }
    const verifier = [...crypto.getRandomValues(new Uint8Array(48))].map(b => ('0' + b.toString(16)).slice(-2)).join('');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    sessionStorage.setItem('sp.verifier', verifier);
    const p = new URLSearchParams({ response_type: 'code', client_id: this.clientId, scope: this.scopes, redirect_uri: this.redirect, code_challenge_method: 'S256', code_challenge: challenge, state: 'spotify' });
    location.href = 'https://accounts.spotify.com/authorize?' + p;
  },
  async handleCallback() {
    const q = new URLSearchParams(location.search);
    if (q.get('state') !== 'spotify') return false;
    history.replaceState(null, '', location.pathname + '#/accounts');
    if (q.get('error')) { toast('Accesso Spotify annullato'); return true; }
    const body = new URLSearchParams({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: this.redirect, client_id: this.clientId, code_verifier: sessionStorage.getItem('sp.verifier') || '' });
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!r.ok) { toast('Errore login Spotify'); return true; }
    this.saveToken(await r.json());
    toast('Spotify collegato ✓');
    return true;
  },
  saveToken(t) {
    const old = store.get('sp.token') || {};
    store.set('sp.token', { access: t.access_token, refresh: t.refresh_token || old.refresh, exp: Date.now() + (t.expires_in - 60) * 1000 });
  },
  async token() {
    const t = store.get('sp.token'); if (!t) return null;
    if (Date.now() < t.exp) return t.access;
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: this.clientId }) });
    if (!r.ok) { this.logout(); toast('Sessione Spotify scaduta, ricollegati'); return null; }
    this.saveToken(await r.json());
    return store.get('sp.token').access;
  },
  async api(path, opts = {}) {
    const tok = await this.token(); if (!tok) throw new Error('not connected');
    const r = await fetch('https://api.spotify.com/v1' + path, { ...opts, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    if (r.status === 204) return null;
    if (!r.ok) throw Object.assign(new Error('Spotify ' + r.status), { status: r.status });
    return r.json();
  },
  logout() { store.del('sp.token'); store.del('sp.me'); Data.reset(); },
  norm(t) {
    if (!t || !t.id) return null;
    return { id: 'sp:' + t.id, source: 'spotify', title: t.name, artist: (t.artists || []).map(a => a.name).join(', '), album: t.album?.name, image: t.album?.images?.[0]?.url, duration: (t.duration_ms || 0) / 1000, uri: t.uri, spId: t.id };
  },
  async me() { let m = store.get('sp.me'); if (!m) { m = await this.api('/me'); store.set('sp.me', m); } return m; },
  async playlists() {
    const d = await this.api('/me/playlists?limit=50');
    return d.items.filter(Boolean).map(p => ({ id: p.id, source: 'spotify', name: p.name, image: p.images?.[0]?.url, owner: p.owner?.display_name, count: p.tracks?.total ?? p.items?.total }));
  },
  async playlistTracks(id) {
    if (id === 'liked') { const d = await this.api('/me/tracks?limit=50'); return d.items.map(i => this.norm(i.track)).filter(Boolean); }
    let d;
    try { d = await this.api(`/playlists/${id}/tracks?limit=100`); }
    catch { d = await this.api(`/playlists/${id}/items?limit=100`); }
    return d.items.map(i => this.norm(i.track || i.item)).filter(Boolean);
  },
  async top() { const d = await this.api('/me/top/tracks?limit=20&time_range=short_term'); return d.items.map(t => this.norm(t)).filter(Boolean); },
  async recent() {
    const d = await this.api('/me/player/recently-played?limit=30'); const seen = new Set();
    return d.items.map(i => this.norm(i.track)).filter(t => t && !seen.has(t.id) && seen.add(t.id));
  },
  async search(q) { const d = await this.api(`/search?type=track&limit=20&q=${encodeURIComponent(q)}`); return d.tracks.items.map(t => this.norm(t)).filter(Boolean); },
};

/* Spotify gratuito: niente login, l'utente incolla i link (playlist, album, brani, artisti)
   e Echos li suona con il player ufficiale di Spotify incorporato. */
const SpotifyLinks = {
  KINDS: { playlist: 'Playlist', album: 'Album', track: 'Brano', artist: 'Artista', show: 'Podcast', episode: 'Episodio' },
  all() { return store.get('sp.links', []); },
  parse(text) {
    const m = String(text).match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|spotify:)(playlist|album|track|artist|show|episode)[\/:]([A-Za-z0-9]{10,})/);
    return m ? { kind: m[1], sid: m[2] } : null;
  },
  async add(text) {
    const p = this.parse(text); if (!p) return null;
    const id = `link:${p.kind}:${p.sid}`;
    if (this.all().some(l => l.id === id)) return 'dup';
    let meta = {};
    try { meta = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${p.kind}/${p.sid}`)}`).then(r => r.ok ? r.json() : {}); } catch { }
    const item = { id, kind: p.kind, sid: p.sid, name: meta.title || this.KINDS[p.kind], image: meta.thumbnail_url || null };
    store.set('sp.links', [item, ...this.all()]);
    return item;
  },
  remove(id) { store.set('sp.links', this.all().filter(l => l.id !== id)); },
  asPlaylists() { return this.all().map(l => ({ id: l.id, source: 'spotify', name: l.name, image: l.image, owner: this.KINDS[l.kind], link: l })); },
};

/* ============================================================ GOOGLE / YOUTUBE */
const Google = {
  get clientId() { return CONFIG.googleClientId || store.get('googleClientId'); },
  get connected() { return !!store.get('g.token'); },
  _client: null,
  async init() {
    await loadScript('https://accounts.google.com/gsi/client');
    if (this._client) return;
    this._client = google.accounts.oauth2.initTokenClient({
      client_id: this.clientId,
      scope: 'openid email profile https://www.googleapis.com/auth/youtube.readonly',
      callback: r => {
        if (r.error) {
          if (!this._silent) {
            if (r.error === 'access_denied') sheet(`<h3 style="margin:4px 12px 10px;font-family:var(--head)">Google non ha dato il permesso</h3><p style="padding:0 12px;color:var(--muted)">Se hai premuto "Annulla" o non hai spuntato YouTube, riprova e accetta tutti i permessi. Se Google dice che l'app non è verificata, tocca <b>Avanzate</b> e poi <b>Vai a Echos Music</b>: Echos legge soltanto le tue playlist e non può modificare nulla.</p><p style="padding:0 12px 12px"><a href="privacy.html" target="_blank" style="text-decoration:underline">Informativa sulla privacy</a></p>`);
            else toast('Accesso Google annullato');
          }
          this._pending?.reject(r); return;
        }
        store.set('g.token', { access: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 });
        this._pending?.resolve(r.access_token);
      },
      // finestra chiusa o bloccata: senza questo il login restava "appeso"
      error_callback: e => {
        if (!this._silent) toast(e?.type === 'popup_failed_to_open' ? 'Il browser ha bloccato la finestra di Google: consenti i popup e riprova' : 'Accesso Google annullato', 3500);
        this._pending?.reject(e);
      },
    });
  },
  async login(prompt = 'consent') {
    if (!this.clientId) { toast('Inserisci prima il Client ID di Google'); return null; }
    try { await this.init(); } catch { toast('Impossibile caricare il login Google'); return null; }
    return new Promise((resolve, reject) => { this._pending = { resolve, reject }; this._client.requestAccessToken({ prompt }); })
      .then(tok => { store.del('g.me'); Data.reset(); toast('YouTube e YouTube Music collegati ✓'); render(); return tok; })
      .catch(() => null);
  },
  async token() {
    const t = store.get('g.token'); if (!t) return null;
    if (Date.now() < t.exp) return t.access;
    return null; // scaduto: si rinnova al primo tocco (vedi renew)
  },
  // Rinnovo automatico: Google lo permette solo dopo un gesto dell'utente, quindi parte
  // al primo tocco quando l'accesso è scaduto (o sta per scadere). Nessuna domanda se hai già accettato.
  _renewAt: 0,
  async renew() {
    const t = store.get('g.token');
    if (!t || !this.clientId || Date.now() - this._renewAt < 45000) return;
    if (Date.now() < t.exp - 5 * 60000) return;
    this._renewAt = Date.now();
    try { await this.init(); } catch { return; }
    this._silent = true;
    this._pending = {
      resolve: () => { this._silent = false; Google.expired = false; $$('.banner [data-act="g-renew"]').forEach(b => b.closest('.banner').remove()); toast('Sessione YouTube rinnovata ✓', 1400); },
      reject: () => { this._silent = false; },
    };
    this._client.requestAccessToken({ prompt: '' });
  },
  async api(path) {
    const tok = await this.token();
    if (!tok) { Google.expired = true; throw new Error('google expired'); }
    const r = await fetch('https://www.googleapis.com/youtube/v3/' + path, { headers: { Authorization: 'Bearer ' + tok } });
    if (r.status === 401) { store.set('g.token', { ...store.get('g.token'), exp: 0 }); Google.expired = true; throw new Error('google 401'); }
    if (!r.ok) throw Object.assign(new Error('YouTube ' + r.status), { status: r.status });
    return r.json();
  },
  logout() {
    const t = store.get('g.token');
    try { if (t && window.google) google.accounts.oauth2.revoke(t.access); } catch { }
    store.del('g.token'); store.del('g.me'); Data.reset();
  },
  async me() {
    let m = store.get('g.me');
    if (!m) {
      const tok = await this.token(); if (!tok) throw new Error('google expired');
      const u = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + tok } }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      let ch = null; try { ch = (await this.api('channels?part=snippet&mine=true')).items?.[0]?.snippet; } catch { }
      m = { name: u.name || ch?.title, email: u.email, image: u.picture || ch?.thumbnails?.default?.url };
      store.set('g.me', m);
    }
    return m;
  },
  decode(s) { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; },
  isoDur(iso = '') { const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; },
  norm(vid, sn, extra = {}) {
    if (!vid || !sn || sn.title === 'Private video' || sn.title === 'Deleted video') return null;
    let title = this.decode(sn.title), artist = (sn.videoOwnerChannelTitle || sn.channelTitle || '').replace(/ - Topic$/, '');
    const m = title.match(/^(.+?)\s[-–—]\s(.+)$/);
    if (m) { artist = m[1]; title = m[2]; }
    title = title.replace(/\s*[\(\[](official|video|lyric|audio|visualizer|testo|ufficiale|hd|4k)[^\)\]]*[\)\]]/gi, '').trim();
    const th = sn.thumbnails || {};
    const source = extra.source || (sn.categoryId === '10' ? 'ytmusic' : 'youtube');
    return { id: 'yt:' + vid, source, title, artist, image: (th.maxres || th.high || th.medium || th.default)?.url, duration: extra.duration || 0, ytId: vid };
  },
  // Solo musica e podcast: tutto il resto (tutorial, vlog, palestra…) viene scartato.
  PODCAST_RE: /podcast|episodio|episode|\bep\.?\s?\d|puntata|intervista|interview|talk ?show/i,
  classify(sn = {}, durSec = 0) {
    if (sn.categoryId === '10' || / - Topic$/.test(sn.channelTitle || '')) return 'music';
    const text = [sn.title, sn.channelTitle, ...(sn.tags || [])].join(' ');
    if (prefs.podcast && this.PODCAST_RE.test(text)) return 'podcast';
    return null;
  },
  applyKind(t, kind) { t.kind = kind; t.source = kind === 'music' ? 'ytmusic' : 'podcast'; return t; },
  // Aggiunge durata e tipo (musica/podcast) a ogni brano; con keepAll non filtra.
  async withDurations(tracks, keepAll = false) {
    const ids = tracks.map(t => t.ytId);
    for (let i = 0; i < ids.length; i += 50) {
      try {
        const d = await this.api(`videos?part=contentDetails,snippet&id=${ids.slice(i, i + 50).join(',')}`);
        for (const v of d.items) {
          const t = tracks.find(x => x.ytId === v.id);
          if (!t) continue;
          t.duration = this.isoDur(v.contentDetails.duration);
          this.applyKind(t, keepAll ? 'podcast' : this.classify(v.snippet, t.duration));
        }
      } catch { }
    }
    return keepAll ? tracks : tracks.filter(t => t.kind);
  },
  _pt: new Map(),
  async playlists() {
    const d = await this.api('playlists?part=snippet,contentDetails,status&mine=true&maxResults=50');
    const all = d.items.map(p => ({ id: p.id, source: 'youtube', name: this.decode(p.snippet.title), image: (p.snippet.thumbnails.high || p.snippet.thumbnails.medium || p.snippet.thumbnails.default)?.url, owner: p.snippet.channelTitle, count: p.contentDetails.itemCount, podcast: p.status?.podcastStatus === 'enabled' }));
    // Nasconde le playlist che non contengono né musica né podcast
    const checked = await Promise.all(all.map(async p => {
      const tracks = await this.playlistTracks(p.id, p.podcast).catch(() => []);
      if (!tracks.length) return null;
      p.count = tracks.length;
      return p;
    }));
    return checked.filter(Boolean);
  },
  playlistTracks(id, podcast = false) {
    if (!this._pt.has(id)) this._pt.set(id, this._loadTracks(id, podcast).catch(e => { this._pt.delete(id); throw e; }));
    return this._pt.get(id);
  },
  async _loadTracks(id, podcast) {
    if (id === 'liked') {
      const d = await this.api('videos?part=snippet,contentDetails&myRating=like&maxResults=50');
      return d.items.map(v => {
        const t = this.norm(v.id, v.snippet, { duration: this.isoDur(v.contentDetails.duration) });
        return t && this.applyKind(t, this.classify(v.snippet));
      }).filter(t => t && t.kind);
    }
    const d = await this.api(`playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${id}`);
    return this.withDurations(d.items.map(i => this.norm(i.contentDetails.videoId, i.snippet)).filter(Boolean), podcast);
  },
  // Same song, but a version the owner allows to play inside other apps (often the "Topic" audio track).
  async findEmbeddable(t) {
    const d = await this.api(`search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=5&q=${encodeURIComponent(`${t.artist} ${t.title}`)}`);
    const items = d.items.filter(i => i.id.videoId !== t.ytId);
    const topic = items.find(i => /- Topic$/.test(i.snippet.channelTitle));
    return (topic || items[0])?.id.videoId || null;
  },
  // Trova su YouTube la versione audio di un brano del catalogo (salvata, così si cerca una volta sola)
  async resolve(t) {
    const map = store.get('ytmap', {});
    if (map[t.id]) return map[t.id];
    const d = await this.api(`search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=5&q=${encodeURIComponent(`${t.artist} ${t.title}`)}`);
    const norm = s => (s || '').toLowerCase().replace(/[^a-z0-9à-ù]+/g, ' ').trim();
    const items = d.items || [];
    const pick = items.find(i => / - Topic$/.test(i.snippet.channelTitle) && norm(i.snippet.title).includes(norm(t.title).slice(0, 12)))
      || items.find(i => / - Topic$/.test(i.snippet.channelTitle)) || items[0];
    const id = pick?.id?.videoId || null;
    if (id) { const keys = Object.keys(map); if (keys.length > 800) delete map[keys[0]]; map[t.id] = id; store.set('ytmap', map); }
    return id;
  },
  async search(q, musicOnly = true) {
    if (musicOnly) {
      const d = await this.api(`search?part=snippet&type=video&videoEmbeddable=true&maxResults=20&videoCategoryId=10&q=${encodeURIComponent(q)}`);
      return this.withDurations(d.items.map(i => this.norm(i.id.videoId, i.snippet)).filter(Boolean));
    }
    // Podcast: cerca episodi lunghi e tiene solo quelli riconosciuti come podcast
    const d = await this.api(`search?part=snippet&type=video&videoEmbeddable=true&videoDuration=long&maxResults=25&q=${encodeURIComponent(q + ' podcast')}`);
    const tracks = await this.withDurations(d.items.map(i => this.norm(i.id.videoId, i.snippet)).filter(Boolean));
    return tracks.filter(t => t.kind === 'podcast');
  },
};

/* ============================================================ CATALOGO (Deezer)
   Catalogo pubblico gratuito, senza account: serve per consigli, artisti, album e
   suggerimenti di ricerca. L'audio intero arriva poi da YouTube (o anteprima di 30 s). */
const Dz = {
  _mem: new Map(),
  jsonp(path) {
    return new Promise((res, rej) => {
      const cb = '__dz' + Math.random().toString(36).slice(2), s = document.createElement('script');
      const done = () => { delete window[cb]; s.remove(); clearTimeout(timer); };
      const timer = setTimeout(() => { done(); rej(new Error('timeout')); }, 9000);
      window[cb] = d => { done(); d?.error ? rej(new Error(d.error.message || 'deezer')) : res(d); };
      s.onerror = () => { done(); rej(new Error('rete')); };
      s.src = `https://api.deezer.com/${path}${path.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
      document.head.appendChild(s);
    });
  },
  get(path) {
    if (!this._mem.has(path)) this._mem.set(path, this.jsonp(path).catch(e => { this._mem.delete(path); throw e; }));
    return this._mem.get(path);
  },
  track(t, album) {
    const al = t.album || album || {};
    return { id: 'dz:' + t.id, dz: t.id, source: 'reco', kind: 'music', title: t.title_short || t.title, artist: t.artist?.name || '', artistId: t.artist?.id, album: al.title || '', albumId: al.id, duration: t.duration || 0, image: al.cover_xl || al.cover_big || al.cover_medium || null, preview: t.preview || null };
  },
  album(a) { return { id: a.id, title: a.title, artist: a.artist?.name || '', image: a.cover_xl || a.cover_big || a.cover_medium, year: (a.release_date || '').slice(0, 4), type: a.record_type }; },
  artist(a) { return { id: a.id, name: a.name, image: a.picture_xl || a.picture_big || a.picture_medium, fans: a.nb_fan || 0 }; },
  async findArtist(name) {
    const key = 'dz.art.' + name.toLowerCase(), saved = store.get('dzArtists', {});
    if (saved[key]) return saved[key];
    const d = await this.get(`search/artist?q=${encodeURIComponent(name)}&limit=1`);
    const a = d.data?.[0]; if (!a) return null;
    saved[key] = a.id; store.set('dzArtists', saved); return a.id;
  },
  async suggest(q) {
    const e = encodeURIComponent(q);
    const [t, ar, al] = await Promise.all([
      this.get(`search?q=${e}&limit=6`).catch(() => ({ data: [] })),
      this.get(`search/artist?q=${e}&limit=3`).catch(() => ({ data: [] })),
      this.get(`search/album?q=${e}&limit=3`).catch(() => ({ data: [] })),
    ]);
    return { tracks: t.data.map(x => this.track(x)), artists: ar.data.map(x => this.artist(x)), albums: al.data.map(x => this.album(x)) };
  },
};

const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniqBy = (a, k) => { const s = new Set(); return a.filter(x => { const v = k(x); if (s.has(v)) return false; s.add(v); return true; }); };

/* Consigli in base a quello che ascolti: artisti più ascoltati (statistiche),
   brani che ti piacciono e musica del telefono → artisti simili, i loro brani e album. */
const Reco = {
  TTL: 12 * 3600 * 1000,
  _p: null,
  seeds() {
    const score = new Map(), add = (name, w) => { name = (name || '').trim(); if (!name || /sconosciuto/i.test(name)) return; score.set(name, (score.get(name) || 0) + w); };
    const since = Date.now() - 60 * DAY;
    for (const e of Stats.data.ev) { const t = Stats.data.tracks[e.i]; if (e.d > since && t && t.source !== 'demo') add(t.artist, 3); }
    for (const t of store.get('off.g.t.liked', []) || []) if (t.kind === 'music') add(t.artist, 1);
    for (const p of MyLists.all()) for (const t of p.items) add(t.artist, 1);
    return [...score.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 5);
  },
  get(force = false) {
    const c = store.get('reco');
    if (!force && c && Date.now() - c.at < this.TTL && c.v === 2) return Promise.resolve(c);
    return this._p ||= this.build().then(r => { try { store.set('reco', r); } catch { } return r; }).finally(() => { this._p = null; });
  },
  async build() {
    const seeds = this.seeds();
    const chart = await Dz.get('chart/0?limit=20').catch(() => null);
    const out = { v: 2, at: Date.now(), seeds, tracks: [], albums: [], artists: [], because: null, trending: chart ? chart.tracks.data.map(t => Dz.track(t)) : [] };
    const seedPairs = (await Promise.all(seeds.slice(0, 4).map(async n => [await Dz.findArtist(n).catch(() => null), n]))).filter(p => p[0]);
    const seedIds = seedPairs.map(p => p[0]);
    if (!seedIds.length) {
      if (chart) { out.artists = chart.artists.data.map(a => Dz.artist(a)); out.albums = chart.albums.data.map(a => Dz.album(a)); }
      return out;
    }
    const related = (await Promise.all(seedIds.map(id => Dz.get(`artist/${id}/related?limit=10`).then(d => d.data).catch(() => [])))).flat();
    const seedSet = new Set(seedIds);
    // alterna gli artisti simili dei vari seed, così non domina uno solo
    const rel = uniqBy(related.filter(a => !seedSet.has(a.id)), a => a.id).sort((a, b) => (b.nb_fan || 0) - (a.nb_fan || 0));
    out.artists = shuffled(rel.slice(0, 24)).slice(0, 14).map(a => Dz.artist(a));
    const pick = out.artists.slice(0, 8);
    const tops = await Promise.all(pick.map(a => Dz.get(`artist/${a.id}/top?limit=4`).then(d => d.data).catch(() => [])));
    out.tracks = shuffled(tops.flatMap(l => l.slice(0, 3)).map(t => Dz.track(t))).slice(0, 24);
    // album: 2 per artista (escludendo i singoli); l'endpoint non include il nome dell'artista, lo aggiungo io
    const who = [...seedPairs.slice(0, 2), ...pick.slice(0, 5).map(a => [a.id, a.name])];
    const albs = await Promise.all(who.map(([id, name]) => Dz.get(`artist/${id}/albums?limit=8`)
      .then(d => d.data.filter(a => a.record_type !== 'single').slice(0, 2).map(a => Dz.album({ ...a, artist: { name } }))).catch(() => [])));
    out.albums = shuffled(uniqBy(albs.flat(), a => a.id)).slice(0, 12);
    const first = seedIds[0];
    const more = await Dz.get(`artist/${first}/top?limit=12`).then(d => d.data).catch(() => []);
    if (more.length) out.because = { name: seedPairs[0][1], tracks: more.map(t => Dz.track(t)) };
    return out;
  },
};

/* ============================================================ DEMO */
const DEMO = (() => {
  const artists = ['Luna Vale', 'Neon Riviera', 'Marea', 'I Satelliti', 'Aurora Blu', 'Vento Sud'];
  const titles = ['Notti di Vetro', 'Mezzanotte a Milano', 'Onde Lente', 'Cielo Elettrico', 'Polvere di Stelle', 'Sabbia e Neon', 'Ultima Corsa', 'Luci del Porto', 'Respiro', 'Fuori Orario', 'Città Liquida', 'Ritorno al Mare', 'Febbre Gialla', 'Settembre', 'Orbite', 'Velluto'];
  const tracks = titles.map((t, i) => ({ id: 'demo:' + i, source: 'demo', title: t, artist: artists[i % artists.length], duration: 150 + (hash(t) % 90) }));
  const lists = [
    { id: 'chill', name: 'Chill Serale', desc: 'Suoni morbidi per staccare' },
    { id: 'energia', name: 'Energia Pura', desc: 'Per allenarti e correre' },
    { id: 'focus', name: 'Focus', desc: 'Concentrazione senza parole' },
    { id: 'road', name: 'Road Trip', desc: 'Finestrini giù, volume su' },
  ].map((l, i) => ({ ...l, source: 'demo', owner: 'Echos', count: 8, tracks: tracks.slice(i * 3, i * 3 + 8).concat(tracks).slice(0, 8) }));
  return { tracks, lists };
})();

/* ============================================================ ENGINES */
// Each engine: load(track) [starts playing], play(), pause(), seek(sec), setVolume(0..1), state() -> {pos,dur,paused}

const DemoEngine = {
  ctx: null, gain: null, pos: 0, dur: 0, paused: true, timer: null, step: 0, vol: .8,
  ensure() {
    if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); }
    this.gain.gain.value = this.vol * .25; this.ctx.resume();
  },
  load(t) { this.stop(); this.track = t; this.seed = hash(t.title); this.pos = 0; this.dur = t.duration; this.play(); },
  note(freq, len, type = 'sine', vol = 1) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), now = this.ctx.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(.5 * vol, now + .03); g.gain.exponentialRampToValueAtTime(.001, now + len);
    o.connect(g); g.connect(this.gain); o.start(now); o.stop(now + len + .05);
  },
  tick() {
    this.pos += .25; this.step++;
    const scale = [0, 3, 5, 7, 10, 12, 15], root = 196 * Math.pow(2, (this.seed % 7) / 12);
    const prog = [0, 5, 3, 7][Math.floor(this.step / 16) % 4];
    if (this.step % 2 === 0) { const r = hash(this.seed + ':' + this.step) % scale.length; this.note(root * 2 * Math.pow(2, (scale[r] + prog) / 12), .7, 'triangle', .45); }
    if (this.step % 16 === 0) { this.note(root / 2 * Math.pow(2, prog / 12), 4, 'sine', .9); this.note(root * Math.pow(2, (prog + 7) / 12), 4, 'sine', .3); }
    if (this.pos >= this.dur) { this.stop(); Player.onEnded(); }
  },
  play() { this.ensure(); this.paused = false; clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 250); },
  pause() { this.paused = true; clearInterval(this.timer); },
  stop() { this.pause(); },
  seek(s) { this.pos = s; },
  setVolume(v) { this.vol = v; if (this.gain) this.gain.gain.value = v * .25; },
  state() { return { pos: this.pos, dur: this.dur, paused: this.paused }; },
};

const YTEngine = {
  player: null, ready: null, vol: 80,
  init() {
    if (this.ready) return this.ready;
    this.ready = new Promise(res => {
      window.onYouTubeIframeAPIReady = () => {
        this.player = new YT.Player('ytPlayer', {
          width: 320, height: 180,
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1, origin: location.origin, enablejsapi: 1 },
          events: {
            onReady: () => { this.player.setVolume(this.vol); res(); },
            onStateChange: e => {
              if (e.data === YT.PlayerState.PLAYING) { YTEngine.errors = 0; YTEngine.bgPaused = false; }
              // Schermo spento: Chrome/YouTube mettono in pausa il video. Lo segniamo per ripartire
              // da soli quando il telefono si riaccende (a meno che la pausa l'abbia chiesta l'utente).
              if (e.data === YT.PlayerState.PAUSED && document.hidden && Date.now() - YTEngine.userPauseAt > 1500) YTEngine.bgPaused = true;
              if (e.data === YT.PlayerState.ENDED) Player.onEnded();
              Player.sync();
            },
            onError: async e => {
              console.warn('YouTube player error', e.data, Player.current?.ytId);
              // 101/150 = the label blocked playback outside YouTube: look for an embeddable version of the same song.
              const t = Player.current;
              if ((e.data === 101 || e.data === 150) && t && !t.altTried && Google.connected) {
                t.altTried = true;
                const alt = await Google.findEmbeddable(t).catch(() => null);
                if (alt && Player.current === t) { t.ytId = alt; YTEngine.player.loadVideoById(alt); toast('Versione ufficiale bloccata: riproduco la traccia audio'); return; }
              }
              YTEngine.errors = (YTEngine.errors || 0) + 1;
              if (YTEngine.errors >= 3) { YTEngine.errors = 0; toast('Questi video non si possono riprodurre fuori da YouTube'); Player.sync(); return; }
              toast('Video bloccato fuori da YouTube, passo al successivo');
              setTimeout(() => Player.next(), 1200);
            },
          },
        });
      };
      loadScript('https://www.youtube.com/iframe_api');
    });
    return this.ready;
  },
  async load(t) { $('#ytHost').classList.add('show'); await this.init(); this.player.loadVideoById(t.ytId); placeYt(); },
  userPauseAt: 0, bgPaused: false,
  play() { this.bgPaused = false; this.player?.playVideo(); },
  pause() { this.userPauseAt = Date.now(); this.bgPaused = false; this.player?.pauseVideo(); },
  stop() { this.bgPaused = false; try { this.player?.stopVideo(); } catch { } $('#ytHost').classList.remove('show'); },
  seek(s) { this.player?.seekTo(s, true); },
  setVolume(v) { this.vol = v * 100; this.player?.setVolume?.(this.vol); },
  state() {
    const p = this.player; if (!p?.getPlayerState) return { pos: 0, dur: 0, paused: true };
    const st = p.getPlayerState();
    return { pos: p.getCurrentTime() || 0, dur: p.getDuration() || 0, paused: !(st === 1 || st === 3) };
  },
};

// Spotify Premium: Web Playback SDK (audio completo nel browser)
const SpotifySDK = {
  player: null, deviceId: null, last: null, stamp: 0, ready: null, endedFor: null,
  async init() {
    if (this.ready) return this.ready;
    this.ready = new Promise((res, rej) => {
      window.onSpotifyWebPlaybackSDKReady = () => {
        // The SDK exposes window.Spotify.Player; our module-level `Spotify` object is a different binding.
        this.player = new window.Spotify.Player({ name: 'Echos Music', getOAuthToken: cb => Spotify.token().then(cb), volume: .8 });
        this.player.addListener('ready', ({ device_id }) => { this.deviceId = device_id; res(); });
        this.player.addListener('not_ready', () => { this.deviceId = null; });
        ['initialization_error', 'authentication_error', 'account_error'].forEach(ev => this.player.addListener(ev, e => { console.warn(ev, e); rej(e); }));
        this.player.addListener('player_state_changed', s => {
          if (!s) return;
          const prev = this.last;
          this.last = s; this.stamp = Date.now();
          if (s.paused && s.position === 0 && prev && !prev.paused && prev.duration - prev.position < 4000 && this.endedFor !== Player.current?.id) {
            this.endedFor = Player.current?.id; Player.onEnded();
          }
          Player.sync();
        });
        this.player.connect();
      };
      loadScript('https://sdk.scdn.co/spotify-player.js').catch(rej);
      setTimeout(() => rej(new Error('timeout')), 15000);
    });
    return this.ready;
  },
  async load(t) {
    await this.init();
    this.endedFor = null; this.last = null;
    await Spotify.api(`/me/player/play?device_id=${this.deviceId}`, { method: 'PUT', body: JSON.stringify({ uris: [t.uri] }) });
  },
  play() { this.player?.resume(); },
  pause() { this.player?.pause(); },
  stop() { try { this.player?.pause(); } catch { } },
  seek(s) { this.player?.seek(s * 1000); },
  setVolume(v) { this.player?.setVolume(v); },
  state() {
    const s = this.last; if (!s) return { pos: 0, dur: Player.current?.duration || 0, paused: true };
    const pos = s.position + (s.paused ? 0 : Date.now() - this.stamp);
    return { pos: pos / 1000, dur: s.duration / 1000, paused: s.paused };
  },
};

// Spotify Free: embed ufficiale controllabile (anteprima, o brano intero se sei loggato su Spotify nel browser)
const SpotifyEmbed = {
  ctrl: null, ready: null, data: { position: 0, duration: 0, isPaused: true }, endedFor: null,
  init() {
    if (this.ready) return this.ready;
    this.ready = new Promise(res => {
      window.onSpotifyIframeApiReady = api => {
        const el = document.createElement('div'); $('#spEmbed').appendChild(el);
        api.createController(el, { width: '100%', height: 152, uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT' }, c => {
          this.ctrl = c;
          c.addListener('playback_update', e => {
            this.data = e.data;
            if (e.data.duration > 0 && e.data.position >= e.data.duration - 300 && this.endedFor !== Player.current?.id) { this.endedFor = Player.current?.id; Player.onEnded(); }
            Player.sync();
          });
          res();
        });
      };
      loadScript('https://open.spotify.com/embed/iframe-api/v1');
    });
    return this.ready;
  },
  async load(t) { $('#spEmbed').classList.add('show'); await this.init(); this.endedFor = null; this.ctrl.loadUri(t.uri); this.ctrl.play(); },
  play() { this.ctrl?.resume(); },
  pause() { this.ctrl?.pause(); },
  stop() { try { this.ctrl?.pause(); } catch { } $('#spEmbed').classList.remove('show'); },
  seek(s) { this.ctrl?.seek(s); },
  setVolume() { },
  state() { return { pos: this.data.position / 1000, dur: this.data.duration / 1000, paused: this.data.isPaused }; },
};

/* ============================================================ MUSICA SUL TELEFONO
   I file audio importati restano nel telefono (IndexedDB) e si ascoltano anche offline. */
const LocalDB = {
  _db: null,
  open() {
    return this._db ||= new Promise((res, rej) => {
      const r = indexedDB.open('echos-local', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('tracks', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('tracks', mode), st = t.objectStore('tracks'), out = fn(st);
      t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  put(rec) { return this.tx('readwrite', s => s.put(rec)); },
  get(id) { return this.tx('readonly', s => s.get(id)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
  all() { return this.tx('readonly', s => s.getAll()); },
  _urls: new Map(),
  coverUrl(rec) {
    if (!rec.cover) return null;
    if (!this._urls.has(rec.id)) this._urls.set(rec.id, URL.createObjectURL(rec.cover));
    return this._urls.get(rec.id);
  },
  toTrack(rec) {
    return { id: 'local:' + rec.id, localId: rec.id, source: 'local', kind: 'music', title: rec.title, artist: rec.artist, album: rec.album, duration: rec.duration, image: this.coverUrl(rec) };
  },
  async tracks() { return (await this.all()).sort((a, b) => b.added - a.added).map(r => this.toTrack(r)); },
};

// Legge titolo, artista, album e copertina dai tag ID3 (MP3). Per gli altri formati usa il nome del file.
async function readTags(file) {
  const out = {};
  try {
    const head = new DataView(await file.slice(0, 10).arrayBuffer());
    if (head.byteLength < 10 || String.fromCharCode(head.getUint8(0), head.getUint8(1), head.getUint8(2)) !== 'ID3') return out;
    const ver = head.getUint8(3), syncsafe = (d, o) => (d.getUint8(o) << 21) | (d.getUint8(o + 1) << 14) | (d.getUint8(o + 2) << 7) | d.getUint8(o + 3);
    const size = syncsafe(head, 6), buf = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer()), d = new DataView(buf.buffer);
    const text = (b, enc) => {
      if (enc === 0) return new TextDecoder('latin1').decode(b);
      if (enc === 3) return new TextDecoder('utf-8').decode(b);
      if (enc === 2) return new TextDecoder('utf-16be').decode(b);
      return new TextDecoder(b[0] === 0xFE ? 'utf-16be' : 'utf-16le').decode(b[0] === 0xFE || b[0] === 0xFF ? b.subarray(2) : b);
    };
    const clean = s => s.replace(/\0+$/, '').split('\0')[0].trim();
    const skipStr = (b, p, enc) => { // fine di una stringa terminata da zero
      if (enc === 1 || enc === 2) { while (p + 1 < b.length && (b[p] || b[p + 1])) p += 2; return p + 2; }
      while (p < b.length && b[p]) p++; return p + 1;
    };
    const idLen = ver === 2 ? 3 : 4, hdr = ver === 2 ? 6 : 10;
    const MAP = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album' };
    for (let p = 0; p + hdr <= buf.length;) {
      const id = String.fromCharCode(...buf.subarray(p, p + idLen));
      if (!/^[A-Z0-9]+$/.test(id)) break;
      const len = ver === 2 ? (buf[p + 3] << 16) | (buf[p + 4] << 8) | buf[p + 5] : ver === 4 ? syncsafe(d, p + 4) : d.getUint32(p + 4);
      const body = buf.subarray(p + hdr, p + hdr + len);
      if (MAP[id] && body.length > 1) out[MAP[id]] = clean(text(body.subarray(1), body[0]));
      if ((id === 'APIC' || id === 'PIC') && !out.cover && body.length > 10) {
        const enc = body[0]; let q, mime;
        if (id === 'PIC') { mime = 'image/' + String.fromCharCode(...body.subarray(1, 4)).toLowerCase().replace('jpg', 'jpeg'); q = 5; }
        else { q = 1; while (body[q]) q++; mime = new TextDecoder('latin1').decode(body.subarray(1, q)) || 'image/jpeg'; q += 2; }
        q = skipStr(body, q, enc);
        out.cover = new Blob([body.slice(q)], { type: mime.includes('/') ? mime : 'image/' + mime });
      }
      if (len <= 0) break;
      p += hdr + len;
    }
  } catch (e) { console.warn('tag non letti', e); }
  return out;
}
const audioDuration = file => new Promise(res => {
  const a = new Audio(), u = URL.createObjectURL(file);
  const done = v => { URL.revokeObjectURL(u); res(v); };
  a.preload = 'metadata'; a.onloadedmetadata = () => done(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => done(-1);
  setTimeout(() => done(0), 8000); a.src = u;
});

const Local = {
  async import(files) {
    files = [...files].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i.test(f.name));
    if (!files.length) return toast('Nessun file audio selezionato');
    try { await navigator.storage?.persist?.(); } catch { }
    let ok = 0;
    for (const [i, f] of files.entries()) {
      toast(`Importo ${i + 1} di ${files.length}: ${f.name}`, 60000);
      const dur = await audioDuration(f);
      if (dur < 0) continue;   // formato che il telefono non sa riprodurre
      const tags = await readTags(f);
      let title = tags.title, artist = tags.artist;
      if (!title) {
        const base = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').replace(/^\d+[\s.-]+/, '');
        const m = base.match(/^(.+?)\s+[-–—]\s+(.+)$/);
        [artist, title] = m ? [artist || m[1], m[2]] : [artist, base];
      }
      try {
        await LocalDB.put({ id: crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), title: title.trim(), artist: (artist || 'Artista sconosciuto').trim(), album: tags.album || '', duration: dur, added: Date.now() + i, file: f, cover: tags.cover || null, name: f.name, size: f.size });
        ok++;
      } catch (e) { console.error(e); toast('Spazio esaurito sul telefono'); break; }
    }
    toast(ok ? `${ok} ${ok === 1 ? 'brano importato' : 'brani importati'} ✓` : 'Impossibile importare questi file', 3000);
    return ok;
  },
  async remove(localId) {
    await LocalDB.del(localId);
    MyLists.all().forEach(p => { p.items = p.items.filter(x => x.localId !== localId); });
    MyLists.save();
  },
  pick() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac'; inp.multiple = true;
    inp.onchange = async () => { if (await this.import(inp.files)) render(); };
    inp.click();
  },
};

/* ============================================================ LE MIE PLAYLIST (create in Echos) */
const MyLists = {
  _all: null,
  all() { return this._all ||= store.get('mylists', []); },
  save() { store.set('mylists', this.all()); },
  get(id) { return this.all().find(p => p.id === id); },
  create(name) { const p = { id: 'm' + Date.now().toString(36), name, items: [], created: Date.now() }; this.all().unshift(p); this.save(); return p; },
  remove(id) { this._all = this.all().filter(p => p.id !== id); this.save(); },
  rename(id, name) { const p = this.get(id); if (p) { p.name = name; this.save(); } },
  snap(t) { const { id, source, title, artist, album, duration, ytId, uri, spId, kind, localId } = t; return { id, source, title, artist, album, duration, ytId, uri, spId, kind, localId, image: source === 'local' ? null : t.image }; },
  add(id, t) { const p = this.get(id); if (!p) return false; if (p.items.some(x => x.id === t.id)) return 'dup'; p.items.push(this.snap(t)); this.save(); return true; },
  drop(id, trackId) { const p = this.get(id); if (p) { p.items = p.items.filter(x => x.id !== trackId); this.save(); } },
  async tracks(id) {
    const p = this.get(id); if (!p) return [];
    const locals = p.items.some(x => x.source === 'local') ? new Map((await LocalDB.all()).map(r => [r.id, r])) : new Map();
    return p.items.map(x => x.source === 'local' ? (locals.has(x.localId) ? LocalDB.toTrack(locals.get(x.localId)) : null) : { ...x }).filter(Boolean);
  },
  asPlaylists() { return this.all().map(p => ({ id: p.id, source: 'echos', name: p.name, owner: `${p.items.length} ${p.items.length === 1 ? 'brano' : 'brani'}`, image: p.items.find(x => x.image)?.image || null, mine: true })); },
};

const LocalEngine = {
  audio: null, url: null,
  ensure() {
    if (this.audio) return this.audio;
    const a = this.audio = new Audio();
    a.preload = 'auto';
    a.addEventListener('ended', () => Player.onEnded());
    a.addEventListener('play', () => Player.sync()); a.addEventListener('pause', () => Player.sync());
    return a;
  },
  async load(t) {
    const rec = await LocalDB.get(t.localId);
    if (!rec) throw new Error('File non più sul telefono');
    const a = this.ensure();
    if (this.url) URL.revokeObjectURL(this.url);
    a.src = this.url = URL.createObjectURL(rec.file);
    await a.play();
  },
  play() { this.audio?.play().catch(() => { }); },
  pause() { this.audio?.pause(); },
  stop() { this.audio?.pause(); },
  seek(s) { if (this.audio) this.audio.currentTime = s; },
  setVolume(v) { this.ensure().volume = v; },
  state() { const a = this.audio; return a ? { pos: a.currentTime || 0, dur: isFinite(a.duration) ? a.duration : 0, paused: a.paused } : { pos: 0, dur: 0, paused: true }; },
};

// Anteprima di 30 secondi dei brani del catalogo (quando non c'è YouTube collegato)
const PreviewEngine = {
  audio: null, track: null,
  ensure() {
    if (this.audio) return this.audio;
    const a = this.audio = new Audio();
    a.addEventListener('ended', () => Player.onEnded());
    a.addEventListener('play', () => Player.sync()); a.addEventListener('pause', () => Player.sync());
    return a;
  },
  async load(t) {
    this.track = t;
    const a = this.ensure();
    a.src = t.preview || '';
    try { if (!t.preview) throw 0; await a.play(); }
    catch {   // i link delle anteprime scadono: ne chiedo uno nuovo
      const fresh = await Dz.jsonp(`track/${t.dz}`);
      if (!fresh.preview) throw new Error('Anteprima non disponibile');
      t.preview = fresh.preview; a.src = fresh.preview; await a.play();
    }
  },
  play() { this.audio?.play().catch(() => { }); },
  pause() { this.audio?.pause(); },
  stop() { this.audio?.pause(); },
  seek(s) { if (this.audio) this.audio.currentTime = s; },
  setVolume(v) { this.ensure().volume = v; },
  state() { const a = this.audio; return a ? { pos: a.currentTime || 0, dur: isFinite(a.duration) ? a.duration : 30, paused: a.paused } : { pos: 0, dur: 0, paused: true }; },
};

/* ============================================================ TESTI (LRCLIB, gratuito)
   Se c'è la versione sincronizzata, le righe si illuminano a tempo e toccandole si salta lì. */
const Lyrics = {
  on: false, forId: null, lines: null, idx: -1, cache: new Map(),
  clean: s => (s || '').replace(/\s*[\(\[](feat|ft|with|prod)[^\)\]]*[\)\]]/gi, '').replace(/\s*-\s*(remaster|live|radio edit|versione|version).*$/i, '').trim(),
  parse(lrc) {
    const out = [];
    for (const row of lrc.split('\n')) {
      const tags = [...row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)], text = row.replace(/\[[^\]]*\]/g, '').trim();
      for (const m of tags) out.push({ t: +m[1] * 60 + +m[2], text });
    }
    return out.sort((a, b) => a.t - b.t);
  },
  async fetch(t) {
    if (this.cache.has(t.id)) return this.cache.get(t.id);
    const title = this.clean(t.title), artist = (t.artist || '').split(/,| & | feat\.| x /i)[0].trim();
    const get = async url => { const r = await fetch(url); return r.ok ? r.json() : null; };
    let d = null;
    try {
      const qs = `artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}${t.duration ? '&duration=' + Math.round(t.duration) : ''}`;
      d = await get('https://lrclib.net/api/get?' + qs);
      if (!d?.syncedLyrics) {
        const list = await get(`https://lrclib.net/api/search?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`)
          || await get(`https://lrclib.net/api/search?q=${encodeURIComponent(artist + ' ' + title)}`) || [];
        const best = list.find(x => x.syncedLyrics) || list.find(x => x.plainLyrics);
        if (best && (!d || best.syncedLyrics)) d = best;
      }
    } catch { d = null; }
    const res = d ? { synced: d.syncedLyrics ? this.parse(d.syncedLyrics) : null, plain: d.plainLyrics || null, instrumental: d.instrumental } : null;
    this.cache.set(t.id, res); return res;
  },
  toggle(on = !this.on) {
    this.on = on;
    $('#np').classList.toggle('lyrics', on); $('#npLyrics').classList.toggle('on', on);
    $('#npLyricsBox').hidden = !on;
    if (on) { this.forId = null; this.load(Player.current); }
  },
  async load(t) {
    const box = $('#npLyricsBox');
    if (!this.on || !t || this.forId === t.id) return;
    this.forId = t.id; this.lines = null; this.idx = -1;
    if (t.source === 'demo') { box.innerHTML = '<div class="ly-msg">I brani demo non hanno testo.</div>'; return; }
    box.innerHTML = '<div class="ly-msg"><span class="ly-dots"><i></i><i></i><i></i></span>Cerco il testo…</div>';
    const d = await this.fetch(t);
    if (Player.current?.id !== t.id || !this.on) return;
    if (!d) { box.innerHTML = `<div class="ly-msg">Testo non trovato per<br><b>${esc(t.title)}</b></div>`; return; }
    if (d.instrumental) { box.innerHTML = '<div class="ly-msg">♪ Brano strumentale ♪</div>'; return; }
    if (d.synced?.length) {
      this.lines = d.synced;
      box.innerHTML = `<div class="ly-pad"></div>${d.synced.map((l, k) => `<p class="ly-line" data-lt="${l.t}" data-k="${k}">${esc(l.text) || '♪'}</p>`).join('')}<div class="ly-pad"></div><div class="ly-src">Testo: LRCLIB</div>`;
    } else box.innerHTML = `<div class="ly-plain">${esc(d.plain).replace(/\n/g, '<br>')}</div><div class="ly-src">Testo non sincronizzato · LRCLIB</div>`;
    box.scrollTop = 0;
  },
  tick(pos) {
    if (!this.on || !this.lines) return;
    let k = -1; for (let i = 0; i < this.lines.length; i++) { if (this.lines[i].t <= pos + .25) k = i; else break; }
    if (k === this.idx) return;
    this.idx = k;
    const box = $('#npLyricsBox'), ps = box.querySelectorAll('.ly-line');
    ps.forEach((p, i) => { p.classList.toggle('now', i === k); p.classList.toggle('past', i < k); });
    const cur = ps[k]; if (cur && !this.userScroll) box.scrollTo({ top: cur.offsetTop - box.clientHeight * .38, behavior: 'smooth' });
  },
};

/* ============================================================ TIMER DI SPEGNIMENTO */
const Sleep = {
  until: 0, endOfTrack: false,
  set(min) {
    this.until = min > 0 ? Date.now() + min * 60000 : 0; this.endOfTrack = min === -1;
    this.label();
    toast(min === 0 ? 'Timer disattivato' : min === -1 ? 'La musica si ferma a fine brano 🌙' : `La musica si ferma tra ${min} minuti 🌙`, 2200);
  },
  label() {
    const on = !!(this.until || this.endOfTrack), lab = $('#npSleepLab');
    $('#npSleep').classList.toggle('on', on);
    lab.textContent = this.endOfTrack ? 'fine' : this.until ? Math.max(1, Math.ceil((this.until - Date.now()) / 60000)) + '′' : '';
  },
  tick() {
    if (!this.until) return;
    if (Date.now() >= this.until) { this.until = 0; this.stop(); } else this.label();
  },
  stop() {
    // abbassa piano piano il volume, poi pausa
    const v0 = Player.volume; let k = 0;
    const fade = setInterval(() => {
      k++; Player.engine?.setVolume(v0 * Math.max(0, 1 - k / 20));
      if (k >= 20) { clearInterval(fade); Player.engine?.pause(); Player.engine?.setVolume(v0); this.endOfTrack = false; this.label(); Player.sync(); toast('Buonanotte 🌙', 2500); }
    }, 150);
  },
  menu() {
    const opts = [[0, 'Disattiva'], [5, '5 minuti'], [15, '15 minuti'], [30, '30 minuti'], [45, '45 minuti'], [60, '1 ora'], [90, '1 ora e mezza'], [-1, 'Fine del brano']];
    sheet(`<div class="sheet-title" style="margin-top:4px">Ferma la musica tra…</div>${opts.map(([m, n]) => `<button class="sheet-item ${(m === -1 && this.endOfTrack) ? 'on' : ''}" data-act="sleep" data-min="${m}">${m === 0 ? ICON.close : `<svg viewBox="0 0 24 24"><path d="M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z"/></svg>`}<span>${n}</span></button>`).join('')}`);
  },
};

/* ============================================================ RIPRENDI DA DOVE ERI RIMASTO */
const Resume = {
  saved: 0, pending: null,
  snap: t => { const { id, source, title, artist, album, duration, ytId, uri, spId, kind, localId, dz, artistId, albumId, preview } = t; return { id, source, title, artist, album, duration, ytId, uri, spId, kind, localId, dz, artistId, albumId, preview, image: source === 'local' ? null : t.image }; },
  note(p, s) {
    // dopo un "riprendi": appena parte, salta al punto giusto
    if (this.pending && !s.paused && s.dur) { const at = this.pending; this.pending = null; if (at > 5 && at < s.dur - 5) p.engine?.seek(at); }
    if (!p.current || Date.now() - this.saved < 5000) return;
    this.saved = Date.now();
    const from = Math.max(0, p.index - 20), q = p.queue.slice(from, from + 120);
    try { store.set('resume', { q: q.map(this.snap), i: p.index - from, pos: Math.floor(s.pos || 0), from: p.from, at: Date.now() }); } catch { }
  },
  get() { const r = store.get('resume'); return r && r.q?.length && Date.now() - r.at < 30 * DAY ? r : null; },
  async play() {
    const r = this.get(); if (!r) return;
    let q = r.q;
    if (q.some(t => t.source === 'local')) { const m = new Map((await LocalDB.all().catch(() => [])).map(x => [x.id, x])); q = q.map(t => t.source === 'local' && m.has(t.localId) ? LocalDB.toTrack(m.get(t.localId)) : t); }
    this.pending = r.pos;
    const sh = Player.shuffle; Player.shuffle = false;
    await Player.playList(q, Math.min(r.i, q.length - 1), r.from);
    Player.shuffle = sh;
  },
};
const recentTracks = (n = 16) => {
  const seen = new Set(), out = [];
  for (let k = Stats.data.ev.length - 1; k >= 0 && out.length < n; k--) {
    const t = Stats.data.tracks[Stats.data.ev[k].i];
    if (t && t.source !== 'demo' && !seen.has(t.id)) { seen.add(t.id); out.push(t); }
  }
  return out;
};

/* ============================================================ BACKUP */
const Backup = {
  SKIP: /^onda\.(g\.token|g\.me|sp\.token|sp\.me|reco|ytmap|dzArtists)$|^onda\.off\./,
  async export() {
    const data = {};
    for (const k of Object.keys(localStorage)) if (k.startsWith('onda.') && !this.SKIP.test(k)) data[k] = localStorage.getItem(k);
    const blob = new Blob([JSON.stringify({ app: 'Echos Music', v: 1, at: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const name = `echos-backup-${new Date().toISOString().slice(0, 10)}.json`, file = new File([blob], name, { type: 'application/json' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup Echos Music' }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Backup salvato nei Download ✓', 3000);
  },
  pick() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      let j; try { j = JSON.parse(await f.text()); } catch { return toast('Questo file non è un backup di Echos'); }
      if (j?.app !== 'Echos Music' || !j.data) return toast('Questo file non è un backup di Echos');
      const when = new Date(j.at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
      if (!confirm(`Ripristinare il backup del ${when}? Playlist, statistiche e impostazioni attuali verranno sostituite. Non si può annullare.`)) return;
      for (const k of Object.keys(localStorage)) if (k.startsWith('onda.') && !this.SKIP.test(k)) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(j.data)) if (k.startsWith('onda.')) localStorage.setItem(k, v);
      toast('Backup ripristinato ✓'); setTimeout(() => location.reload(), 800);
    };
    inp.click();
  },
};

/* ============================================================ BENVENUTO (primo avvio) */
const Onboarding = {
  steps: [
    { icon: 'logo', title: 'Benvenuto in Echos', text: 'Tutta la tua musica in un posto solo: YouTube Music, Spotify e i brani salvati sul telefono. Solo audio, niente video.' },
    { icon: 'yt', title: 'Collega YouTube Music', text: 'Un solo accesso con Google e trovi le tue playlist e i brani a cui hai messo "Mi piace".', act: 'g-in', btn: 'Accedi con Google' },
    { icon: 'phone', title: 'Ascolta anche offline', text: 'Importa i tuoi MP3 dalla pagina Playlist: restano nell\'app e suonano anche senza internet.' },
    { icon: 'spark', title: 'Fatto per te', text: 'Più ascolti, più i consigli in Home ti somigliano. E ogni 1° dicembre arriva il tuo Wrapped dell\'anno.' },
  ],
  show() {
    if (store.get('onboarded') || location.hash.startsWith('#/s/')) return;
    let i = 0;
    const el = document.createElement('div'); el.className = 'onb'; document.body.appendChild(el);
    const draw = () => {
      const s = this.steps[i], last = i === this.steps.length - 1;
      const ico = s.icon === 'logo' ? '<img src="icon-192.png" alt="">' : s.icon === 'yt' ? G_LOGO : ICON[s.icon];
      el.innerHTML = `<div class="onb-card"><div class="onb-ico ${s.icon}">${ico}</div><h2>${s.title}</h2><p>${s.text}</p>
        ${s.act ? `<button class="g-btn" data-onb="act">${G_LOGO}<span>${s.btn}</span></button>` : ''}
        <div class="onb-dots">${this.steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="onb-row"><button class="btn ghost sm" data-onb="skip">${last ? '' : 'Salta'}</button><button class="btn" data-onb="next">${last ? 'Inizia' : 'Avanti'}</button></div></div>`;
    };
    const close = () => { store.set('onboarded', true); el.remove(); };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-onb]'); if (!b) return;
      if (b.dataset.onb === 'skip') return close();
      if (b.dataset.onb === 'act') { close(); return Google.login(); }
      if (i === this.steps.length - 1) return close();
      i++; draw();
    });
    draw();
  },
};

/* ============================================================ MEDIA SESSION KEEPER
   L'audio vero suona dentro l'iframe di YouTube/Spotify, quindi Android mostrerebbe
   la notifica di YouTube (o niente). Un <audio> silenzioso nella pagina principale fa sì
   che la notifica e il widget della schermata di blocco siano quelli di Echos
   (copertina, titolo, artista, ⏮ ⏯ ⏭) e aiuta a tenere viva la riproduzione in background. */
const Keeper = {
  el: null,
  make() {
    // 10 s di WAV mono 8 kHz quasi silenzioso (ampiezza ±1, impercettibile)
    const rate = 8000, n = rate * 10, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
    const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true);
    d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true);
    d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, i % 2 ? 1 : -1, true);
    const a = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', '');
    return a;
  },
  sync(paused) {
    if (!('mediaSession' in navigator)) return;
    this.el ||= this.make();
    if (Player.engine === LocalEngine || Player.engine === DemoEngine || Player.engine === PreviewEngine) paused = true;   // qui l'audio è già nella pagina
    if (!paused && this.el.paused) this.el.play().catch(() => { });
    else if (paused && !this.el.paused) this.el.pause();
  },
};

/* ============================================================ PLAYER */
const Player = {
  queue: [], index: -1, engine: null, shuffle: store.get('shuffle', false), repeat: store.get('repeat', false), from: '', volume: store.get('volume', .8),
  get current() { return this.queue[this.index]; },

  async engineFor(t) {
    if (t.source === 'demo') return DemoEngine;
    if (t.source === 'local') return LocalEngine;
    if (t.source === 'reco') {
      // brano del catalogo: versione intera da YouTube se collegato, altrimenti anteprima
      if (!t.ytId && Google.connected && await Google.token()) t.ytId = await Google.resolve(t).catch(() => null);
      if (t.ytId) return YTEngine;
      if (!this._previewTold) { this._previewTold = true; toast('Anteprima di 30 secondi: accedi con Google per ascoltare i brani interi', 4000); }
      return PreviewEngine;
    }
    if (t.source === 'youtube' || t.source === 'ytmusic' || t.source === 'podcast') return YTEngine;
    if (t.source === 'spotify') {
      const me = await Spotify.me().catch(() => null);
      if (me?.product === 'premium') {
        try { await SpotifySDK.init(); return SpotifySDK; } catch { /* fall back */ }
      }
      return SpotifyEmbed;
    }
    if (t.ytId) return YTEngine;
    return null;
  },
  async playList(tracks, i = 0, from = '') {
    this.queue = tracks.slice(); this.from = from;
    if (this.shuffle) { const first = this.queue.splice(i, 1)[0]; this.queue.sort(() => Math.random() - .5); this.queue.unshift(first); i = 0; }
    await this.playAt(i);
  },
  async playAt(i) {
    if (i < 0 || i >= this.queue.length) return;
    this.index = i;
    const t = this.current;
    if (!navigator.onLine && t.source !== 'local' && t.source !== 'demo') {
      toast('Sei offline: si possono ascoltare solo i brani salvati sul telefono', 3500);
      const nxt = this.queue.findIndex((x, k) => k > i && x.source === 'local');
      if (nxt > 0) return this.playAt(nxt);
      this.engine?.pause(); return this.sync();
    }
    const eng = await this.engineFor(t);
    if (!eng) { toast('Impossibile riprodurre questo brano'); return; }
    if (this.engine && this.engine !== eng) this.engine.stop();
    this.engine = eng;
    updateNowPlaying(t);
    try { await eng.load(t); eng.setVolume(this.volume); }
    catch (e) {
      console.error(e);
      if (eng === SpotifySDK) { toast('Player Spotify non disponibile, uso l\'anteprima'); this.engine = SpotifyEmbed; await SpotifyEmbed.load(t); }
      else toast('Impossibile riprodurre questo brano');
    }
    this.sync();
  },
  toggle() {
    if (!this.engine) {
      if (Resume.get()) return Resume.play();
      if (mixTracks.length) return this.playList(mixTracks, Math.floor(Math.random() * mixTracks.length), 'Mix infinito');
      return toast('Scegli un brano da ascoltare');
    }
    this.engine.state().paused ? this.engine.play() : this.engine.pause();
    setTimeout(() => this.sync(), 120);
  },
  next() {
    if (!this.queue.length) return;
    if (this.index + 1 < this.queue.length) this.playAt(this.index + 1);
    else if (this.repeat) this.playAt(0);
    else { this.engine?.pause(); this.sync(); }
  },
  prev() {
    if (this.engine && this.engine.state().pos > 4) return this.engine.seek(0);
    this.playAt(Math.max(0, this.index - 1));
  },
  onEnded() {
    if (Sleep.endOfTrack) { Sleep.endOfTrack = false; Sleep.label(); this.engine?.pause(); this.sync(); return toast('Buonanotte 🌙', 2500); }
    this.next();
  },
  // Coda: "riproduci dopo", "aggiungi in coda", sposta, togli
  playNext(t) {
    if (!this.queue.length || this.index < 0) return this.playList([t], 0, 'Coda');
    this.queue.splice(this.index + 1, 0, { ...t }); renderQueue(); toast(`“${t.title}” suonerà dopo ✓`, 1800);
  },
  enqueue(t) {
    if (!this.queue.length || this.index < 0) return this.playList([t], 0, 'Coda');
    this.queue.push({ ...t }); renderQueue(); toast(`Aggiunto in coda ✓`, 1500);
  },
  removeAt(i) { if (i <= this.index) return; this.queue.splice(i, 1); renderQueue(); },
  move(from, to) {
    if (from <= this.index || to <= this.index || from === to) return;
    const [x] = this.queue.splice(from, 1); this.queue.splice(to, 0, x); renderQueue();
  },
  clearUpcoming() { this.queue.splice(this.index + 1); renderQueue(); },
  seekFrac(f) { const s = this.engine?.state(); if (s?.dur) this.engine.seek(f * s.dur); },
  setVolume(v) { this.volume = v; store.set('volume', v); this.engine?.setVolume(v); },
  sync() {
    const s = this.engine?.state() || { pos: 0, dur: this.current?.duration || 0, paused: true };
    const dur = s.dur || this.current?.duration || 0, f = dur ? s.pos / dur : 0;
    for (const [seek, cur, du] of [['#seek', '#tCur', '#tDur'], ['#npSeek', '#npCur', '#npDur']]) {
      const el = $(seek);
      if (!el.dragging) { el.value = f * 1000; el.style.setProperty('--p', f * 100 + '%'); }
      $(cur).textContent = fmt(s.pos); $(du).textContent = fmt(dur);
    }
    $('#miniProgress').style.width = f * 100 + '%';
    Stats.tick(this.current, s.paused);
    const icon = s.paused ? PLAY_SVG : PAUSE_SVG;
    if ($('#btnPlay').dataset.p !== String(s.paused)) {
      $('#btnPlay').dataset.p = String(s.paused);
      $('#btnPlay').innerHTML = icon; $('#npPlay').innerHTML = icon + `<span>${s.paused ? 'Play' : 'Pausa'}</span>`;
    }
    $('#np').classList.toggle('paused', s.paused);
    document.body.classList.toggle('is-paused', s.paused);
    $$('.tr').forEach(r => {
      const on = r.dataset.id === this.current?.id;
      r.classList.toggle('playing', on); r.classList.toggle('paused', on && s.paused);
      const n = r.querySelector('.n'); if (n) n.innerHTML = on ? '<span class="eq"><i></i><i></i><i></i></span>' : n.dataset.n;
    });
    Keeper.sync(s.paused);
    Lyrics.tick(s.pos);
    Resume.note(this, s);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = s.paused ? 'paused' : 'playing';
      try { if (dur) navigator.mediaSession.setPositionState({ duration: dur, position: Math.min(s.pos, dur), playbackRate: 1 }); } catch { }
    }
  },
};

async function updateNowPlaying(t) {
  const bg = t.image ? `url('${t.image}')` : genGradient(t.title);
  $('#plCover').style.background = bg; $('#plCover').style.backgroundSize = 'cover';
  $('#npArt').style.background = bg; $('#npArt').style.backgroundSize = 'cover'; $('#npArt').style.backgroundPosition = 'center';
  $('#npBg').style.background = bg; $('#npBg').style.backgroundSize = 'cover';
  $('#plTitle').textContent = $('#npTitle').textContent = t.title;
  $('#plArtist').textContent = $('#npArtist').textContent = t.artist;
  for (const id of ['#plSrc', '#npSrc']) { $(id).dataset.src = t.source; $(id).textContent = SRC[t.source]?.name || 'Echos'; }
  $('#npFrom').textContent = Player.from || SRC[t.source]?.name || 'Echos';
  document.title = `${t.title} · ${t.artist} — Echos Music`;
  if ('mediaSession' in navigator) {
    let art = t.image;
    // la notifica di Android non sempre legge i blob: per i brani del telefono passo la copertina come data URL
    if (art?.startsWith('blob:')) art = await fetch(art).then(r => r.blob()).then(b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); })).catch(() => null);
    if (Player.current?.id === t.id) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album || SRC[t.source].name, artwork: art ? [{ src: art, sizes: '512x512' }] : [{ src: new URL('icon-512.png', location.href).href, sizes: '512x512', type: 'image/png' }] });
  }
  const open = t.spId ? `https://open.spotify.com/track/${t.spId}` : t.ytId ? (t.source === 'ytmusic' || t.source === 'reco' ? `https://music.youtube.com/watch?v=${t.ytId}` : `https://www.youtube.com/watch?v=${t.ytId}`) : '';
  $('#npOpen').hidden = !open; if (open) $('#npOpen').href = open;
  renderQueue();
  Lyrics.load(t);
  const root = document.documentElement.style;
  if (!prefs.dyn) { root.setProperty('--np-tint', '60, 30, 34'); return; }
  const c = await dominantColor(t);
  // colore scuro e smorzato preso dalla copertina, per lo sfondo della schermata
  const m = Math.max(...c) || 1, k = 110 / m;
  root.setProperty('--np-tint', c.map(v => Math.round(v * k * .8 + 18)).join(', '));
}

/* ============================================================ STATISTICHE */
// Tutto resta sul dispositivo: un "ascolto" conta dopo 30 secondi di riproduzione.
const Stats = {
  data: (() => { const d = store.get('stats', null); return d && d.ev ? d : { tracks: {}, ev: [] }; })(),
  cur: null, last: 0, saved: 0,
  tick(t, paused) {
    const now = Date.now();
    if (!t || paused) { this.last = 0; return; }
    if (this.cur?.id !== t.id) this.cur = { id: t.id, secs: 0, ev: null };
    const dt = this.last ? Math.min(2, (now - this.last) / 1000) : 0;
    this.last = now; this.cur.secs += dt;
    if (!this.cur.ev && this.cur.secs >= Math.min(30, (t.duration || 60) / 2)) {
      const { id, source, title, artist, image, duration, ytId, uri, spId, kind, localId, dz, artistId } = t;
      this.data.tracks[id] = { id, source, title, artist, image: source === 'local' ? null : image, duration, ytId, uri, spId, kind, localId, dz, artistId };
      this.cur.ev = { i: id, d: now, s: 0 };
      this.data.ev.push(this.cur.ev);
      if (this.data.ev.length > 4000) this.data.ev.splice(0, this.data.ev.length - 4000);
      this.addYear(t, now, this.cur.secs, true);
    } else if (this.cur.ev && dt) this.addYear(t, now, dt, false);
    if (this.cur.ev) { this.cur.ev.s = Math.round(this.cur.secs); if (now - this.saved > 10000) this.save(); }
  },
  // Riepilogo per anno (per il Wrapped): non ha il limite dei 4000 ascolti
  year(y) {
    this.data.y ||= {};
    return this.data.y[y] ||= { s: 0, n: 0, tr: {}, ar: {}, mo: Array(12).fill(0), hr: Array(24).fill(0), wd: Array(7).fill(0), dy: {} };
  },
  addYear(t, when, secs, isPlay) {
    if (t.source === 'demo') return;
    const d = new Date(when), Y = this.year(d.getFullYear());
    const artist = (t.artist || 'Sconosciuto').split(/,| feat\.| ft\.| & /i)[0].trim();
    const tr = Y.tr[t.id] ||= [0, 0], ar = Y.ar[artist] ||= [0, 0, null, t.artistId || null];
    if (isPlay) { Y.n++; tr[0]++; ar[0]++; }
    Y.s += secs; tr[1] += secs; ar[1] += secs;
    if (!ar[2] && t.image && t.source !== 'local') ar[2] = t.image;
    if (!ar[3] && t.artistId) ar[3] = t.artistId;
    Y.mo[d.getMonth()] += secs; Y.hr[d.getHours()] += secs; Y.wd[d.getDay()] += secs;
    const k = `${d.getMonth() + 1}-${d.getDate()}`; Y.dy[k] = (Y.dy[k] || 0) + secs;
  },
  // Prima volta con il Wrapped: ricostruisce gli anni dagli ascolti già salvati
  backfill() {
    if (this.data.yv === 1) return;
    this.data.y = {};
    for (const e of this.data.ev) { const t = this.data.tracks[e.i]; if (t) { this.addYear(t, e.d, 0, true); this.addYear(t, e.d, e.s || 0, false); } }
    this.data.yv = 1; this.save();
  },
  save() { this.saved = Date.now(); try { store.set('stats', this.data); } catch { this.data.ev.splice(0, 500); } },
  reset() { this.data = { tracks: {}, ev: [], yv: 1 }; this.cur = null; store.del('stats'); },
};
Stats.backfill();

// Quando il telefono si riaccende, YouTube riparte da dove si era fermato
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !YTEngine.bgPaused || Player.engine !== YTEngine) return;
  YTEngine.bgPaused = false;
  setTimeout(() => YTEngine.play(), 300);
  if (!store.get('bgTip')) {
    store.set('bgTip', true);
    toast('Con lo schermo spento YouTube si mette in pausa. I brani salvati sul telefono continuano a suonare.', 6000);
  }
});
window.addEventListener('pagehide', () => Stats.save());

/* ============================================================ DATA CACHE */
const Data = {
  cache: new Map(),
  reset() { this.cache.clear(); Google._pt.clear(); },
  // Ogni lista scaricata viene salvata sul telefono: senza internet (o con la sessione
  // Google scaduta) Echos mostra l'ultima copia salvata.
  offline: new Set(),
  async get(key, fn) {
    if (this.cache.has(key)) return this.cache.get(key);
    const p = fn().then(v => {
      this.offline.delete(key);
      try { store.set('off.' + key, v); } catch { /* spazio pieno: pazienza */ }
      return v;
    }).catch(e => {
      this.cache.delete(key);
      const saved = store.get('off.' + key);
      if (saved) { this.offline.add(key); return saved; }
      throw e;
    });
    this.cache.set(key, p); return p;
  },
  async playlists() {
    const out = [];
    out.push({ id: 'all', source: 'local', name: 'Sul telefono', owner: 'Ascolto offline', image: null, liked: true });
    out.push(...MyLists.asPlaylists());
    if (Spotify.connected) {
      out.push({ id: 'liked', source: 'spotify', name: 'Brani che ti piacciono', owner: 'Spotify', image: null, liked: true });
      out.push(...await this.get('sp.pl', () => Spotify.playlists()).catch(() => []));
    }
    if (Google.connected) {
      out.push({ id: 'liked', source: 'youtube', name: 'Mi piace su YouTube Music', owner: 'YouTube Music', image: null, liked: true });
      const gpl = await this.get('g.pl', () => Google.playlists()).catch(() => []);
      out.push(...gpl);
      // salva subito anche i brani di ogni playlist, così si vedono anche offline
      if (!this.offline.has('g.pl')) for (const p of gpl) this.get('g.t.' + p.id, () => Google.playlistTracks(p.id, p.podcast)).catch(() => { });
    }
    out.push(...SpotifyLinks.asPlaylists());
    return out;
  },
  async tracksOf(source, id) {
    if (source === 'local') return LocalDB.tracks();
    if (source === 'echos') return MyLists.tracks(id);
    if (source === 'demo') return DEMO.lists.find(l => l.id === id)?.tracks || DEMO.tracks;
    if (source === 'spotify') return this.get('sp.t.' + id, () => Spotify.playlistTracks(id));
    return this.get('g.t.' + id, () => Google.playlistTracks(id));
  },
};

/* ============================================================ VIEWS */
const view = () => $('#view');
let currentTracks = [];   // tracks visible in the current view (for click-to-play)

function trackRows(tracks, from, ctx = '') {
  currentTracks = tracks; currentTracks.from = from; currentTracks.ctx = ctx;
  if (!tracks.length) return '<div class="empty">Nessun brano qui.</div>';
  return `<div class="tracks">${tracks.map((t, i) => `
    <div class="tr" data-i="${i}" data-id="${esc(t.id)}">
      <span class="n" data-n="${i + 1}">${i + 1}</span>
      ${thumb(t)}
      <div class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>
      <span class="src-badge" data-src="${t.source}">${SRC[t.source].name}</span>
      <span class="d">${t.duration ? fmt(t.duration) : ''}</span>
      <button class="ic sm tr-more" data-more="${i}" title="Altro" aria-label="Altre azioni">${ICON.more}</button>
    </div>`).join('')}</div>`;
}

/* ============================================================ CONDIVISIONE
   Link Echos: #/s/t/<videoId>/<dati> per un brano, #/s/p/<dati> per una playlist creata in Echos.
   I dati (titolo, artista…) sono JSON in base64url dentro il link: nessun server. */
const SITE = 'https://echos-music.github.io/';
const b64e = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

const Share = {
  // Cosa condividere per un brano: { title, text, url } oppure null
  track(t) {
    if (t.ytId) return {
      title: `${t.title} · ${t.artist}`,
      text: `🎵 “${t.title}” di ${t.artist} — ascoltalo su Echos Music\n(YouTube Music: https://music.youtube.com/watch?v=${t.ytId})`,
      url: `${SITE}#/s/t/${t.ytId}/${b64e({ t: t.title, a: t.artist, d: t.duration || 0, k: t.kind === 'podcast' ? 'p' : 'm' })}`,
    };
    if (t.spId) return { title: `${t.title} · ${t.artist}`, text: `🎵 “${t.title}” di ${t.artist}`, url: `https://open.spotify.com/track/${t.spId}` };
    // brani del telefono (o demo): si condividono solo titolo e artista, mai il file
    return { title: t.title, text: `🎵 Sto ascoltando “${t.title}” di ${t.artist} su Echos Music` };
  },
  async playlist(source, id) {
    if (source === 'echos') {
      const p = MyLists.get(id); if (!p) return null;
      const items = p.items.filter(x => x.ytId).slice(0, 150);
      if (!items.length) { toast('Si possono condividere solo i brani di YouTube Music: quelli del telefono restano tuoi'); return null; }
      const skipped = p.items.length - items.length;
      if (skipped) toast(`${skipped} ${skipped === 1 ? 'brano del telefono non viene condiviso' : 'brani del telefono non vengono condivisi'}`, 3000);
      return { title: p.name, text: `🎧 Playlist “${p.name}” (${items.length} brani) — ascoltala su Echos Music`, url: `${SITE}#/s/p/${b64e({ n: p.name, i: items.map(x => [x.ytId, x.title, x.artist, x.duration || 0, x.kind === 'podcast' ? 1 : 0]) })}` };
    }
    const p = (await Data.playlists()).find(x => x.source === source && x.id === id);
    if (!p || p.liked || source === 'local' || source === 'demo') return null;
    if (p.link) return { title: p.name, text: `🎧 ${p.name}`, url: `https://open.spotify.com/${p.link.kind}/${p.link.sid}` };
    if (source === 'spotify') return { title: p.name, text: `🎧 Playlist “${p.name}”`, url: `https://open.spotify.com/playlist/${id}` };
    if (source === 'youtube') return { title: p.name, text: `🎧 Playlist “${p.name}” su YouTube Music`, url: `https://music.youtube.com/playlist?list=${id}` };
    return null;
  },
  async send(d) {
    if (!d) return;
    if (navigator.share) {
      try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const txt = d.url ? `${d.text}\n${d.url}` : d.text;
    try { await navigator.clipboard.writeText(txt); toast('Link copiato: incollalo dove vuoi ✓'); }
    catch { prompt('Copia questo link:', d.url || d.text); }
  },
  // Apre un link condiviso
  parse(kind, a, b) {
    try {
      if (kind === 't') {
        const m = b64d(b || '');
        return { kind: 't', tracks: [{ id: 'yt:' + a, source: m.k === 'p' ? 'podcast' : 'ytmusic', kind: m.k === 'p' ? 'podcast' : 'music', ytId: a, title: m.t || 'Brano', artist: m.a || '', duration: m.d || 0, image: ytThumb(a) }] };
      }
      if (kind === 'p') {
        const m = b64d(a || '');
        return { kind: 'p', name: m.n || 'Playlist condivisa', tracks: (m.i || []).map(([y, t, ar, d, pod]) => ({ id: 'yt:' + y, source: pod ? 'podcast' : 'ytmusic', kind: pod ? 'podcast' : 'music', ytId: y, title: t, artist: ar, duration: d, image: ytThumb(y) })) };
      }
    } catch (e) { console.warn(e); }
    return null;
  },
};

/* ============================================================ ARTISTA / ALBUM */
async function viewArtist(id) {
  const v = view();
  v.innerHTML = `<div class="hero"><div class="thumb skeleton" style="border-radius:50%"></div><div><div class="kicker">Artista</div><h1 class="skeleton" style="height:48px;width:240px"></h1></div></div>${'<div class="skeleton" style="height:56px;margin:6px 0"></div>'.repeat(5)}`;
  try {
    const [a, top, albums, rel] = await Promise.all([
      Dz.get(`artist/${id}`), Dz.get(`artist/${id}/top?limit=10`),
      Dz.get(`artist/${id}/albums?limit=30`).catch(() => ({ data: [] })), Dz.get(`artist/${id}/related?limit=12`).catch(() => ({ data: [] })),
    ]);
    if (location.hash !== `#/artist/${id}`) return;
    const ar = Dz.artist(a), tracks = top.data.map(t => Dz.track(t));
    const alb = albums.data.map(x => Dz.album({ ...x, artist: { name: ar.name } }));
    const full = alb.filter(x => x.type !== 'single'), singles = alb.filter(x => x.type === 'single');
    $('#greeting').textContent = ar.name;
    v.innerHTML = `
      <div class="hero artist-hero">${thumb({ image: ar.image, title: ar.name })}<div><div class="kicker">Artista</div><h1>${esc(ar.name)}</h1><p>${ar.fans ? ar.fans.toLocaleString('it-IT') + ' fan' : ''}</p></div></div>
      <div class="actions"><button class="play-btn xl" data-act="play-all">${PLAY_SVG}</button><button class="ic" data-act="shuffle-all" title="Casuale">${ICON.shuffle}</button></div>
      <h2 class="section">Brani più ascoltati</h2>${trackRows(tracks, ar.name)}
      ${full.length ? `<h2 class="section">Album</h2>${albumCards(full)}` : ''}
      ${singles.length ? `<h2 class="section">Singoli ed EP</h2>${albumCards(singles.slice(0, 15))}` : ''}
      ${rel.data.length ? `<h2 class="section">Artisti simili</h2>${artistCards(rel.data.map(x => Dz.artist(x)))}` : ''}`;
  } catch (e) {
    v.innerHTML = `<div class="empty"><h3>Impossibile caricare l'artista</h3>${navigator.onLine ? 'Riprova tra poco.' : 'Sei offline.'}</div>`;
  }
  Player.sync();
}
async function viewAlbum(id) {
  const v = view();
  v.innerHTML = `<div class="hero"><div class="thumb skeleton"></div><div><div class="kicker">Album</div><h1 class="skeleton" style="height:48px;width:240px"></h1></div></div>${'<div class="skeleton" style="height:56px;margin:6px 0"></div>'.repeat(6)}`;
  try {
    const al = await Dz.get(`album/${id}`);
    if (location.hash !== `#/album/${id}`) return;
    const tracks = al.tracks.data.map(t => Dz.track(t, al));
    const tot = tracks.reduce((s, t) => s + t.duration, 0);
    const kind = { single: 'Singolo', ep: 'EP', compile: 'Raccolta' }[al.record_type] || 'Album';
    $('#greeting').textContent = kind;
    v.innerHTML = `
      <div class="hero">${thumb({ image: al.cover_xl || al.cover_big, title: al.title })}<div><div class="kicker">${kind}${al.release_date ? ' · ' + al.release_date.slice(0, 4) : ''}</div><h1>${esc(al.title)}</h1>
        <p><a href="#/artist/${al.artist.id}" class="link-artist">${esc(al.artist.name)}</a> · ${tracks.length} ${tracks.length === 1 ? 'brano' : 'brani'} · ${Math.round(tot / 60)} min</p></div></div>
      <div class="actions"><button class="play-btn xl" data-act="play-all">${PLAY_SVG}</button><button class="ic" data-act="shuffle-all" title="Casuale">${ICON.shuffle}</button></div>
      ${trackRows(tracks, al.title)}`;
  } catch (e) {
    v.innerHTML = `<div class="empty"><h3>Impossibile caricare l'album</h3>${navigator.onLine ? 'Riprova tra poco.' : 'Sei offline.'}</div>`;
  }
  Player.sync();
}

async function viewShared(kind, a, b) {
  const s = Share.parse(kind, a, b);
  if (!s || !s.tracks.length) { view().innerHTML = '<div class="empty"><h3>Link non valido</h3>Il link condiviso sembra incompleto.</div>'; return; }
  const one = s.kind === 't', t0 = s.tracks[0];
  const name = one ? t0.title : s.name;
  view().innerHTML = `
    <div class="hero">${thumb(one ? t0 : { ...t0, title: name })}<div><div class="kicker">${one ? 'Brano' : 'Playlist'} condivis${one ? 'o' : 'a'} · <span class="src-badge" data-src="ytmusic">YouTube Music</span></div><h1>${esc(name)}</h1><p>${one ? esc(t0.artist) : `${s.tracks.length} ${s.tracks.length === 1 ? 'brano' : 'brani'}`}</p></div></div>
    <div class="actions"><button class="play-btn xl" data-act="play-all">${PLAY_SVG}</button>
      ${one ? '' : `<button class="btn tonal sm" data-act="shared-save">${ICON.add} Salva nelle mie playlist</button>`}</div>
    <div id="pltracks">${trackRows(s.tracks, one ? 'Condiviso con te' : name)}</div>`;
  viewShared.last = s;
  Player.sync();
}

/* Menu di un brano: aggiungi a playlist, togli, elimina dal telefono */
function sheet(html) {
  let d = $('#sheet');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'sheet'; d.className = 'sheet';
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    document.body.appendChild(d);
  }
  d.innerHTML = html; if (!d.open) d.showModal();
  return d;
}
function trackMenu(i) {
  const t = currentTracks[i]; if (!t) return;
  const ctx = currentTracks.ctx || '';
  const lists = MyLists.all();
  sheet(`
    <div class="sheet-head">${thumb(t)}<div class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div></div>
    <button class="sheet-item" data-act="q-next" data-i="${i}"><svg viewBox="0 0 24 24"><path d="M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z"/></svg><span>Riproduci dopo</span></button>
    <button class="sheet-item" data-act="q-add" data-i="${i}">${ICON.queue}<span>Aggiungi in coda</span></button>
    <button class="sheet-item" data-act="share-track" data-i="${i}">${ICON.share}<span>Condividi</span></button>
    ${t.artistId ? `<button class="sheet-item" data-act="go-artist" data-i="${i}">${ICON.mic}<span>Vai all'artista</span></button>` : ''}
    ${t.albumId && !location.hash.startsWith('#/album/') ? `<button class="sheet-item" data-act="go-album" data-i="${i}">${ICON.queue}<span>Vai all'album</span></button>` : ''}
    <div class="sheet-sep"></div>
    <div class="sheet-title">Aggiungi a una playlist</div>
    <button class="sheet-item" data-act="pl-new-add" data-i="${i}">${ICON.add}<span>Nuova playlist…</span></button>
    ${lists.map(p => `<button class="sheet-item" data-act="pl-add" data-pl="${esc(p.id)}" data-i="${i}">${ICON.queue}<span>${esc(p.name)}</span><small>${p.items.length}</small></button>`).join('')}
    ${ctx.startsWith('echos:') ? `<div class="sheet-sep"></div><button class="sheet-item" data-act="pl-drop" data-i="${i}">${ICON.close}<span>Togli da questa playlist</span></button>` : ''}
    ${t.source === 'local' ? `<div class="sheet-sep"></div><button class="sheet-item danger" data-act="local-del" data-i="${i}">${ICON.trash}<span>Elimina dal telefono</span></button>` : ''}
    <button class="sheet-item muted" data-act="sheet-close"><span>Annulla</span></button>`);
}
function askName(title, value = '') {
  return new Promise(res => {
    const d = sheet(`<form class="sheet-form" method="dialog"><div class="sheet-title" style="margin-top:4px">${title}</div>
      <input id="sheetName" maxlength="60" placeholder="Nome della playlist" value="${esc(value)}" autocomplete="off">
      <div class="sheet-row"><button class="btn ghost" value="no" type="button" data-act="sheet-close">Annulla</button><button class="btn" value="ok">Salva</button></div></form>`);
    const inp = $('#sheetName'); setTimeout(() => inp.focus(), 50);
    d.querySelector('form').onsubmit = () => { const v = inp.value.trim(); setTimeout(() => res(v || null)); };
    d.addEventListener('close', () => setTimeout(() => res(null), 0), { once: true });
  });
}
// Copertina per "Brani che ti piacciono": gradiente del tema con cuore / pollice
function plThumb(p) {
  if (!p.liked) return thumb({ ...p, title: p.name });
  return `<div class="thumb gen liked" style="background:linear-gradient(150deg, color-mix(in srgb, var(--primary-c) 60%, #fff 6%), color-mix(in srgb, var(--primary) 75%, var(--primary-c)))">${p.source === 'spotify' ? ICON.heart : p.source === 'local' ? ICON.phone : ICON.thumb}</div>`;
}
function plCard(p) {
  return `<a class="card" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${plThumb(p)}<b>${esc(p.name)}</b><small><span class="src-badge" data-src="${p.source}">${SRC[p.source].name}</span> ${esc(p.desc || p.owner || '')}</small><span class="mini-play" data-playlist="${p.source}/${esc(p.id)}">${PLAY_SVG}</span></a>`;
}
function trackCards(tracks, from) {
  const key = 'row' + Math.random().toString(36).slice(2);
  rowStore[key] = { tracks, from };
  return `<div class="row">${tracks.map((t, i) => `<div class="card" data-row="${key}" data-i="${i}">${thumb(t)}<b>${esc(t.title)}</b><small>${esc(t.artist)}</small><span class="mini-play">${PLAY_SVG}</span></div>`).join('')}</div>`;
}
const rowStore = {};
const albumCards = list => `<div class="row">${list.map(a => `<a class="card" href="#/album/${a.id}">${thumb({ ...a, title: a.title })}<b>${esc(a.title)}</b><small>${esc([a.artist, a.year].filter(Boolean).join(' · ') || 'Album')}</small></a>`).join('')}</div>`;
const artistCards = list => `<div class="row artists">${list.map(a => `<a class="artist" href="#/artist/${a.id}">${thumb({ image: a.image, title: a.name })}<b>${esc(a.name)}</b><small>Artista</small></a>`).join('')}</div>`;

async function renderReco(show) {
  const box = $('#recoRows'); if (!box) return;
  const r = await Reco.get().catch(() => null);
  if (!$('#recoRows')) return;
  if (!r) { box.innerHTML = ''; return; }
  const blk = (title, sub, inner, act = '') => `<div class="block"><h2 class="section">${title}<small>${sub}${act}</small></h2>${inner}</div>`;
  const refresh = `<button class="ic sm reco-refresh" data-act="reco-refresh" title="Nuovi consigli">${ICON.refresh}</button>`;
  let h = '';
  const personal = r.seeds.length > 0;
  if (show('music')) {
    if (r.tracks.length) h += blk('Brani consigliati per te', personal ? 'Per i tuoi gusti' : 'Da scoprire', trackCards(r.tracks, 'Consigliati per te'), refresh);
    if (r.albums.length) h += blk(personal ? 'Album per te' : 'Album del momento', personal ? 'Simili a ciò che ascolti' : 'In classifica', albumCards(r.albums));
    if (r.artists.length) h += blk(personal ? 'Artisti che potrebbero piacerti' : 'Artisti del momento', personal ? `Come ${esc(r.seeds.slice(0, 2).join(', '))}` : 'In classifica', artistCards(r.artists));
    if (r.because) h += blk(`Il meglio di ${esc(r.because.name)}`, 'Perché lo ascolti spesso', trackCards(r.because.tracks, r.because.name));
    if (r.trending.length) h += blk('Di tendenza', 'Classifica', trackCards(r.trending, 'Di tendenza'));
  }
  box.innerHTML = h;
  Player.sync();
}
const skeletonRow = () => `<div class="row">${'<div class="card"><div class="thumb skeleton" style="aspect-ratio:1"></div></div>'.repeat(6)}</div>`;

function greeting() { const h = new Date().getHours(); return h < 6 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; }

let homeFilter = 'all', mixTracks = [];
async function viewHome() {
  const anyConn = Spotify.connected || Google.connected;
  const v = view();
  const date = new Date().toLocaleDateString('it-IT', { weekday: 'long', month: 'long', day: 'numeric' });
  const filters = [['all', 'Tutto'], ['music', 'Musica'], ...(prefs.podcast ? [['podcast', 'Podcast']] : []), ['playlist', 'Playlist']];
  if (!filters.some(f => f[0] === homeFilter)) homeFilter = 'all';
  const show = k => homeFilter === 'all' || homeFilter === k;
  v.innerHTML = `
    <div class="chips">${filters.map(([k, n]) => `<button class="chip ${homeFilter === k ? 'on' : ''}" data-home="${k}">${n}</button>`).join('')}</div>
    <div class="hello"><h2>${greeting()}</h2><small>${esc(date)}</small></div>
    ${wrappedBanner('home')}
    ${(() => { const r = !Player.current && Resume.get(); if (!r) return ''; const t = r.q[r.i] || r.q[0]; return `<button class="resume" data-act="resume">${thumb(t)}<span class="resume-t"><small>Riprendi da dove eri rimasto</small><b>${esc(t.title)}</b><span>${esc(t.artist)}${r.pos > 5 ? ' · ' + fmt(r.pos) : ''}</span></span><span class="resume-go">${PLAY_SVG}</span></button>`; })()}
    ${anyConn ? '' : `<div class="banner" style="margin-top:18px"><div><b>Collega la tua musica</b><p>Un solo accesso con Google per YouTube Music. Intanto puoi esplorare i consigli qui sotto.</p></div><button class="g-btn" data-act="g-in">${G_LOGO}<span>Accedi con Google</span></button></div>`}
    ${Google.expired ? `<div class="banner" style="margin-top:18px"><div><b>Sessione scaduta</b><p>Si rinnova da solo al prossimo tocco, oppure premi Rinnova.</p></div><button class="btn" data-act="g-renew">Rinnova</button></div>` : ''}
    ${prefs.showMix && show('music') ? `<div class="mix" id="mix"><div class="mix-bg" id="mixBg"></div>
      <span class="tag">${ICON.spark} Fatto per te</span>
      <h3>Mix infinito</h3>
      <p>Una selezione dei brani che ti piacciono, in ordine sempre diverso.</p>
      <button class="btn" data-act="mix">${PLAY_SVG} Riproduci</button></div>` : ''}
    ${prefs.showQuick && (show('playlist') || show('music')) ? `<div class="block"><h2 class="section">Accesso rapido</h2><div class="quick row" id="quick">${'<div class="qtile skeleton" style="height:230px"></div>'.repeat(3)}</div></div>` : ''}
    <div id="recoRows">${show('music') ? `<div class="block"><h2 class="section">Brani consigliati per te</h2>${skeletonRow()}</div>` : ''}</div>
    <div id="rows">${skeletonRow()}</div>`;
  renderReco(show);
  const pls = await Data.playlists();
  if ($('#quick')) $('#quick').innerHTML = pls.slice(0, 10).map(p => `<a class="qtile" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${plThumb(p)}<b>${esc(p.name)}</b><small>${p.liked ? 'La tua raccolta' : esc(p.owner || SRC[p.source].name)}</small><span class="mini-play" data-playlist="${p.source}/${esc(p.id)}">${PLAY_SVG}</span></a>`).join('');

  const sections = [];
  const recent = recentTracks();
  if (show('music') && recent.length >= 3) sections.push(['Ascoltati di recente', 'Su Echos', Promise.resolve(recent)]);
  if (Spotify.connected && show('music')) {
    sections.push(['Ascoltati di recente', 'Spotify', Data.get('sp.recent', () => Spotify.recent())]);
    sections.push(['I tuoi preferiti del mese', 'Spotify', Data.get('sp.top', () => Spotify.top())]);
  }
  const liked = Google.connected ? Data.tracksOf('youtube', 'liked').catch(() => []) : Promise.resolve([]);
  if (Google.connected && show('music')) sections.push(['Musica che ti piace', 'YouTube Music', liked.then(t => t.filter(x => x.source === 'ytmusic'))]);
  if (Google.connected && prefs.podcast && prefs.showPodcast && show('podcast')) sections.push(['Podcast', 'Solo audio', liked.then(t => t.filter(x => x.kind === 'podcast'))]);

  // Mix: brani che ti piacciono (o demo), copertina del primo come sfondo
  mixTracks = (await liked).filter(x => x.source === 'ytmusic');
  if (!mixTracks.length && Spotify.connected) mixTracks = await Data.get('sp.top', () => Spotify.top()).catch(() => []);
  if (mixTracks.length < 15) {   // il mix si allarga con i brani consigliati (senza bloccare la Home)
    const base = mixTracks;
    Reco.get().then(r => {
      mixTracks = uniqBy([...base, ...r.tracks, ...(r.because?.tracks || []), ...(base.length ? [] : r.trending)], t => t.id);
      const c = mixTracks.find(t => t.image);
      if (c && $('#mixBg') && !$('#mixBg').style.backgroundImage) $('#mixBg').style.backgroundImage = `url('${c.image}')`;
    }).catch(() => { });
  }
  const cover = mixTracks.find(t => t.image);
  if (cover && $('#mixBg')) $('#mixBg').style.backgroundImage = `url('${cover.image}')`;

  let html = '';
  for (const [title, sub, p] of sections) {
    const tracks = await p.catch(() => []);
    if (tracks.length) html += `<div class="block"><h2 class="section">${title}<small>${sub}</small></h2>${trackCards(tracks, title)}</div>`;
  }
  if (show('playlist')) html += `<div class="block"><h2 class="section">Le tue playlist<small>${pls.length}</small></h2><div class="row">${pls.map(plCard).join('')}</div></div>`;
  if (homeFilter === 'podcast' && !html) html = `<div class="empty"><h3>Nessun podcast</h3>Metti "Mi piace" a un episodio su YouTube oppure cercalo in Cerca → Podcast.</div>`;
  if ($('#rows')) $('#rows').innerHTML = html;
  Player.sync();
}

let searchFilter = 'all', searchTimer = null, lastQuery = '';
const GENRES = [['Pop', '#e11d48'], ['Hip-Hop', '#ea580c'], ['Indie italiano', '#7c3aed'], ['Rock', '#b91c1c'], ['Lo-fi', '#0d9488'], ['Elettronica', '#2563eb'], ['Jazz', '#a16207'], ['Classica', '#4d7c0f'], ['Reggaeton', '#db2777'], ['Rap italiano', '#0891b2']];
function viewSearch() {
  view().innerHTML = `
    <div class="search-wrap">
      <div class="search-box"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.2 4.3-1.4 1.4-4.3-4.2A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>
        <input id="q" placeholder="Brani, artisti, album…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(lastQuery)}">
        <button class="ic sm" id="qClear" title="Cancella" ${lastQuery ? '' : 'hidden'}>${ICON.close}</button></div>
      <div class="suggest" id="suggest" hidden></div>
    </div>
    <div class="chips">${[['all', 'Tutti'], ['spotify', 'Spotify'], ['ytmusic', 'YouTube Music'], ['youtube', 'Podcast'], ['amazon', 'Amazon Music']].map(([k, n]) => `<button class="chip ${searchFilter === k ? 'on' : ''}" data-filter="${k}">${n}</button>`).join('')}</div>
    <div id="results"></div>`;
  const q = $('#q');
  q.addEventListener('input', () => {
    $('#qClear').hidden = !q.value;
    clearTimeout(searchTimer); searchTimer = setTimeout(() => showSuggest(q.value), 180);
  });
  q.addEventListener('focus', () => { if (q.value.trim()) showSuggest(q.value); });
  q.addEventListener('keydown', e => {
    const items = $$('#suggest .sg-item'), cur = items.findIndex(x => x.classList.contains('sel'));
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length && !$('#suggest').hidden) {
      e.preventDefault();
      const n = e.key === 'ArrowDown' ? (cur + 1) % items.length : (cur <= 0 ? items.length - 1 : cur - 1);
      items.forEach((x, k) => x.classList.toggle('sel', k === n)); items[n].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Escape') return hideSuggest();
    if (e.key === 'Enter') {
      e.preventDefault(); clearTimeout(searchTimer);
      if (cur >= 0 && !$('#suggest').hidden) return items[cur].click();
      hideSuggest(); runSearch(q.value); q.blur();
    }
  });
  $('#qClear').onclick = () => { q.value = ''; $('#qClear').hidden = true; hideSuggest(); lastQuery = ''; showGenres(); q.focus(); };
  if (lastQuery) runSearch(lastQuery); else showGenres();
  if (matchMedia('(min-width: 721px)').matches) q.focus();
}

/* Suggerimenti mentre scrivi: artisti, album e brani dal catalogo + cose tue (telefono, playlist) */
let sugSeq = 0, sugTracks = [];
const hideSuggest = () => { const s = $('#suggest'); if (s) { s.hidden = true; s.innerHTML = ''; } };
const mark = (text, q) => {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<b>' + esc(text.slice(i, i + q.length)) + '</b>' + esc(text.slice(i + q.length));
};
async function showSuggest(raw) {
  const q = raw.trim(), box = $('#suggest'); if (!box) return;
  if (!q) return hideSuggest();
  const seq = ++sugSeq, ql = q.toLowerCase();
  // le tue cose prima (immediate, anche offline)
  const [locals, pls] = await Promise.all([LocalDB.tracks().catch(() => []), Data.playlists().catch(() => [])]);
  const myTracks = locals.filter(t => (t.title + ' ' + t.artist).toLowerCase().includes(ql)).slice(0, 3);
  const myPls = pls.filter(p => p.name.toLowerCase().includes(ql)).slice(0, 3);
  const history = (store.get('searches', []) || []).filter(s => s.toLowerCase().startsWith(ql) && s.toLowerCase() !== ql).slice(0, 3);
  const draw = (cat = { tracks: [], artists: [], albums: [] }, loading = false) => {
    if (seq !== sugSeq || !$('#suggest')) return;
    sugTracks = [...myTracks, ...cat.tracks];
    const row = (attrs, img, title, sub, round = false) => `<button class="sg-item" ${attrs}>${img === null ? `<span class="sg-ico">${ICON.refresh}</span>` : img === 'q' ? `<span class="sg-ico">${'<svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.2 4.3-1.4 1.4-4.3-4.2A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>'}</span>` : thumb(img, round ? 'round' : '')}<span class="sg-t"><span>${title}</span>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    let h = row(`data-sg="q" data-q="${esc(q)}"`, 'q', `Cerca “<b>${esc(q)}</b>”`, '');
    h += history.map(s => row(`data-sg="q" data-q="${esc(s)}"`, null, mark(s, q), 'Cercato di recente')).join('');
    h += cat.artists.map(a => row(`data-sg="artist" data-id="${a.id}"`, { image: a.image, title: a.name }, mark(a.name, q), 'Artista', true)).join('');
    h += myTracks.map((t, k) => row(`data-sg="track" data-k="${k}"`, t, mark(t.title, q), `${esc(t.artist)} · Sul telefono`)).join('');
    h += cat.tracks.map((t, k) => row(`data-sg="track" data-k="${myTracks.length + k}"`, t, mark(t.title, q), `Brano · ${esc(t.artist)}`)).join('');
    h += cat.albums.map(a => row(`data-sg="album" data-id="${a.id}"`, { image: a.image, title: a.title }, mark(a.title, q), `Album · ${esc(a.artist)}`)).join('');
    h += myPls.map(p => row(`data-sg="pl" data-href="#/pl/${p.source}/${encodeURIComponent(p.id)}"`, { image: p.image, title: p.name }, mark(p.name, q), `Playlist · ${SRC[p.source].name}`)).join('');
    if (loading) h += '<div class="sg-loading"><span class="skeleton"></span><span class="skeleton"></span></div>';
    box.innerHTML = h; box.hidden = false;
  };
  draw({ tracks: [], artists: [], albums: [] }, navigator.onLine);
  if (!navigator.onLine) return;
  const cat = await Dz.suggest(q).catch(() => ({ tracks: [], artists: [], albums: [] }));
  draw(cat);
}
function rememberSearch(q) {
  q = q.trim(); if (!q) return;
  store.set('searches', [q, ...(store.get('searches', []) || []).filter(s => s.toLowerCase() !== q.toLowerCase())].slice(0, 20));
}
document.addEventListener('click', e => {
  const it = e.target.closest('.sg-item');
  if (!it) { if (!e.target.closest('.search-wrap')) hideSuggest(); return; }
  e.stopPropagation();
  const q = $('#q')?.value || '';
  rememberSearch(it.dataset.sg === 'q' ? it.dataset.q : q);
  hideSuggest();
  switch (it.dataset.sg) {
    case 'q': $('#q').value = it.dataset.q; $('#q').blur(); return runSearch(it.dataset.q);
    case 'artist': location.hash = `#/artist/${it.dataset.id}`; return;
    case 'album': location.hash = `#/album/${it.dataset.id}`; return;
    case 'pl': location.hash = it.dataset.href; return;
    case 'track': { const k = +it.dataset.k; return Player.playList([sugTracks[k]], 0, 'Ricerca'); }
  }
}, true);
function showGenres() {
  $('#results').innerHTML = `<h2 class="section">Sfoglia tutto</h2><div class="genres">${GENRES.map(([g, c]) => `<div class="genre" style="background:${c}" data-genre="${g}">${g}</div>`).join('')}</div>`;
}
async function runSearch(q) {
  q = q.trim(); lastQuery = q;
  if (!q) return showGenres();
  const res = $('#results'); if (!res) return;
  res.innerHTML = `<div class="tracks">${'<div class="tr"><span></span><div class="thumb skeleton" style="width:48px;height:48px"></div><div class="skeleton" style="height:16px"></div></div>'.repeat(6)}</div>`;
  rememberSearch(q);
  const f = searchFilter, jobs = [], e = encodeURIComponent(q);
  if ((f === 'all' || f === 'spotify') && Spotify.connected) jobs.push(Spotify.search(q).catch(() => []));
  if ((f === 'all' || f === 'ytmusic') && Google.connected) jobs.push(Google.search(q, true).catch(() => []));
  if (f === 'youtube' && Google.connected) jobs.push(Google.search(q, false).catch(() => []));
  if (f === 'all') jobs.push(Dz.get(`search?q=${e}&limit=20`).then(d => d.data.map(t => Dz.track(t))).catch(() => []));
  const catP = f === 'all' ? Promise.all([
    Dz.get(`search/artist?q=${e}&limit=10`).then(d => d.data.map(a => Dz.artist(a))).catch(() => []),
    Dz.get(`search/album?q=${e}&limit=12`).then(d => d.data.map(a => Dz.album(a))).catch(() => []),
  ]) : Promise.resolve([[], []]);
  const [lists, [artists, albums]] = await Promise.all([Promise.all(jobs), catP]);
  if (q !== lastQuery || !$('#results')) return;
  // Interleave results from each service so the list feels unified
  const merged = []; const max = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) merged.push(l[i]);
  const spotify = ((f === 'all' || f === 'spotify') && !Spotify.connected) ? `
    <div class="banner" data-src="spotify" style="background:linear-gradient(110deg,rgba(30,215,96,.22),transparent)">
      <div><b>Cerca “${esc(q)}” su Spotify</b><p>Si apre Spotify. Per avere una playlist in Echos: Condividi → Copia link e incollalo in Account.</p></div>
      <a class="btn svc" target="_blank" rel="noopener" href="https://open.spotify.com/search/${encodeURIComponent(q)}">Apri Spotify</a></div>` : '';
  const amazon = (f === 'all' || f === 'amazon') ? `
    <div class="banner" data-src="amazon" style="background:linear-gradient(110deg,rgba(37,209,218,.25),transparent)">
      <div><b>Cerca “${esc(q)}” su Amazon Music</b><p>Amazon non offre un'API pubblica di riproduzione: si apre la loro app/sito.</p></div>
      <a class="btn svc" target="_blank" rel="noopener" href="https://music.amazon.it/search/${encodeURIComponent(q)}">Apri Amazon Music</a></div>` : '';
  const hint = (!Google.connected && (f === 'ytmusic' || f === 'youtube')) ? '<p class="empty" style="padding:16px"><a href="#/settings/youtube" style="text-decoration:underline">Accedi con Google</a> per cercare su YouTube Music.</p>' : '';
  const top = (artists.length ? `<h2 class="section">Artisti</h2>${artistCards(artists)}` : '') + (albums.length ? `<h2 class="section">Album</h2>${albumCards(albums)}` : '');
  res.innerHTML = `${hint}${top}${merged.length ? `<h2 class="section">Brani<small>${merged.length} risultati</small></h2>${trackRows(merged, 'Ricerca: ' + q)}` : (f === 'amazon' || f === 'spotify' ? '' : '<div class="empty"><h3>Nessun risultato</h3>Prova con un\'altra parola.</div>')}${spotify}${amazon}`;
  Player.sync();
}

let libFilter = 'all';
async function viewLibrary() {
  view().innerHTML = `
    <div class="chips">${[['all', 'Tutto'], ['mine', 'Sul telefono'], ['youtube', 'YouTube Music'], ['spotify', 'Spotify']].map(([k, n]) => `<button class="chip ${libFilter === k ? 'on' : ''}" data-lib="${k}">${n}</button>`).join('')}</div>
    <div class="actions" style="margin-top:4px"><button class="btn tonal sm" data-act="pl-new">${ICON.add} Nuova playlist</button><button class="btn tonal sm" data-act="local-import">${ICON.upload} Importa brani</button></div>
    <div id="lib">${skeletonRow()}</div>`;
  const pls = (await Data.playlists()).filter(p => libFilter === 'all' || p.source === libFilter || (libFilter === 'mine' && (p.source === 'local' || p.source === 'echos')));
  if (!$('#lib')) return;
  $('#lib').innerHTML = pls.length ? `<div class="grid">${pls.map(plCard).join('')}</div>` : '<div class="empty"><h3>Niente qui</h3>Collega un account per vedere le tue playlist.</div>';
}

async function viewPlaylist(source, id) {
  const pls = await Data.playlists();
  const p = pls.find(x => x.source === source && x.id === id) || { id, source, name: 'Playlist', owner: '' };
  if (p.link) return viewSpotifyLink(p);
  const img = plThumb(p);
  const canShare = !p.liked && source !== 'local' && source !== 'demo';
  const extra = (canShare ? `<button class="ic" data-act="share-pl" data-src="${source}" data-pl="${esc(id)}" title="Condividi playlist">${ICON.share}</button>` : '') + (source === 'local' ? `<button class="btn tonal sm" data-act="local-import">${ICON.upload} Importa brani</button>`
    : source === 'echos' ? `<button class="btn tonal sm" data-act="pl-rename" data-pl="${esc(id)}">Rinomina</button><button class="btn ghost sm" data-act="pl-delete" data-pl="${esc(id)}">${ICON.trash} Elimina</button>` : '');
  view().innerHTML = `
    <div class="hero">${img}<div><div class="kicker">Playlist · <span class="src-badge" data-src="${source}">${SRC[source].name}</span></div><h1>${esc(p.name)}</h1><p>${esc(p.desc || p.owner || '')}</p></div></div>
    <div class="actions"><button class="play-btn xl" data-act="play-all">${PLAY_SVG}</button><button class="ic" data-act="shuffle-all" title="Riproduci in ordine casuale"><svg viewBox="0 0 24 24"><path d="M17 3h4v4h-2V6.4l-4.3 4.3-1.4-1.4L17.6 5H17zM3 6h3.6l11 11H19v-1h2v4h-4v-2h.6L6.6 8H3zm0 10h3.6l2.7-2.7 1.4 1.4L7.4 18H3z"/></svg></button>${extra}</div>
    <div id="pltracks">${'<div class="skeleton" style="height:56px;margin:6px 0"></div>'.repeat(6)}</div>`;
  try {
    const tracks = await Data.tracksOf(source, id);
    if (!$('#pltracks')) return;
    const offKey = (source === 'spotify' ? 'sp.t.' : 'g.t.') + id;
    const note = Data.offline.has(offKey) ? `<p class="set-note offline-note">${ICON.offline} Copia salvata sul telefono: per ascoltare serve internet.</p>` : '';
    const empty = source === 'local' && !tracks.length ? `<div class="empty"><h3>Nessun brano sul telefono</h3>Importa i tuoi file MP3: restano in Echos e si ascoltano anche senza internet.<div style="margin-top:14px"><button class="btn" data-act="local-import">${ICON.upload} Importa brani</button></div></div>`
      : source === 'echos' && !tracks.length ? '<div class="empty"><h3>Playlist vuota</h3>Tocca ⋮ accanto a un brano e scegli questa playlist.</div>' : '';
    $('#pltracks').innerHTML = note + (empty || trackRows(tracks, p.name, `${source}:${id}`));
    const tot = tracks.reduce((s, t) => s + (t.duration || 0), 0);
    $('.hero p').textContent = `${p.owner && source !== 'echos' ? p.owner + ' · ' : ''}${tracks.length} ${tracks.length === 1 ? 'brano' : 'brani'}${tot >= 60 ? ' · ' + Math.round(tot / 60) + ' min' : ''}`;
  } catch (e) {
    $('#pltracks').innerHTML = `<div class="empty"><h3>Impossibile caricare</h3>${Google.expired ? 'Sessione YouTube scaduta. <button class="btn" data-act="g-renew">Rinnova</button>' : esc(e.message)}</div>`;
  }
  Player.sync();
}

function viewSpotifyLink(p) {
  const l = p.link, tall = ['playlist', 'album', 'artist', 'show'].includes(l.kind);
  Player.engine?.pause();   // evita due musiche insieme
  view().innerHTML = `
    <div class="hero">${thumb({ ...p, title: p.name })}<div><div class="kicker">${esc(p.owner)} · <span class="src-badge" data-src="spotify">Spotify</span></div><h1>${esc(p.name)}</h1>
      <p>Riprodotto con il player ufficiale di Spotify. Se sei connesso a Spotify in questo browser ascolti i brani interi, altrimenti le anteprime.</p></div></div>
    <div class="actions">
      <a class="btn svc" data-src="spotify" target="_blank" rel="noopener" href="https://open.spotify.com/${l.kind}/${l.sid}">Apri in Spotify</a>
      <button class="btn ghost" data-act="sp-del" data-id="${esc(l.id)}">Rimuovi da Echos</button>
    </div>
    <iframe class="sp-page-embed" style="height:${tall ? 560 : 152}px" src="https://open.spotify.com/embed/${l.kind}/${l.sid}?utm_source=generator&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
}

/* ============================================================ VISTA STATISTICHE */
let statPeriod = '7';
const DAY = 86400000;
const fmtTime = s => { s = Math.round(s / 60); return s < 60 ? `${s} min` : `${Math.floor(s / 60)} h ${s % 60} min`; };
function viewStats() {
  const now = Date.now(), all = Stats.data.ev;
  const from = statPeriod === 'all' ? 0 : now - (+statPeriod) * DAY;
  const ev = all.filter(e => e.d >= from);
  const periods = [['7', '7 giorni'], ['30', '30 giorni'], ['all', 'Sempre']];
  const past = wrappedYears().filter(y => y !== wrappedYear());
  const chips = `<div class="chips">${periods.map(([k, n]) => `<button class="chip ${statPeriod === k ? 'on' : ''}" data-period="${k}">${n}</button>`).join('')}</div>
    ${wrappedBanner('stats')}
    ${past.length ? `<div class="wr-past">${past.map(y => `<button class="chip" data-act="wrapped" data-y="${y}">${ICON.spark} Wrapped ${y}</button>`).join('')}</div>` : ''}`;
  if (!ev.length) {
    view().innerHTML = `${chips}<div class="hello"><h2>Le tue statistiche</h2><small>${statPeriod === 'all' ? 'da quando usi Echos' : `ultimi ${statPeriod} giorni`}</small></div>
      <div class="block" style="padding:28px 24px;margin-top:18px"><div class="empty" style="padding:10px">${ICON.eq.replace('<svg', '<svg style="width:56px;height:56px;color:var(--primary)"')}<h3 style="margin-top:12px">Ancora niente da mostrare</h3>Ascolta qualche brano: un ascolto conta dopo 30 secondi. Qui vedrai i brani e gli artisti che ascolti di più e quanto tempo passi con la musica.</div></div>`;
    return;
  }
  const secs = ev.reduce((s, e) => s + (e.s || 0), 0);
  const byTrack = new Map(), byArtist = new Map();
  for (const e of ev) {
    const t = Stats.data.tracks[e.i]; if (!t) continue;
    const a = byTrack.get(e.i) || { t, n: 0, s: 0 }; a.n++; a.s += e.s || 0; byTrack.set(e.i, a);
    const name = (t.artist || '—').split(',')[0].trim();
    const b = byArtist.get(name) || { name, n: 0, s: 0, image: null }; b.n++; b.s += e.s || 0; b.image ||= t.image; byArtist.set(name, b);
  }
  const topTracks = [...byTrack.values()].sort((a, b) => b.n - a.n || b.s - a.s).slice(0, 10);
  const topArtists = [...byArtist.values()].sort((a, b) => b.s - a.s).slice(0, 10);

  // Grafico: minuti al giorno (7 o 30 giorni) oppure a settimana (Sempre = ultime 12 settimane)
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const weekly = statPeriod === 'all', n = weekly ? 12 : +statPeriod, step = weekly ? 7 * DAY : DAY;
  const buckets = Array.from({ length: n }, (_, k) => {
    const end = start.getTime() + DAY - (n - 1 - k) * step, begin = end - step;
    const m = all.filter(e => e.d >= begin && e.d < end).reduce((s, e) => s + (e.s || 0), 0) / 60;
    const lab = new Date(begin).toLocaleDateString('it-IT', weekly ? { day: 'numeric', month: 'short' } : n <= 7 ? { weekday: 'short' } : { day: 'numeric' });
    return { m, lab };
  });
  const max = Math.max(1, ...buckets.map(b => b.m));
  const showLab = (k) => n <= 12 || k % 5 === 0 || k === n - 1;

  view().innerHTML = `${chips}
    <div class="hello"><h2>${fmtTime(secs)}</h2><small>di musica ${statPeriod === 'all' ? 'da quando usi Echos' : `negli ultimi ${statPeriod} giorni`}</small></div>
    <div class="stat-tiles">
      <div class="stat-tile"><b>${ev.length}</b><span>ascolti</span></div>
      <div class="stat-tile s2"><b>${byTrack.size}</b><span>brani diversi</span></div>
      <div class="stat-tile s3"><b>${byArtist.size}</b><span>artisti</span></div>
    </div>
    <div class="block"><h2 class="section">Tempo di ascolto<small>${weekly ? 'per settimana' : 'al giorno'}</small></h2>
      <div class="bars">${buckets.map((b, k) => `<div class="bar" title="${Math.round(b.m)} min"><i style="height:${Math.max(3, b.m / max * 100)}%" class="${k === n - 1 ? 'now' : ''}"></i><span>${showLab(k) ? esc(b.lab) : ''}</span></div>`).join('')}</div>
    </div>
    <div class="block"><h2 class="section">Artisti più ascoltati</h2>
      <div class="row artists">${topArtists.map((a, k) => `<div class="artist">${a.image ? `<div class="thumb" style="background-image:url('${esc(a.image)}')"></div>` : `<div class="thumb gen" style="background:${genGradient(a.name)}">${esc(a.name[0] || '♪')}</div>`}<span class="rank">${k + 1}</span><b>${esc(a.name)}</b><small>${fmtTime(a.s)}</small></div>`).join('')}</div>
    </div>
    <div class="block" style="padding-left:10px;padding-right:10px"><h2 class="section" style="padding:0 12px">Brani più ascoltati</h2>
      <div class="tracks">${topTracks.map((x, k) => `<div class="tr" data-i="${k}" data-id="${esc(x.t.id)}"><span class="n big" data-n="${k + 1}">${k + 1}</span>${thumb(x.t)}<div class="t"><b>${esc(x.t.title)}</b><small>${esc(x.t.artist)}</small></div><span class="src-badge" data-src="${x.t.source}">${SRC[x.t.source]?.name || ''}</span><span class="d">${x.n}×</span></div>`).join('')}</div>
    </div>`;
  currentTracks = topTracks.map(x => x.t); currentTracks.from = 'I tuoi più ascoltati';
  Player.sync();
}

/* ============================================================ WRAPPED
   Ogni anno dal 1° dicembre (fino al 15 gennaio) arriva il riepilogo dell'anno, a "storie". */
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
function wrappedYear(d = new Date()) {
  if (d.getMonth() === 11) return d.getFullYear();
  if (d.getMonth() === 0 && d.getDate() <= 15) return d.getFullYear() - 1;
  return null;
}
const wrappedYears = () => Object.keys(Stats.data.y || {}).map(Number).filter(y => (Stats.data.y[y].n || 0) > 0 && (y < new Date().getFullYear() || y === wrappedYear())).sort((a, b) => b - a);

function wrappedData(y) {
  const Y = Stats.data.y?.[y]; if (!Y || !Y.n) return null;
  const mins = Math.round(Y.s / 60);
  const tracks = Object.entries(Y.tr).map(([id, [n, s]]) => ({ t: Stats.data.tracks[id], n, s })).filter(x => x.t).sort((a, b) => b.n - a.n || b.s - a.s);
  const artists = Object.entries(Y.ar).filter(([name]) => name && name !== 'Sconosciuto').map(([name, [n, s, image, dzId]]) => ({ name, n, s, image, dzId })).sort((a, b) => b.s - a.s || b.n - a.n);
  const hr = Y.hr, parts = [['la mattina', 5, 12, 'Mattiniero', 'La tua giornata parte con la musica.'], ['il pomeriggio', 12, 18, 'Da pomeriggio', 'Le tue ore migliori sono dopo pranzo.'], ['la sera', 18, 23, 'Anima della sera', 'Quando cala il sole alzi il volume.'], ['di notte', 23, 29, 'Nottambulo', 'Quando tutti dormono, tu ascolti.']];
  const partSecs = parts.map(([, a, b]) => { let s = 0; for (let h = a; h < b; h++) s += hr[h % 24]; return s; });
  const part = parts[partSecs.indexOf(Math.max(...partSecs))];
  const topMonth = Y.mo.indexOf(Math.max(...Y.mo)), topWd = Y.wd.indexOf(Math.max(...Y.wd));
  const best = Object.entries(Y.dy).sort((a, b) => b[1] - a[1])[0];
  return { y, mins, plays: Y.n, tracks, artists, months: Y.mo.map(s => Math.round(s / 60)), topMonth, topWd, part, best: best ? { day: best[0], mins: Math.round(best[1] / 60) } : null };
}

const Wrapped = {
  el: null, i: 0, slides: [], timer: null, paused: false, D: null, DUR: 8000,
  async open(y) {
    const D = wrappedData(y);
    if (!D) return toast(`Non ci sono ascolti nel ${y}`);
    this.D = D; this.i = 0;
    store.set('wrappedSeen', { ...store.get('wrappedSeen', {}), [y]: true });
    // foto vere degli artisti (dal catalogo), se mancano
    await Promise.all(D.artists.slice(0, 5).map(async a => {
      if (a.image && a.dzId) return;
      try { const id = a.dzId || await Dz.findArtist(a.name); if (id) { const ar = await Dz.get(`artist/${id}`); a.image = ar.picture_xl || ar.picture_big || a.image; } } catch { }
    }));
    this.slides = this.build(D);
    this.el?.remove();
    const el = this.el = document.createElement('section');
    el.className = 'wrapped'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Wrapped ${y}`);
    el.innerHTML = `<div class="wr-bars">${this.slides.map(() => '<i><b></b></i>').join('')}</div>
      <div class="wr-top"><img src="icon-192.png" alt=""><span>Wrapped ${y}</span><button class="ic sm" data-wr="close" title="Chiudi">${ICON.close}</button></div>
      <div class="wr-stage"></div>
      <button class="wr-nav prev" data-wr="prev" aria-label="Indietro"></button><button class="wr-nav next" data-wr="next" aria-label="Avanti"></button>`;
    document.body.appendChild(el);
    document.body.classList.add('wr-open');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-wr]'); if (!b) return;
      const a = b.dataset.wr;
      if (a === 'close') return this.close();
      if (a === 'prev') return this.go(this.i - 1);
      if (a === 'next') return this.go(this.i + 1);
      if (a === 'share') return this.share();
      if (a === 'play') { Player.playList(D.tracks.slice(0, 50).map(x => x.t), 0, `Il tuo ${y}`); return this.close(); }
      if (a === 'again') return this.go(0);
    });
    // tieni premuto per mettere in pausa, come nelle storie
    el.addEventListener('pointerdown', e => { if (e.target.closest('.wr-nav')) { this.paused = true; el.classList.add('hold'); } });
    const resume = () => { if (this.paused) { this.paused = false; el.classList.remove('hold'); } };
    el.addEventListener('pointerup', resume); el.addEventListener('pointercancel', resume);
    // la tua canzone dell'anno come colonna sonora
    if (D.tracks[0]) Player.playList(D.tracks.slice(0, 5).map(x => x.t), 0, `Wrapped ${y}`);
    this.go(0);
  },
  close() {
    clearInterval(this.timer); this.el?.remove(); this.el = null; document.body.classList.remove('wr-open');
    if (location.hash.startsWith('#/home') || location.hash === '' || location.hash.startsWith('#/stats')) render();
  },
  go(i) {
    if (i < 0) i = 0;
    if (i >= this.slides.length) return this.close();
    this.i = i;
    const s = this.slides[i], st = this.el.querySelector('.wr-stage');
    this.el.style.setProperty('--wa', s.c[0]); this.el.style.setProperty('--wb', s.c[1]); this.el.style.setProperty('--wc', s.c[2] || '#000');
    st.innerHTML = `<div class="wr-slide ${s.cls || ''}">${s.html}</div>`;
    this.el.querySelectorAll('.wr-bars i').forEach((b, k) => { b.className = k < i ? 'done' : ''; b.firstChild.style.width = k < i ? '100%' : '0%'; });
    // numeri che salgono
    st.querySelectorAll('[data-count]').forEach(n => {
      const to = +n.dataset.count, t0 = performance.now();
      const step = now => { const p = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - p, 3); n.textContent = Math.round(to * e).toLocaleString('it-IT'); if (p < 1 && this.el) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    clearInterval(this.timer);
    let t = 0; const last = i === this.slides.length - 1, bar = this.el.querySelectorAll('.wr-bars i')[i].firstChild;
    this.timer = setInterval(() => {
      if (this.paused || !this.el) return;
      t += 50; bar.style.width = Math.min(100, t / this.DUR * 100) + '%';
      if (t >= this.DUR && !last) this.go(this.i + 1);
      if (t >= this.DUR && last) clearInterval(this.timer);
    }, 50);
  },
  build(D) {
    const img = (src, name, cls = '') => src ? `<div class="wr-img ${cls}" style="background-image:url('${esc(src)}')"></div>` : `<div class="wr-img gen ${cls}" style="background:${genGradient(name)}">${esc((name || '♪')[0])}</div>`;
    const tA = D.artists[0], tT = D.tracks[0];
    const hours = Math.round(D.mins / 60), days = (D.mins / 1440);
    const fun = D.mins >= 600 ? `Sono come ${Math.max(1, Math.round(D.mins / 110))} film uno dopo l'altro.` : D.mins >= 60 ? `Sono ${hours} ${hours === 1 ? 'ora' : 'ore'} di musica tutta per te.` : 'Ogni minuto conta.';
    const S = [];
    S.push({ c: ['#1ed760', '#0b3d1f', '#000'], cls: 'intro', html: `<div class="wr-kicker">Echos Music</div><h1 class="wr-huge">Il tuo<br><span>${D.y}</span><br>in musica</h1><p class="wr-sub">Un anno di ascolti, raccontato da te.<br>Tocca per andare avanti.</p>` });
    S.push({ c: ['#ff4d8d', '#3a0b2b', '#120010'], html: `<div class="wr-kicker">Quest'anno hai ascoltato</div><div class="wr-number"><span data-count="${D.mins}">0</span></div><h2 class="wr-h">minuti di musica</h2><p class="wr-sub">${days >= 1 ? `Più di ${Math.floor(days)} ${Math.floor(days) === 1 ? 'giorno intero' : 'giorni interi'}. ` : ''}${fun}</p><p class="wr-sub small">${D.plays.toLocaleString('it-IT')} ascolti in tutto</p>` });
    if (tA) S.push({ c: ['#7b5cff', '#1b0f4a', '#06021a'], html: `<div class="wr-kicker">Il tuo artista dell'anno</div>${img(tA.image, tA.name, 'round big')}<h1 class="wr-big">${esc(tA.name)}</h1><p class="wr-sub">${fmtTime(tA.s)} insieme · ${tA.n} ascolti</p>` });
    if (D.artists.length > 1) S.push({ c: ['#ffb02e', '#4a2600', '#140900'], html: `<div class="wr-kicker">I tuoi artisti più ascoltati</div><ol class="wr-list">${D.artists.slice(0, 5).map((a, k) => `<li style="--d:${k * 120}ms"><span class="wr-rank">${k + 1}</span>${img(a.image, a.name, 'round')}<span class="wr-li"><b>${esc(a.name)}</b><small>${fmtTime(a.s)}</small></span></li>`).join('')}</ol>` });
    if (tT) S.push({ c: ['#1ed760', '#06331a', '#000'], cls: 'song', html: `<div class="wr-kicker">La tua canzone dell'anno</div>${img(tT.t.image, tT.t.title, 'big spin')}<h1 class="wr-big">${esc(tT.t.title)}</h1><p class="wr-sub">${esc(tT.t.artist)}</p><p class="wr-sub small">L'hai ascoltata ${tT.n} ${tT.n === 1 ? 'volta' : 'volte'}</p>` });
    if (D.tracks.length > 1) S.push({ c: ['#ff5a36', '#4a0f00', '#120300'], html: `<div class="wr-kicker">Le tue canzoni più ascoltate</div><ol class="wr-list">${D.tracks.slice(0, 5).map((x, k) => `<li style="--d:${k * 120}ms"><span class="wr-rank">${k + 1}</span>${img(x.t.image, x.t.title)}<span class="wr-li"><b>${esc(x.t.title)}</b><small>${esc(x.t.artist)} · ${x.n}×</small></span></li>`).join('')}</ol>` });
    const mx = Math.max(1, ...D.months);
    S.push({ c: ['#2ec5ff', '#062a4a', '#010814'], html: `<div class="wr-kicker">Il tuo mese più musicale</div><h1 class="wr-big cap">${MONTHS[D.topMonth]}</h1><div class="wr-months">${D.months.map((m, k) => `<i class="${k === D.topMonth ? 'on' : ''}" style="--h:${Math.max(4, m / mx * 100)}%;--d:${k * 60}ms"><span>${MONTHS[k][0].toUpperCase()}</span></i>`).join('')}</div><p class="wr-sub">${D.months[D.topMonth].toLocaleString('it-IT')} minuti solo a ${MONTHS[D.topMonth]}.</p>` });
    S.push({ c: ['#c86bff', '#2d0a4a', '#0b0214'], html: `<div class="wr-kicker">Che ascoltatore sei</div><div class="wr-badge">${D.part[3]}</div><p class="wr-sub">Ascolti soprattutto ${D.part[0]}. ${D.part[4]}</p><p class="wr-sub small">Il tuo giorno preferito è ${D.topWd === 0 ? 'la' : 'il'} ${WEEKDAYS[D.topWd]}.</p>` });
    const distinctA = D.artists.length, distinctT = D.tracks.length;
    const bestTxt = D.best ? (() => { const [m, d] = D.best.day.split('-').map(Number); return `Il ${d} ${MONTHS[m - 1]} hai ascoltato ${D.best.mins} minuti: il tuo record.`; })() : '';
    S.push({ c: ['#ffd23f', '#3d3000', '#0f0c00'], html: `<div class="wr-kicker">Hai esplorato</div><div class="wr-duo"><div><b data-count="${distinctT}">0</b><span>brani diversi</span></div><div><b data-count="${distinctA}">0</b><span>artisti diversi</span></div></div><p class="wr-sub">${bestTxt}</p>` });
    S.push({ c: ['#1ed760', '#0e2a1a', '#000'], cls: 'summary', html: this.summaryHtml(D, img) });
    return S;
  },
  summaryHtml(D, img) {
    const a = D.artists[0];
    return `<div class="wr-card">
      <div class="wr-card-head">${img(a?.image, a?.name || 'Echos', 'square')}<div><small>Il mio ${D.y} su</small><b>Echos Music</b></div></div>
      <div class="wr-cols">
        <div><h4>Artisti top</h4><ol>${D.artists.slice(0, 5).map(x => `<li>${esc(x.name)}</li>`).join('')}</ol></div>
        <div><h4>Brani top</h4><ol>${D.tracks.slice(0, 5).map(x => `<li>${esc(x.t.title)}</li>`).join('')}</ol></div>
      </div>
      <div class="wr-cols"><div><h4>Minuti ascoltati</h4><b class="wr-mins">${D.mins.toLocaleString('it-IT')}</b></div><div><h4>Ascoltatore</h4><b class="wr-mins sm">${D.part[3]}</b></div></div>
    </div>
    <div class="wr-actions"><button class="btn" data-wr="share">${ICON.share} Condividi</button><button class="btn tonal" data-wr="play">${PLAY_SVG} La tua top ${Math.min(50, D.tracks.length)}</button><button class="btn ghost" data-wr="again">Rivedi</button></div>`;
  },
  // Immagine 1080×1920 da condividere (solo testo e colori: niente immagini esterne)
  async share() {
    const D = this.D, c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1080, 1920); bg.addColorStop(0, '#1ed760'); bg.addColorStop(.45, '#0e2a1a'); bg.addColorStop(1, '#000'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    g.globalAlpha = .18; g.fillStyle = '#fff'; for (let k = 0; k < 60; k++) { const h = 40 + Math.abs(Math.sin(k * .7)) * 260; g.fillRect(40 + k * 17, 360 - h / 2, 8, h); } g.globalAlpha = 1;
    await document.fonts?.ready;
    const logo = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = 'icon-192.png'; });
    if (logo) { g.save(); g.beginPath(); g.roundRect?.(90, 110, 130, 130, 30); g.clip(); g.drawImage(logo, 90, 110, 130, 130); g.restore(); }
    g.fillStyle = '#fff'; g.font = '700 46px Outfit, sans-serif'; g.fillText(`Il mio ${D.y} su`, 250, 165); g.font = '800 64px Lexend, sans-serif'; g.fillText('Echos Music', 250, 235);
    const col = (x, title, items) => {
      g.font = '700 40px Outfit, sans-serif'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(title, x, 640);
      g.fillStyle = '#fff'; g.font = '700 50px Outfit, sans-serif';
      items.slice(0, 5).forEach((t, k) => { let s = `${k + 1}  ${t}`; while (g.measureText(s).width > 440 && s.length > 4) s = s.slice(0, -2); if (s !== `${k + 1}  ${t}`) s += '…'; g.fillText(s, x, 730 + k * 92); });
    };
    col(90, 'Artisti top', D.artists.map(a => a.name)); col(560, 'Brani top', D.tracks.map(x => x.t.title));
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '700 40px Outfit, sans-serif'; g.fillText('Minuti ascoltati', 90, 1330); g.fillText('Ascoltatore', 560, 1330);
    g.fillStyle = '#fff'; g.font = '800 110px Lexend, sans-serif'; g.fillText(D.mins.toLocaleString('it-IT'), 90, 1450);
    g.font = '800 58px Lexend, sans-serif'; g.fillText(D.part[3], 560, 1430);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 36px Outfit, sans-serif'; g.fillText('echos-music.github.io', 90, 1800);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = new File([blob], `echos-wrapped-${D.y}.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], title: `Il mio ${D.y} su Echos Music`, text: `Il mio ${D.y} in musica 🎧` });
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Immagine salvata ✓');
  },
};
document.addEventListener('keydown', e => {
  if (!Wrapped.el) return;
  if (e.key === 'Escape') Wrapped.close();
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); Wrapped.go(Wrapped.i + 1); }
  if (e.key === 'ArrowLeft') Wrapped.go(Wrapped.i - 1);
}, true);
function wrappedBanner(where = 'home') {
  const y = wrappedYear();
  if (y && Stats.data.y?.[y]?.n) {
    const seen = store.get('wrappedSeen', {})[y];
    return `<button class="wr-banner ${seen ? '' : 'new'}" data-act="wrapped" data-y="${y}"><span class="wr-banner-bg"></span><span class="wr-banner-txt"><small>${seen ? 'Rivedi' : 'È arrivato!'}</small><b>Il tuo Wrapped ${y}</b><span>I tuoi minuti, artisti e canzoni dell'anno</span></span><span class="wr-banner-go">${PLAY_SVG}</span></button>`;
  }
  if (where === 'stats') {
    const now = new Date(), next = new Date(now.getFullYear(), 11, 1), left = Math.ceil((next - now) / DAY);
    if (!y && left > 0) return `<div class="wr-teaser"><b>Il tuo Wrapped ${now.getFullYear()}</b><span>Arriva il 1° dicembre · mancano ${left} giorni</span></div>`;
  }
  return '';
}

/* ============================================================ IMPOSTAZIONI */
const setItem = ({ href, act, icon, tone = 'mauve', title, sub = '', right }) => {
  const inner = `<span class="set-ico ${tone}">${icon}</span><span class="set-txt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right ?? `<span class="chev">${ICON.chev}</span>`}`;
  return href ? `<a class="set-item" href="${href}">${inner}</a>` : `<button class="set-item" ${act ? `data-act="${act}"` : ''}>${inner}</button>`;
};
const prefValue = k => k === 'shuffle' ? Player.shuffle : k === 'repeat' ? Player.repeat : prefs[k];
const toggleItem = (key, icon, tone, title, sub) => setItem({ icon, tone, title, sub, right: `<span class="switch"><input type="checkbox" data-pref="${key}" ${prefValue(key) ? 'checked' : ''}></span>`, act: '' }).replace('<button class="set-item" ', '<label class="set-item" ').replace(/<\/button>$/, '</label>');

const SETTINGS_TITLES = { youtube: 'YouTube', spotify: 'Spotify', aspetto: 'Aspetto', audio: 'Audio', libreria: 'Libreria', dati: 'Dati e spazio', info: 'Informazioni' };
const APP_VERSION = '7.0';

async function viewSettings(sub) {
  const v = view();
  const g = Google.connected ? await Google.me().catch(() => null) : null;
  const spLinks = SpotifyLinks.all();

  if (!sub) {
    v.innerHTML = `
      ${g ? `<a class="set-hero" href="#/settings/youtube">${g.image ? `<img src="${esc(g.image)}" alt="" referrerpolicy="no-referrer">` : `<span class="ph">${esc((g.name || 'G')[0])}</span>`}<div><b>${esc(g.name || 'Account Google')}</b><span>${esc(g.email || 'Accesso con Google')}</span></div><span class="chev">${ICON.chev}</span></a>`
        : `<div class="set-hero"><span class="ph">♪</span><div><b>Non hai ancora fatto l'accesso</b><span>Accedi con Google per vedere le tue playlist</span></div></div><div style="margin:12px 0 0"><button class="g-btn" data-act="g-in">${G_LOGO}<span>Accedi con Google</span></button></div>`}
      <div class="set-title">Account</div>
      <div class="group">
        ${setItem({ href: '#/settings/youtube', icon: ICON.sync, tone: 'mauve', title: 'YouTube e sincronizzazione', sub: g ? `Collegato come ${esc(g.name || g.email || '')}` : 'Non collegato · Accedi con Google' })}
        ${setItem({ href: '#/settings/spotify', icon: ICON.playc, tone: 'mauve', title: 'Spotify', sub: spLinks.length ? `${spLinks.length} link salvati` : 'Collegamento account, link playlist' })}
      </div>
      <div class="set-title">Playback & UI</div>
      <div class="group">
        ${setItem({ href: '#/settings/aspetto', icon: ICON.palette, tone: 'olive', title: 'Aspetto e grafica', sub: `Tema ${THEMES[prefs.theme].name}, colori, copertine` })}
        ${setItem({ href: '#/settings/audio', icon: ICON.eq, tone: 'wine', title: 'Audio e riproduzione', sub: 'Volume, casuale, ripeti, podcast' })}
        ${setItem({ href: '#/settings/libreria', icon: ICON.queue, tone: 'mauve', title: 'Libreria e contenuti', sub: 'Layout della Home, playlist, Amazon Music' })}
      </div>
      <div class="set-title">System & About</div>
      <div class="group">
        ${setItem({ href: '#/settings/dati', icon: ICON.cloud, tone: 'olive', title: 'Dati e spazio', sub: 'Svuota cache, cancella dati salvati' })}
        ${setItem({ href: '#/settings/info', icon: ICON.info, tone: 'wine', title: 'Informazioni e sistema', sub: `Echos Music ${APP_VERSION} · aggiornamenti` })}
      </div>`;
    return;
  }

  if (sub === 'youtube') {
    v.innerHTML = g ? `
      <div class="set-hero">${g.image ? `<img src="${esc(g.image)}" alt="" referrerpolicy="no-referrer">` : `<span class="ph">${esc((g.name || 'G')[0])}</span>`}<div><b>${esc(g.name || 'Account Google')}</b><span>${esc(g.email || '')}</span></div></div>
      <div class="set-title">Collegamento</div>
      <div class="group">
        ${setItem({ act: 'g-renew', icon: ICON.refresh, tone: 'olive', title: 'Rinnova sessione', sub: 'Google chiede un click ogni ora', right: '' })}
        ${setItem({ act: 'g-in', icon: ICON.sync, tone: 'mauve', title: 'Cambia account', sub: 'Accedi con un altro account Google', right: '' })}
        ${setItem({ act: 'g-out', icon: ICON.logout, tone: 'wine', title: 'Esci', sub: 'Scollega YouTube da Echos', right: '' })}
      </div>
      <p class="set-note">Echos mostra solo musica (e podcast, se attivi): i video normali di YouTube vengono nascosti e tutto si ascolta solo in audio.</p>` : `
      <div class="card-box"><b style="font-family:var(--head);font-size:20px">Collega YouTube Music</b><p style="color:var(--muted)">Accedi con Google per vedere le tue playlist e i brani che ti piacciono.</p><button class="g-btn" data-act="g-in">${G_LOGO}<span>Accedi con Google</span></button><p style="color:var(--muted);font-size:13px;margin:12px 0 0">Se Google avvisa che l'app non è verificata, tocca <b>Avanzate</b> → <b>Vai a Echos Music</b>. Echos ha solo accesso in lettura.</p></div>`;
    return;
  }

  if (sub === 'spotify') {
    v.innerHTML = `
      <div class="card-box">
        <b style="font-family:var(--head);font-size:20px">Aggiungi da Spotify</b>
        <p style="color:var(--muted);margin:6px 0 10px">In Spotify apri una playlist, un album o un brano → <b>Condividi → Copia link</b> e incollalo qui.</p>
        <form class="sp-add" data-form="sp-add"><input id="spLink" placeholder="https://open.spotify.com/playlist/…" autocomplete="off"><button class="btn" type="submit">Aggiungi</button></form>
      </div>
      <div class="set-title">I tuoi link</div>
      ${spLinks.length ? `<div class="sp-links">${spLinks.map(l => `<div class="sp-link"><a href="#/pl/spotify/${encodeURIComponent(l.id)}">${thumb({ ...l, title: l.name })}<span><b>${esc(l.name)}</b><small>${SpotifyLinks.KINDS[l.kind]}</small></span></a><button class="ic sm" title="Rimuovi" data-act="sp-del" data-id="${esc(l.id)}">${ICON.close}</button></div>`).join('')}</div>` : '<p class="set-note">Nessun link ancora.</p>'}
      <p class="set-note">Con Spotify gratuito i brani si ascoltano con il player ufficiale di Spotify dentro Echos.</p>`;
    return;
  }

  if (sub === 'aspetto') {
    v.innerHTML = `
      <div class="set-title" style="margin-top:6px">Tema colori</div>
      <div class="swatches">${Object.entries(THEMES).map(([k, t]) => `<button class="swatch ${prefs.theme === k ? 'on' : ''}" data-theme="${k}" style="--sw:${t.primary}"><i style="background:${t.c}"></i>${t.name}</button>`).join('')}</div>
      <div class="set-title">Effetti</div>
      <div class="group">${toggleItem('glass', ICON.spark, 'wine', 'Liquid Glass', 'Barre e pulsanti in vetro trasparente')}</div>
      <div class="set-title">Copertine</div>
      <div class="group">${toggleItem('dyn', ICON.palette, 'olive', 'Colori dalla copertina', 'Lo sfondo del player prende il colore del brano')}</div>`;
    return;
  }

  if (sub === 'audio') {
    v.innerHTML = `
      <div class="set-title" style="margin-top:6px">Volume</div>
      <div class="range-item">${ICON.vol}<input type="range" min="0" max="100" value="${Math.round(Player.volume * 100)}" id="setVol" style="--p:${Math.round(Player.volume * 100)}%"></div>
      <div class="set-title">Riproduzione</div>
      <div class="group">
        ${toggleItem('shuffle', ICON.shuffle, 'mauve', 'Casuale', 'Mescola i brani quando avvii una playlist')}
        ${toggleItem('repeat', ICON.refresh, 'olive', 'Ripeti la coda', 'Ricomincia quando finisce la playlist')}
        ${toggleItem('podcast', ICON.mic, 'wine', 'Includi i podcast', 'Se è spento, Echos mostra solo brani musicali')}
      </div>
      <p class="set-note">L'audio di YouTube viene riprodotto senza mostrare il video. La qualità la sceglie YouTube in base alla connessione.</p>`;
    return;
  }

  if (sub === 'libreria') {
    v.innerHTML = `
      <div class="set-title" style="margin-top:6px">Home</div>
      <div class="group">
        ${toggleItem('showMix', ICON.spark, 'wine', 'Mix infinito', 'Riquadro "Fatto per te" in cima alla Home')}
        ${toggleItem('showQuick', ICON.queue, 'mauve', 'Accesso rapido', 'Le tue playlist in grande')}
        ${toggleItem('showPodcast', ICON.mic, 'olive', 'Sezione Podcast', 'Episodi a cui hai messo Mi piace')}
      </div>
      <div class="set-title">Altri servizi</div>
      <div class="group">
        ${setItem({ href: 'https://music.amazon.it/my/library', icon: LOGOS.amazon, tone: 'mauve', title: 'Amazon Music', sub: 'Si apre il sito di Amazon (non ha accesso per app esterne)', right: `<span class="chev">${ICON.chev}</span>` }).replace('<a ', '<a target="_blank" rel="noopener" ')}
      </div>`;
    return;
  }

  if (sub === 'dati') {
    const used = Object.keys(localStorage).filter(k => k.startsWith('onda.')).reduce((s, k) => s + (localStorage.getItem(k) || '').length, 0);
    const locals = await LocalDB.all().catch(() => []);
    const mb = locals.reduce((s, r) => s + (r.size || r.file?.size || 0), 0) / 1048576;
    const est = await navigator.storage?.estimate?.().catch(() => null);
    const free = est?.quota ? ` · liberi circa ${((est.quota - est.usage) / 1073741824).toFixed(1)} GB` : '';
    v.innerHTML = `
      <div class="set-title" style="margin-top:6px">Musica sul telefono</div>
      <div class="group">
        ${setItem({ href: '#/pl/local/all', icon: ICON.phone, tone: 'olive', title: 'Brani importati', sub: `${locals.length} brani · ${mb.toFixed(1)} MB${free}` })}
        ${setItem({ act: 'local-import', icon: ICON.upload, tone: 'mauve', title: 'Importa brani', sub: 'Scegli file MP3, M4A, OGG, WAV, FLAC', right: '' })}
      </div>
      <div class="set-title">Backup</div>
      <div class="group">
        ${setItem({ act: 'backup-export', icon: ICON.upload, tone: 'olive', title: 'Esporta backup', sub: 'Playlist, statistiche, Wrapped e impostazioni in un file', right: '' })}
        ${setItem({ act: 'backup-import', icon: ICON.refresh, tone: 'mauve', title: 'Ripristina backup', sub: 'Per un telefono nuovo o dopo aver cancellato i dati', right: '' })}
      </div>
      <p class="set-note">I file musicali importati non entrano nel backup (sarebbe enorme): sul nuovo telefono reimportali.</p>
      <div class="set-title">Su questo dispositivo</div>
      <div class="group">
        ${setItem({ act: 'clear-cache', icon: ICON.refresh, tone: 'olive', title: 'Svuota cache', sub: 'Ricarica playlist e brani da capo (la copia offline resta)', right: '' })}
        ${setItem({ act: 'stats-reset', icon: ICON.eq, tone: 'mauve', title: 'Azzera statistiche', sub: `${Stats.data.ev.length} ascolti registrati`, right: '' })}
        ${setItem({ act: 'wipe', icon: ICON.close, tone: 'wine', title: 'Cancella tutti i dati', sub: `Esci da tutto e azzera le impostazioni · ${(used / 1024).toFixed(1)} KB`, right: '' })}
      </div>
      <p class="set-note">Echos non ha un server: accessi, link, impostazioni e brani importati restano solo su questo dispositivo. Le playlist di YouTube e Spotify vengono salvate per vederle anche offline; per ascoltarle serve internet.</p>`;
    return;
  }

  if (sub === 'info') {
    v.innerHTML = `
      <div class="card-box" style="display:flex;align-items:center;gap:18px"><img src="icon-192.png" alt="" width="72" height="72" style="border-radius:20px"><div><b style="font-family:var(--head);font-size:22px">Echos Music</b><div style="color:var(--muted)">Versione ${APP_VERSION}</div></div></div>
      <div class="set-title">Sistema</div>
      <div class="group">
        ${setItem({ act: 'update', icon: ICON.refresh, tone: 'olive', title: 'Cerca aggiornamenti', sub: 'Scarica l\'ultima versione di Echos', right: '' })}
        ${setItem({ href: 'https://github.com/echos-music/echos-music.github.io/releases/latest', icon: ICON.phone, tone: 'wine', title: 'App per Android', sub: 'Scarica l\'ultima versione (APK)' }).replace('<a ', '<a target="_blank" rel="noopener" ')}
        ${setItem({ act: 'onboarding', icon: ICON.info, tone: 'olive', title: 'Guida iniziale', sub: 'Rivedi le schermate di benvenuto', right: '' })}
        ${setItem({ href: 'privacy.html', icon: ICON.cloud, tone: 'mauve', title: 'Privacy', sub: 'Quali dati usa Echos (nessuno lascia il tuo telefono)' }).replace('<a ', '<a target="_blank" rel="noopener" ')}
        ${setItem({ href: 'https://github.com/echos-music/echos-music.github.io', icon: ICON.link, tone: 'mauve', title: 'Codice sorgente', sub: 'github.com/echos-music' }).replace('<a ', '<a target="_blank" rel="noopener" ')}
      </div>`;
  }
}

/* ============================================================ ROUTER */
function render() {
  let [, route = 'home', a, b] = (location.hash || '#/home').split('/');
  if (route === 'accounts') route = 'settings';
  document.body.dataset.page = route;
  $$('[data-route]').forEach(el => el.classList.toggle('active', el.dataset.route === route || (route === 'pl' && el.dataset.route === 'library')));
  const sub = route === 'settings' && a ? a : null;
  $('#greeting').textContent = sub ? SETTINGS_TITLES[sub] || 'Impostazioni' : { home: 'Home', search: 'Cerca', library: 'Playlist', settings: 'Impostazioni', pl: 'Playlist', stats: 'Statistiche', s: 'Condiviso', artist: 'Artista', album: 'Album' }[route] ?? 'Home';
  const back = $('#backBtn'), deep = route === 'artist' || route === 'album';
  back.hidden = !(sub || route === 'pl' || deep);
  back.href = sub ? '#/settings' : deep ? '#/home' : '#/library';
  back.onclick = deep && history.length > 1 ? e => { e.preventDefault(); history.back(); } : null;
  $('#main').scrollTop = 0;
  renderSide();
  if (route === 'search') return viewSearch();
  if (route === 'library') return viewLibrary();
  if (route === 'settings') return viewSettings(sub);
  if (route === 'stats') return viewStats();
  if (route === 'pl') return viewPlaylist(a, decodeURIComponent(b || ''));
  if (route === 'artist') return viewArtist(a);
  if (route === 'album') return viewAlbum(a);
  if (route === 's') return viewShared(a, b, (location.hash.split('/')[4] || ''));
  return viewHome();
}
async function renderSide() {
  const pls = await Data.playlists();
  $('#sidePlaylists').innerHTML = pls.map(p => `<a class="side-pl" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${plThumb(p)}<div><b>${esc(p.name)}</b><small>${p.liked ? 'La tua raccolta' : SRC[p.source].name}</small></div></a>`).join('');
  const sp = Spotify.connected && await Spotify.me().catch(() => null);
  const g = !sp && Google.connected && await Google.me().catch(() => null);
  const img = sp?.images?.[0]?.url || g?.image, name = sp?.display_name || g?.name || '';
  const av = $('#avatarBtn');
  av.style.backgroundImage = img ? `url('${img}')` : ''; av.textContent = img ? '' : (name[0] || '♪').toUpperCase();
}
function renderQueue() {
  const q = Player.queue.slice(Player.index), base = Player.index;
  if (!q.length) { $('#queueList').innerHTML = '<div class="empty">La coda è vuota</div>'; return; }
  const row = (t, k) => `<div class="tr q-row ${k === 0 ? 'playing' : ''}" data-q="${base + k}" data-id="${esc(t.id)}">
    ${k === 0 ? '<span class="q-now">♪</span>' : `<span class="q-handle" data-drag="${base + k}" title="Trascina per spostare"><svg viewBox="0 0 24 24"><path d="M3 15h18v-2H3v2zm0 4h18v-2H3v2zm0-8h18V9H3v2zm0-6v2h18V5H3z"/></svg></span>`}
    ${thumb(t)}<div class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>
    ${k === 0 ? '' : `<button class="ic sm" data-act="q-del" data-qi="${base + k}" title="Togli dalla coda">${ICON.close}</button>`}</div>`;
  $('#queueList').innerHTML = `<div class="q-label">In riproduzione</div>${row(q[0], 0)}${q.length > 1 ? `<div class="q-label">Prossimi · ${q.length - 1}</div>${q.slice(1).map((t, k) => row(t, k + 1)).join('')}` : '<div class="empty" style="padding:20px">Nient\'altro in coda.<br>Usa ⋮ → "Aggiungi in coda" su un brano.</div>'}`;
}
// Trascina per riordinare la coda (dito o mouse)
(() => {
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.q-handle'); if (!h) return;
    e.preventDefault();
    const rowEl = h.closest('.q-row');
    drag = { from: +h.dataset.drag, row: rowEl, y0: e.clientY, list: $('#queueList') };
    rowEl.classList.add('dragging'); h.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`;
    const rows = [...drag.list.querySelectorAll('.q-row:not(.playing)')].filter(r => r !== drag.row);
    rows.forEach(r => r.classList.remove('drop-before', 'drop-after'));
    const over = rows.find(r => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY <= b.bottom; });
    if (over) { const b = over.getBoundingClientRect(); over.classList.add(e.clientY < b.top + b.height / 2 ? 'drop-before' : 'drop-after'); }
    drag.over = over;
  });
  const end = () => {
    if (!drag) return;
    const { from, over, row } = drag; drag = null;
    row.classList.remove('dragging'); row.style.transform = '';
    if (!over) return renderQueue();
    let to = +over.dataset.q; const after = over.classList.contains('drop-after');
    if (after) to += 1; if (from < to) to -= 1;
    Player.move(from, to);
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();

/* ============================================================ YT placement */
function placeYt() {
  // Solo audio: il video non viene mai mostrato, resta la copertina.
  $('#ytHost').removeAttribute('style');
}

/* ============================================================ EVENTS */
function openNP(open) {
  $('#np').classList.toggle('open', open); $('#np').setAttribute('aria-hidden', !open);
  document.body.classList.toggle('np-open', open);
  setTimeout(placeYt, open ? 460 : 0);
}
function bindRange(sel, onChange) {
  const el = $(sel);
  el.addEventListener('input', () => { el.dragging = true; el.style.setProperty('--p', el.value / el.max * 100 + '%'); });
  el.addEventListener('change', () => { el.dragging = false; onChange(el.value / el.max); });
}

document.addEventListener('click', async e => {
  if (e.target.closest('.q-handle, .wrapped')) return;
  const t = e.target.closest('[data-act],[data-more],[data-playlist],.tr,.card[data-row],[data-filter],[data-lib],[data-genre],[data-home],[data-theme],[data-period]');
  if (!t) return;
  if (t.dataset.more != null) { e.stopPropagation(); return trackMenu(+t.dataset.more); }
  if (t.dataset.period) { statPeriod = t.dataset.period; return viewStats(); }
  if (t.dataset.home) { homeFilter = t.dataset.home; return viewHome(); }
  if (t.dataset.theme) { setPref('theme', t.dataset.theme); return viewSettings('aspetto'); }
  if (t.dataset.playlist) {
    e.preventDefault(); e.stopPropagation();
    const [src, ...rest] = t.dataset.playlist.split('/'); const id = rest.join('/');
    if (id.startsWith('link:')) { location.hash = `#/pl/${src}/${encodeURIComponent(id)}`; return; }
    const tracks = await Data.tracksOf(src, id).catch(() => []);
    const p = (await Data.playlists()).find(x => x.source === src && x.id === id);
    if (tracks.length) Player.playList(tracks, 0, p?.name);
    return;
  }
  if (t.dataset.q != null) return Player.playAt(+t.dataset.q);
  if (t.classList.contains('tr') && t.dataset.i != null) return Player.playList(currentTracks, +t.dataset.i, currentTracks.from);
  if (t.dataset.row) { const r = rowStore[t.dataset.row]; return Player.playList(r.tracks, +t.dataset.i, r.from); }
  if (t.dataset.filter) { searchFilter = t.dataset.filter; $$('[data-filter]').forEach(c => c.classList.toggle('on', c === t)); return runSearch($('#q').value); }
  if (t.dataset.lib) { libFilter = t.dataset.lib; return viewLibrary(); }
  if (t.dataset.genre) { $('#q').value = t.dataset.genre; return runSearch(t.dataset.genre); }
  switch (t.dataset.act) {
    case 'sheet-close': $('#sheet')?.close(); return;
    case 'wrapped': return Wrapped.open(+t.dataset.y);
    case 'resume': t.remove(); return Resume.play();
    case 'backup-export': return Backup.export();
    case 'backup-import': return Backup.pick();
    case 'onboarding': store.del('onboarded'); return Onboarding.show();
    case 'q-next': case 'q-add': {
      const tr = currentTracks[+t.dataset.i]; $('#sheet')?.close(); if (!tr) return;
      return t.dataset.act === 'q-next' ? Player.playNext(tr) : Player.enqueue(tr);
    }
    case 'q-del': return Player.removeAt(+t.dataset.qi);
    case 'sleep': $('#sheet')?.close(); return Sleep.set(+t.dataset.min);
    case 'reco-refresh': {
      t.classList.add('spin'); toast('Cerco nuovi consigli…', 1500);
      await Reco.get(true).catch(() => null); return viewHome();
    }
    case 'go-artist': { const tr = currentTracks[+t.dataset.i]; $('#sheet')?.close(); if (tr?.artistId) location.hash = `#/artist/${tr.artistId}`; return; }
    case 'go-album': { const tr = currentTracks[+t.dataset.i]; $('#sheet')?.close(); if (tr?.albumId) location.hash = `#/album/${tr.albumId}`; return; }
    case 'share-track': { const tr = currentTracks[+t.dataset.i]; $('#sheet')?.close(); return tr && Share.send(Share.track(tr)); }
    case 'share-pl': return Share.send(await Share.playlist(t.dataset.src, t.dataset.pl));
    case 'shared-save': {
      const s = viewShared.last; if (!s) return;
      const p = MyLists.create(s.name); s.tracks.forEach(x => MyLists.add(p.id, x));
      toast(`“${s.name}” salvata nelle tue playlist ✓`); location.hash = `#/pl/echos/${p.id}`; return;
    }
    case 'local-import': return Local.pick();
    case 'pl-new': {
      const name = await askName('Nuova playlist'); if (!name) return;
      const p = MyLists.create(name); toast(`“${name}” creata ✓`);
      location.hash = `#/pl/echos/${p.id}`; return;
    }
    case 'pl-new-add': case 'pl-add': {
      const tr = currentTracks[+t.dataset.i]; if (!tr) return;
      let id = t.dataset.pl;
      if (t.dataset.act === 'pl-new-add') { const name = await askName('Nuova playlist'); if (!name) return; id = MyLists.create(name).id; }
      const r = MyLists.add(id, tr); $('#sheet')?.close();
      toast(r === 'dup' ? 'È già in questa playlist' : `Aggiunto a “${MyLists.get(id).name}” ✓`);
      return renderSide();
    }
    case 'pl-drop': {
      const tr = currentTracks[+t.dataset.i]; const plId = (currentTracks.ctx || '').slice(6);
      MyLists.drop(plId, tr.id); $('#sheet')?.close(); toast('Tolto dalla playlist'); return render();
    }
    case 'pl-rename': {
      const p = MyLists.get(t.dataset.pl); const name = await askName('Rinomina playlist', p?.name); if (!name) return;
      MyLists.rename(p.id, name); return render();
    }
    case 'pl-delete': {
      const p = MyLists.get(t.dataset.pl);
      if (!p || !confirm(`Eliminare la playlist “${p.name}”? I brani non vengono cancellati.`)) return;
      MyLists.remove(p.id); toast('Playlist eliminata'); location.hash = '#/library'; return;
    }
    case 'local-del': {
      const tr = currentTracks[+t.dataset.i]; $('#sheet')?.close();
      if (!tr || !confirm(`Eliminare “${tr.title}” dal telefono? Il file salvato in Echos verrà cancellato.`)) return;
      if (Player.current?.id === tr.id) { Player.engine?.pause(); }
      await Local.remove(tr.localId); toast('Brano eliminato'); return render();
    }
    case 'save-ids': saveIds(); toast('Configurazione salvata ✓'); return render();
    case 'sp-del':
      SpotifyLinks.remove(t.dataset.id); toast('Rimosso da Echos');
      if (location.hash.startsWith('#/pl/')) { location.hash = '#/settings/spotify'; return; }
      return render();
    case 'g-in':
      saveIds();
      if (!Google.clientId) return needSetup('#gId', 'Prima incolla l\'ID client Google (configurazione iniziale)');
      return Google.login();
    case 'g-renew': Google.expired = false; return Google.login('');
    case 'g-out': Google.logout(); toast('Google scollegato'); location.hash = '#/settings'; return render();
    case 'mix': if (mixTracks.length) { Player.shuffle = true; store.set('shuffle', true); syncToggles(); Player.playList(mixTracks, Math.floor(Math.random() * mixTracks.length), 'Mix infinito'); } return;
    case 'clear-cache': Data.reset(); toast('Cache svuotata ✓'); return;
    case 'stats-reset':
      if (!confirm('Azzerare tutte le statistiche di ascolto? Non si possono recuperare.')) return;
      Stats.reset(); toast('Statistiche azzerate'); return;
    case 'wipe':
      if (!confirm('Cancellare tutti i dati di Echos su questo dispositivo, compresi i brani importati sul telefono? Dovrai rifare l\'accesso. Non si può annullare.')) return;
      Google.logout(); Object.keys(localStorage).filter(k => k.startsWith('onda.')).forEach(k => localStorage.removeItem(k));
      try { (await LocalDB.open()).close(); indexedDB.deleteDatabase('echos-local'); } catch { }
      location.hash = '#/home'; location.reload(); return;
    case 'update':
      toast('Controllo aggiornamenti…');
      try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch { }
      setTimeout(() => location.reload(), 900); return;
    case 'play-all': case 'shuffle-all':
      if (t.dataset.act === 'shuffle-all') { Player.shuffle = true; store.set('shuffle', true); syncToggles(); }
      if (currentTracks.length) Player.playList(currentTracks, Player.shuffle ? Math.floor(Math.random() * currentTracks.length) : 0, currentTracks.from);
  }
});

document.addEventListener('submit', async e => {
  if (e.target.dataset.form !== 'sp-add') return;
  e.preventDefault();
  const input = $('#spLink'), val = input.value.trim();
  if (!SpotifyLinks.parse(val)) { toast('Incolla un link di Spotify (es. open.spotify.com/playlist/…)'); input.focus(); return; }
  const btn = e.target.querySelector('button'); btn.disabled = true;
  const r = await SpotifyLinks.add(val);
  btn.disabled = false;
  if (r === 'dup') return toast('È già nella tua libreria');
  toast(`“${r.name}” aggiunto ✓`);
  render();
});

function saveIds() {
  const g = $('#gId')?.value.trim(), s = $('#spId')?.value.trim();
  if (g && g !== Google.clientId) { store.set('googleClientId', g); Google._client = null; }
  if (s) store.set('spotifyClientId', s);
}
function needSetup(inputSel, msg) {
  if (!$('#setup')) { location.hash = '#/accounts'; setTimeout(() => needSetup(inputSel, msg), 300); return; }
  $('#setup').open = true; $(inputSel)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); $(inputSel)?.focus(); toast(msg, 3500);
}

function syncToggles() {
  for (const id of ['#btnShuffle', '#npShuffle']) $(id).classList.toggle('on', Player.shuffle);
  for (const id of ['#btnRepeat', '#npRepeat']) $(id).classList.toggle('on', Player.repeat);
}
const toggleShuffle = () => { Player.shuffle = !Player.shuffle; store.set('shuffle', Player.shuffle); syncToggles(); toast(Player.shuffle ? 'Casuale attivo' : 'Casuale disattivato', 1200); };
const toggleRepeat = () => { Player.repeat = !Player.repeat; store.set('repeat', Player.repeat); syncToggles(); toast(Player.repeat ? 'Ripeti coda attivo' : 'Ripeti disattivato', 1200); };

$('#btnPlay').onclick = $('#npPlay').onclick = e => { e.stopPropagation(); Player.toggle(); };
$('#btnNext').onclick = $('#npNext').onclick = () => Player.next();
$('#btnPrev').onclick = $('#npPrev').onclick = () => Player.prev();
$('#btnShuffle').onclick = $('#npShuffle').onclick = toggleShuffle;
$('#btnRepeat').onclick = $('#npRepeat').onclick = toggleRepeat;
$('#plOpen').onclick = () => Player.current && openNP(true);
$('#npClose').onclick = () => openNP(false);
$('#btnQueue').onclick = $('#npQueue').onclick = () => { renderQueue(); $('#queueDrawer').classList.toggle('open'); };
$('#queueClose').onclick = () => $('#queueDrawer').classList.remove('open');
$('#ytMin').onclick = () => $('#ytHost').classList.toggle('min');
$('#avatarBtn').onclick = () => location.hash = '#/settings';
$('#npLyrics').onclick = () => Lyrics.toggle();
$('#npSleep').onclick = () => Sleep.menu();
$('#queueClear').onclick = () => { Player.clearUpcoming(); toast('Coda svuotata', 1200); };
(() => {
  const box = $('#npLyricsBox'); let tm;
  const hold = () => { Lyrics.userScroll = true; clearTimeout(tm); tm = setTimeout(() => { Lyrics.userScroll = false; }, 4000); };
  box.addEventListener('wheel', hold, { passive: true }); box.addEventListener('touchmove', hold, { passive: true });
  box.addEventListener('click', e => { const p = e.target.closest('.ly-line'); if (p) { Player.engine?.seek(+p.dataset.lt); Lyrics.userScroll = false; } });
})();
$('#npShare').onclick =() => Player.current && Share.send(Share.track(Player.current));
$('#npQueueB').onclick =() => { renderQueue(); $('#queueDrawer').classList.toggle('open'); };
let volBeforeMute = null;
$('#npMute').onclick = () => {
  if (Player.volume > 0) { volBeforeMute = Player.volume; Player.setVolume(0); }
  else Player.setVolume(volBeforeMute || .8);
  syncMute();
};
function syncMute() { const m = Player.volume === 0; $('#npMute').innerHTML = m ? ICON.mute : ICON.vol; $('#npMute').classList.toggle('on', m); }
syncMute();
// Interruttori e cursori della pagina Impostazioni
document.addEventListener('change', e => {
  const k = e.target.dataset?.pref; if (!k) return;
  const on = e.target.checked;
  if (k === 'shuffle') { Player.shuffle = on; store.set('shuffle', on); syncToggles(); return; }
  if (k === 'repeat') { Player.repeat = on; store.set('repeat', on); syncToggles(); return; }
  setPref(k, on);
  if (k === 'podcast') Data.reset();
  toast('Salvato ✓', 1000);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'setVol') return;
  const v = e.target.value; e.target.style.setProperty('--p', v + '%');
  Player.setVolume(v / 100); const vol = $('#volume'); vol.value = v; vol.style.setProperty('--p', v + '%'); syncMute();
});
bindRange('#seek', f => Player.seekFrac(f));
bindRange('#npSeek', f => Player.seekFrac(f));
const vol = $('#volume'); vol.value = Player.volume * 100; vol.style.setProperty('--p', vol.value + '%');
vol.addEventListener('input', () => { vol.style.setProperty('--p', vol.value + '%'); Player.setVolume(vol.value / 100); });

// Swipe down to close the full-screen player on phones
let touchY = null;
$('#np').addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
$('#np').addEventListener('touchend', e => { if (touchY != null && e.changedTouches[0].clientY - touchY > 90) openNP(false); touchY = null; });

document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); Player.toggle(); }
  if (e.code === 'ArrowRight' && e.shiftKey) Player.next();
  if (e.code === 'ArrowLeft' && e.shiftKey) Player.prev();
  if (e.code === 'Escape') { openNP(false); $('#queueDrawer').classList.remove('open'); }
});
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => { Player.engine ? Player.engine.play() : Player.toggle(); setTimeout(() => Player.sync(), 150); });
  ms.setActionHandler('pause', () => { Player.engine?.pause(); setTimeout(() => Player.sync(), 150); });
  ms.setActionHandler('nexttrack', () => Player.next());
  ms.setActionHandler('previoustrack', () => Player.prev());
  try { ms.setActionHandler('seekto', d => Player.engine?.seek(d.seekTime)); } catch { }
}
window.addEventListener('hashchange', render);
// primo tocco dopo la scadenza → rinnovo automatico dell'accesso Google
document.addEventListener('click', e => { if (Google.connected && !e.target.closest('[data-act="g-renew"],[data-act="g-in"],[data-onb]')) Google.renew(); }, true);
window.addEventListener('offline', () => toast('Sei offline: puoi ascoltare i brani salvati sul telefono', 3500));
window.addEventListener('online', () => { toast('Di nuovo online ✓', 1500); Data.reset(); });
window.addEventListener('resize', placeYt);
setInterval(() => { if (Player.engine) Player.sync(); Sleep.tick(); }, 500);

if (location.hostname === '127.0.0.1') window.__echos = { Local, LocalDB, MyLists, readTags, Data, Share, Stats, Wrapped, Player, Google };   // solo per i test in locale

/* ============================================================ BOOT */
(async () => {
  syncToggles();
  if (await Spotify.handleCallback().catch(() => false)) Data.reset();
  if (store.get('g.token') && !(await Google.token())) Google.expired = true;
  if (Google.connected) Google.init().catch(() => { });   // pronto per il rinnovo al primo tocco
  render();
  Onboarding.show();
  const wy = wrappedYear();
  if (wy && Stats.data.y?.[wy]?.n && !store.get('wrappedSeen', {})[wy]) setTimeout(() => toast(`🎉 Il tuo Wrapped ${wy} è pronto! Lo trovi in Home`, 4500), 1500);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { });
    // Quando esce una versione nuova, ricarica da solo una volta
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
  }
})();
