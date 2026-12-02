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
        if (r.error) { toast('Accesso Google annullato'); this._pending?.reject(r); return; }
        store.set('g.token', { access: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 });
        this._pending?.resolve(r.access_token);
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
    return null; // scaduto: serve un click per rinnovare (limite dei token Google lato browser)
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
    if (this.PODCAST_RE.test(text)) return 'podcast';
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
            onStateChange: e => { if (e.data === YT.PlayerState.PLAYING) YTEngine.errors = 0; if (e.data === YT.PlayerState.ENDED) Player.onEnded(); Player.sync(); },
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
  play() { this.player?.playVideo(); },
  pause() { this.player?.pauseVideo(); },
  stop() { try { this.player?.stopVideo(); } catch { } $('#ytHost').classList.remove('show'); },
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

/* ============================================================ PLAYER */
const Player = {
  queue: [], index: -1, engine: null, shuffle: store.get('shuffle', false), repeat: store.get('repeat', false), from: '', volume: store.get('volume', .8),
  get current() { return this.queue[this.index]; },

  async engineFor(t) {
    if (t.source === 'demo') return DemoEngine;
    if (t.source === 'youtube' || t.source === 'ytmusic' || t.source === 'podcast') return YTEngine;
    if (t.source === 'spotify') {
      const me = await Spotify.me().catch(() => null);
      if (me?.product === 'premium') {
        try { await SpotifySDK.init(); return SpotifySDK; } catch { /* fall back */ }
      }
      return SpotifyEmbed;
    }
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
    const eng = await this.engineFor(t);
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
    if (!this.engine) { const t = DEMO.tracks; return this.playList(t, 0, 'Demo'); }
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
  onEnded() { this.next(); },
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
    const icon = s.paused ? PLAY_SVG : PAUSE_SVG;
    $('#btnPlay').innerHTML = icon; $('#npPlay').innerHTML = icon;
    $('#np').classList.toggle('paused', s.paused);
    document.body.classList.toggle('is-paused', s.paused);
    $$('.tr').forEach(r => {
      const on = r.dataset.id === this.current?.id;
      r.classList.toggle('playing', on); r.classList.toggle('paused', on && s.paused);
      const n = r.querySelector('.n'); if (n) n.innerHTML = on ? '<span class="eq"><i></i><i></i><i></i></span>' : n.dataset.n;
    });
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
  for (const id of ['#plSrc', '#npSrc']) { $(id).dataset.src = t.source; $(id).textContent = SRC[t.source].name; }
  $('#npFrom').textContent = Player.from || SRC[t.source].name;
  document.title = `${t.title} · ${t.artist} — Echos Music`;
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album || SRC[t.source].name, artwork: t.image ? [{ src: t.image, sizes: '512x512' }] : [] });
  }
  renderQueue();
  const pal = await artPalette(t);
  const root = document.documentElement.style;
  root.setProperty('--dyn', pal[0].join(', '));
  pal.forEach((c, i) => root.setProperty(`--a${i + 1}`, `rgb(${c.join(',')})`));
}

/* ============================================================ DATA CACHE */
const Data = {
  cache: new Map(),
  reset() { this.cache.clear(); Google._pt.clear(); },
  async get(key, fn) {
    if (this.cache.has(key)) return this.cache.get(key);
    const p = fn().catch(e => { this.cache.delete(key); throw e; });
    this.cache.set(key, p); return p;
  },
  async playlists() {
    const out = [];
    if (Spotify.connected) {
      out.push({ id: 'liked', source: 'spotify', name: 'Brani che ti piacciono', owner: 'Spotify', image: null, liked: true });
      out.push(...await this.get('sp.pl', () => Spotify.playlists()).catch(() => []));
    }
    if (Google.connected) {
      out.push({ id: 'liked', source: 'youtube', name: 'Mi piace su YouTube Music', owner: 'YouTube Music', image: null, liked: true });
      out.push(...await this.get('g.pl', () => Google.playlists()).catch(() => []));
    }
    out.push(...SpotifyLinks.asPlaylists());
    if (!out.length) out.push(...DEMO.lists);
    return out;
  },
  async tracksOf(source, id) {
    if (source === 'demo') return DEMO.lists.find(l => l.id === id)?.tracks || DEMO.tracks;
    if (source === 'spotify') return this.get('sp.t.' + id, () => Spotify.playlistTracks(id));
    return this.get('g.t.' + id, () => Google.playlistTracks(id));
  },
};

/* ============================================================ VIEWS */
const view = () => $('#view');
let currentTracks = [];   // tracks visible in the current view (for click-to-play)

function trackRows(tracks, from) {
  currentTracks = tracks; currentTracks.from = from;
  if (!tracks.length) return '<div class="empty">Nessun brano qui.</div>';
  return `<div class="tracks">${tracks.map((t, i) => `
    <div class="tr" data-i="${i}" data-id="${esc(t.id)}">
      <span class="n" data-n="${i + 1}">${i + 1}</span>
      ${thumb(t)}
      <div class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>
      <span class="src-badge" data-src="${t.source}">${SRC[t.source].name}</span>
      <span class="d">${t.duration ? fmt(t.duration) : ''}</span>
    </div>`).join('')}</div>`;
}
function plCard(p) {
  const img = p.liked ? `<div class="thumb gen" style="background:linear-gradient(135deg,${p.source === 'spotify' ? '#4c1d95,#8b5cf6' : '#7f1d1d,#ef4444'})">♥</div>` : thumb({ ...p, title: p.name });
  return `<a class="card" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${img}<b>${esc(p.name)}</b><small><span class="src-badge" data-src="${p.source}">${SRC[p.source].name}</span> ${esc(p.desc || p.owner || '')}</small><span class="mini-play" data-playlist="${p.source}/${esc(p.id)}">${PLAY_SVG}</span></a>`;
}
function trackCards(tracks, from) {
  const key = 'row' + Math.random().toString(36).slice(2);
  rowStore[key] = { tracks, from };
  return `<div class="row">${tracks.map((t, i) => `<div class="card" data-row="${key}" data-i="${i}">${thumb(t)}<b>${esc(t.title)}</b><small>${esc(t.artist)}</small><span class="mini-play">${PLAY_SVG}</span></div>`).join('')}</div>`;
}
const rowStore = {};
const skeletonRow = () => `<div class="row">${'<div class="card"><div class="thumb skeleton" style="aspect-ratio:1"></div></div>'.repeat(6)}</div>`;

function greeting() { const h = new Date().getHours(); return h < 6 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; }

async function viewHome() {
  const anyConn = Spotify.connected || Google.connected;
  const v = view();
  v.innerHTML = `
    ${anyConn ? '' : `<div class="banner"><div><b>Collega i tuoi servizi musicali</b><p>Un solo accesso con Google per YouTube e YouTube Music. Intanto prova la modalità demo.</p></div><button class="g-btn" data-act="g-in">${G_LOGO}<span>Accedi con Google</span></button></div>`}
    ${Google.expired ? `<div class="banner"><div><b>Sessione YouTube scaduta</b><p>Google richiede un click ogni ora per rinnovare l'accesso dal browser.</p></div><button class="btn" data-act="g-renew">Rinnova</button></div>` : ''}
    <h2 class="section">Accesso rapido</h2>
    <div class="quick" id="quick"><div class="qtile skeleton" style="height:64px"></div></div>
    <div id="rows">${skeletonRow()}</div>`;
  const pls = await Data.playlists();
  $('#quick').innerHTML = pls.slice(0, 8).map(p => `<a class="qtile" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${p.liked ? `<div class="thumb gen" style="background:linear-gradient(135deg,${p.source === 'spotify' ? '#4c1d95,#8b5cf6' : '#7f1d1d,#ef4444'})">♥</div>` : thumb({ ...p, title: p.name })}<span>${esc(p.name)}</span><span class="mini-play" data-playlist="${p.source}/${esc(p.id)}">${PLAY_SVG}</span></a>`).join('');

  const sections = [];
  if (Spotify.connected) {
    sections.push(['Ascoltati di recente', 'Spotify', Data.get('sp.recent', () => Spotify.recent())]);
    sections.push(['I tuoi preferiti del mese', 'Spotify', Data.get('sp.top', () => Spotify.top())]);
  }
  if (Google.connected) {
    sections.push(['Musica che ti piace', 'YouTube Music', Data.tracksOf('youtube', 'liked').then(t => t.filter(x => x.source === 'ytmusic'))]);
    sections.push(['Podcast', 'Solo audio', Data.tracksOf('youtube', 'liked').then(t => t.filter(x => x.kind === 'podcast'))]);
  }
  if (!anyConn) sections.push(['Scoperte per te', 'Demo · audio generato', Promise.resolve(DEMO.tracks)]);
  let html = '';
  for (const [title, sub, p] of sections) {
    const tracks = await p.catch(() => []);
    if (tracks.length) html += `<h2 class="section">${title}<small>${sub}</small></h2>${trackCards(tracks, title)}`;
  }
  html += `<h2 class="section">Le tue playlist<small>${pls.length}</small></h2><div class="row">${pls.map(plCard).join('')}</div>`;
  if ($('#rows')) $('#rows').innerHTML = html;
  Player.sync();
}

let searchFilter = 'all', searchTimer = null, lastQuery = '';
const GENRES = [['Pop', '#e11d48'], ['Hip-Hop', '#ea580c'], ['Indie italiano', '#7c3aed'], ['Rock', '#b91c1c'], ['Lo-fi', '#0d9488'], ['Elettronica', '#2563eb'], ['Jazz', '#a16207'], ['Classica', '#4d7c0f'], ['Reggaeton', '#db2777'], ['Rap italiano', '#0891b2']];
function viewSearch() {
  view().innerHTML = `
    <div class="search-box"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.2 4.3-1.4 1.4-4.3-4.2A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>
      <input id="q" placeholder="Cosa vuoi ascoltare?" autocomplete="off" value="${esc(lastQuery)}"></div>
    <div class="chips">${[['all', 'Tutti'], ['spotify', 'Spotify'], ['ytmusic', 'YouTube Music'], ['youtube', 'Podcast'], ['amazon', 'Amazon Music']].map(([k, n]) => `<button class="chip ${searchFilter === k ? 'on' : ''}" data-filter="${k}">${n}</button>`).join('')}</div>
    <div id="results"></div>`;
  const q = $('#q');
  q.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => runSearch(q.value), 900); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(searchTimer); runSearch(q.value); q.blur(); } });
  if (lastQuery) runSearch(lastQuery); else showGenres();
  if (matchMedia('(min-width: 721px)').matches) q.focus();
}
function showGenres() {
  $('#results').innerHTML = `<h2 class="section">Sfoglia tutto</h2><div class="genres">${GENRES.map(([g, c]) => `<div class="genre" style="background:${c}" data-genre="${g}">${g}</div>`).join('')}</div>`;
}
async function runSearch(q) {
  q = q.trim(); lastQuery = q;
  if (!q) return showGenres();
  const res = $('#results'); if (!res) return;
  res.innerHTML = `<div class="tracks">${'<div class="tr"><span></span><div class="thumb skeleton" style="width:48px;height:48px"></div><div class="skeleton" style="height:16px"></div></div>'.repeat(6)}</div>`;
  const f = searchFilter, jobs = [];
  if ((f === 'all' || f === 'spotify') && Spotify.connected) jobs.push(Spotify.search(q).catch(() => []));
  if ((f === 'all' || f === 'ytmusic') && Google.connected) jobs.push(Google.search(q, true).catch(() => []));
  if (f === 'youtube' && Google.connected) jobs.push(Google.search(q, false).catch(() => []));
  if (!Spotify.connected && !Google.connected && f !== 'amazon' && f !== 'spotify') {
    const ql = q.toLowerCase();
    jobs.push(Promise.resolve(DEMO.tracks.filter(t => (t.title + ' ' + t.artist).toLowerCase().includes(ql))));
  }
  const lists = await Promise.all(jobs);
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
  const hint = (!Spotify.connected && !Google.connected && f !== 'amazon' && f !== 'spotify') ? '<p class="empty" style="padding:16px">Stai cercando nei brani demo. <a href="#/accounts" style="text-decoration:underline">Collega un account</a> per cercare nei cataloghi veri.</p>' : '';
  res.innerHTML = `${hint}${merged.length ? `<h2 class="section">Brani<small>${merged.length} risultati</small></h2>${trackRows(merged, 'Ricerca: ' + q)}` : (f === 'amazon' || f === 'spotify' ? '' : '<div class="empty"><h3>Nessun risultato</h3>Prova con un\'altra parola.</div>')}${spotify}${amazon}`;
  Player.sync();
}

let libFilter = 'all';
async function viewLibrary() {
  view().innerHTML = `<h2 class="section" style="margin-top:8px">La tua libreria</h2>
    <div class="chips">${[['all', 'Tutto'], ['spotify', 'Spotify'], ['youtube', 'YouTube'], ['demo', 'Demo']].map(([k, n]) => `<button class="chip ${libFilter === k ? 'on' : ''}" data-lib="${k}">${n}</button>`).join('')}</div>
    <div id="lib">${skeletonRow()}</div>`;
  const pls = (await Data.playlists()).filter(p => libFilter === 'all' || p.source === libFilter);
  if (!$('#lib')) return;
  $('#lib').innerHTML = pls.length ? `<div class="genres" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${pls.map(plCard).join('')}</div>` : '<div class="empty"><h3>Niente qui</h3>Collega un account per vedere le tue playlist.</div>';
}

async function viewPlaylist(source, id) {
  const pls = await Data.playlists();
  const p = pls.find(x => x.source === source && x.id === id) || { id, source, name: 'Playlist', owner: '' };
  if (p.link) return viewSpotifyLink(p);
  const img = p.liked ? `<div class="thumb gen" style="background:linear-gradient(135deg,${source === 'spotify' ? '#4c1d95,#8b5cf6' : '#7f1d1d,#ef4444'});font-size:80px">♥</div>` : thumb({ ...p, title: p.name });
  view().innerHTML = `
    <div class="hero">${img}<div><div class="kicker">Playlist · <span class="src-badge" data-src="${source}">${SRC[source].name}</span></div><h1>${esc(p.name)}</h1><p>${esc(p.desc || p.owner || '')}</p></div></div>
    <div class="actions"><button class="play-btn xl" data-act="play-all" style="background:${SRC[source].color}">${PLAY_SVG}</button><button class="ic" data-act="shuffle-all" title="Riproduci in ordine casuale"><svg viewBox="0 0 24 24"><path d="M17 3h4v4h-2V6.4l-4.3 4.3-1.4-1.4L17.6 5H17zM3 6h3.6l11 11H19v-1h2v4h-4v-2h.6L6.6 8H3zm0 10h3.6l2.7-2.7 1.4 1.4L7.4 18H3z"/></svg></button></div>
    <div id="pltracks">${'<div class="skeleton" style="height:56px;margin:6px 0"></div>'.repeat(6)}</div>`;
  try {
    const tracks = await Data.tracksOf(source, id);
    if ($('#pltracks')) $('#pltracks').innerHTML = trackRows(tracks, p.name);
    const tot = tracks.reduce((s, t) => s + (t.duration || 0), 0);
    $('.hero p').textContent = `${p.owner ? p.owner + ' · ' : ''}${tracks.length} brani${tot ? ' · ' + Math.round(tot / 60) + ' min' : ''}`;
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

async function viewAccounts() {
  const g = Google.connected ? await Google.me().catch(() => null) : null;
  const spLinks = SpotifyLinks.all();
  const step = (n, done) => `<span class="step ${done ? 'done' : ''}">${done ? '✓' : n}</span>`;
  view().innerHTML = `
    <div class="g-hero">
      ${g ? `
        <div class="g-user">
          ${g.image ? `<img src="${esc(g.image)}" alt="" referrerpolicy="no-referrer">` : `<div class="g-ph">${esc((g.name || 'G')[0])}</div>`}
          <div><small>Accesso effettuato con Google</small><b>${esc(g.name || 'Account Google')}</b>${g.email ? `<span>${esc(g.email)}</span>` : ''}</div>
        </div>
        <div class="row-btns"><button class="btn ghost" data-act="g-renew">Rinnova sessione</button><button class="btn danger" data-act="g-out">Esci</button></div>` : `
        <div>
          <h1>Un solo accesso, tutta la tua musica</h1>
          <p>Accedi con il tuo account Google: YouTube e YouTube Music si collegano subito, con le tue playlist e i brani che ti piacciono.</p>
        </div>
        <button class="g-btn" data-act="g-in">${G_LOGO}<span>Accedi con Google</span></button>`}
    </div>

    <h2 class="section">I tuoi servizi</h2>
    <div class="svc-list">
      <div class="svc-row" data-src="ytmusic">
        ${step(1, !!g)}<div class="svc-logo">${LOGOS.ytmusic}</div>
        <div class="svc-txt"><b>YouTube Music</b><small>${g ? 'Collegato con Google' : 'Si collega con “Accedi con Google”'}</small></div>
        ${g ? '<span class="pill on">Collegato</span>' : `<button class="btn svc sm" data-act="g-in">${G_LOGO_SM} Collega</button>`}
      </div>
      <div class="svc-row" data-src="youtube">
        ${step(1, !!g)}<div class="svc-logo">${LOGOS.youtube}</div>
        <div class="svc-txt"><b>Podcast da YouTube</b><small>${g ? 'Solo audio · i video normali vengono nascosti' : 'Si collega con “Accedi con Google”'}</small></div>
        ${g ? '<span class="pill on">Collegato</span>' : `<button class="btn svc sm" data-act="g-in">${G_LOGO_SM} Collega</button>`}
      </div>
      <div class="svc-row sp-row" data-src="spotify">
        ${step(2, spLinks.length > 0)}<div class="svc-logo">${LOGOS.spotify}</div>
        <div class="svc-txt"><b>Spotify</b><small>Incolla il link di una tua playlist, album o brano (in Spotify: <b>Condividi → Copia link</b>)</small></div>
        <form class="sp-add" data-form="sp-add">
          <input id="spLink" placeholder="https://open.spotify.com/playlist/…" autocomplete="off">
          <button class="btn svc sm" type="submit">Aggiungi</button>
        </form>
        ${spLinks.length ? `<div class="sp-links">${spLinks.map(l => `<div class="sp-link"><a href="#/pl/spotify/${encodeURIComponent(l.id)}">${thumb({ ...l, title: l.name })}<span><b>${esc(l.name)}</b><small>${SpotifyLinks.KINDS[l.kind]}</small></span></a><button class="ic sm" title="Rimuovi" data-act="sp-del" data-id="${esc(l.id)}"><svg viewBox="0 0 24 24"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg></button></div>`).join('')}</div>` : ''}
      </div>
      <div class="svc-row" data-src="amazon">
        <span class="step muted">–</span><div class="svc-logo">${LOGOS.amazon}</div>
        <div class="svc-txt"><b>Amazon Music</b><small>Amazon non accetta l'accesso Google né app esterne: si apre Amazon Music</small></div>
        <a class="btn ghost sm" target="_blank" rel="noopener" href="https://music.amazon.it/my/library">Apri</a>
      </div>
    </div>

    ${Google.clientId ? '' : `<details class="help" id="setup" open>
      <summary>Configurazione iniziale</summary>
      <ol><li><b>Google:</b> incolla l'ID client OAuth (origine autorizzata <code>${esc(location.origin)}</code>).
        <input id="gId" placeholder="Incolla qui l'ID client Google"></li></ol>
      <button class="btn" data-act="save-ids">Salva</button>
    </details>`}
    <p style="color:var(--muted);font-size:12.5px;margin-top:18px">I token restano solo su questo dispositivo (localStorage). Echos non ha server.</p>`;
}

/* ============================================================ ROUTER */
function render() {
  const [, route = 'home', a, b] = (location.hash || '#/home').split('/');
  $$('[data-route]').forEach(el => el.classList.toggle('active', el.dataset.route === route || (route === 'pl' && el.dataset.route === 'library')));
  $('#greeting').textContent = route === 'home' ? greeting() : { search: 'Cerca', library: 'Libreria', accounts: 'Account', pl: '' }[route] ?? '';
  $('#main').scrollTop = 0;
  renderSide();
  if (route === 'search') return viewSearch();
  if (route === 'library') return viewLibrary();
  if (route === 'accounts') return viewAccounts();
  if (route === 'pl') return viewPlaylist(a, decodeURIComponent(b || ''));
  return viewHome();
}
async function renderSide() {
  $('#sideServices').innerHTML = [['spotify', Spotify.connected || SpotifyLinks.all().length > 0], ['ytmusic', Google.connected], ['youtube', Google.connected], ['amazon', false]]
    .map(([k, on]) => `<a href="#/accounts" class="svc-dot ${on ? 'on' : ''}" style="--c:${SRC[k].color}"><i></i>${SRC[k].name}</a>`).join('');
  const pls = await Data.playlists();
  $('#sidePlaylists').innerHTML = pls.map(p => `<a class="side-pl" href="#/pl/${p.source}/${encodeURIComponent(p.id)}">${p.liked ? `<div class="thumb gen" style="background:linear-gradient(135deg,${p.source === 'spotify' ? '#4c1d95,#8b5cf6' : '#7f1d1d,#ef4444'});font-size:16px">♥</div>` : thumb({ ...p, title: p.name })}<div><b>${esc(p.name)}</b><small>${SRC[p.source].name}</small></div></a>`).join('');
  const sp = Spotify.connected && await Spotify.me().catch(() => null);
  const g = !sp && Google.connected && await Google.me().catch(() => null);
  const img = sp?.images?.[0]?.url || g?.image, name = sp?.display_name || g?.name || '';
  const av = $('#avatarBtn');
  av.style.backgroundImage = img ? `url('${img}')` : ''; av.textContent = img ? '' : (name[0] || '♪').toUpperCase();
}
function renderQueue() {
  const q = Player.queue.slice(Player.index);
  $('#queueList').innerHTML = q.length ? q.map((t, k) => `<div class="tr ${k === 0 ? 'playing' : ''}" data-q="${Player.index + k}" data-id="${esc(t.id)}">${thumb(t)}<div class="t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="src-badge" data-src="${t.source}">${SRC[t.source].name}</span></div>`).join('') : '<div class="empty">La coda è vuota</div>';
}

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
  const t = e.target.closest('[data-act],[data-playlist],.tr,.card[data-row],[data-filter],[data-lib],[data-genre]');
  if (!t) return;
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
    case 'save-ids': saveIds(); toast('Configurazione salvata ✓'); return render();
    case 'sp-del':
      SpotifyLinks.remove(t.dataset.id); toast('Rimosso da Echos');
      if (location.hash.startsWith('#/pl/')) { location.hash = '#/accounts'; return; }
      return render();
    case 'g-in':
      saveIds();
      if (!Google.clientId) return needSetup('#gId', 'Prima incolla l\'ID client Google (configurazione iniziale)');
      return Google.login();
    case 'g-renew': Google.expired = false; return Google.login('');
    case 'g-out': Google.logout(); toast('Google scollegato'); return render();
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
$('#avatarBtn').onclick = () => location.hash = '#/accounts';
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
  ms.setActionHandler('play', () => Player.engine?.play());
  ms.setActionHandler('pause', () => Player.engine?.pause());
  ms.setActionHandler('nexttrack', () => Player.next());
  ms.setActionHandler('previoustrack', () => Player.prev());
  try { ms.setActionHandler('seekto', d => Player.engine?.seek(d.seekTime)); } catch { }
}
window.addEventListener('hashchange', render);
window.addEventListener('resize', placeYt);
setInterval(() => Player.engine && Player.sync(), 500);

/* ============================================================ BOOT */
(async () => {
  syncToggles();
  if (await Spotify.handleCallback().catch(() => false)) Data.reset();
  if (store.get('g.token') && !(await Google.token())) Google.expired = true;
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { });
    // Quando esce una versione nuova, ricarica da solo una volta
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
  }
})();
