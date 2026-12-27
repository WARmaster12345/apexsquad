// ApexSquad: every coin and item change happens here on the server, so nobody can give themselves coins.
// Needs the Vercel environment variable FIREBASE_SERVICE_ACCOUNT (keep it secret).
const admin = require('firebase-admin');
const CATALOG = require('../lib/catalog.json');
const OWNER = (process.env.OWNER_EMAIL || 'aryanjain2040@gmail.com').toLowerCase();
function app() { if (admin.apps.length) return admin.app(); return admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }); }
const hits = new Map();
function limited(uid) { const now = Date.now(), a = (hits.get(uid) || []).filter(t => now - t < 60000); a.push(now); hits.set(uid, a); return a.length > 90; }
class E extends Error { constructor(msg, code = 400) { super(msg); this.code = code; } }

// ---------- shared rules (kept in step with the app) ----------
const dayKey = (now, tz) => { const d = new Date(now - tz * 60000); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };
const weekKey = (now, tz) => { const d = new Date(now - tz * 60000); const day = (d.getUTCDay() + 6) % 7; const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)); return m.toISOString().slice(0, 10); };
const isPlus = p => (+p.plus || 0) > Date.now();
const MIS = { m: 40, g: 75, w: 100, r: 30, k: 60, c: 50, s: 40, q: 60 };
const ACH = {
  w1: [100, (p) => cnt(p, 'w') >= 1], w10: [300, (p) => cnt(p, 'w') >= 10], w50: [1000, (p) => cnt(p, 'w') >= 50],
  g10: [150, (p) => cnt(p, 'g') >= 10], g50: [500, (p) => cnt(p, 'g') >= 50], g200: [1500, (p) => cnt(p, 'g') >= 200],
  k5: [200, (p) => ((p.cntT || {}).kart || {}).w >= 5], c5: [200, (p) => ((p.cntT || {}).chess || {}).w >= 5],
  f1: [50, (p, f) => f >= 1], f5: [200, (p, f) => f >= 5], f10: [500, (p, f) => f >= 10],
  s7: [500, (p) => (+p.dstreak || 0) >= 7], gift1: [100, (p) => (+p.sentGift || 0) >= 1]
};
const cnt = (p, k) => +((p.cnt || {})[k]) || 0;
const PLANS = { 7: 800, 30: 2500, 90: 6000 };
const loMult = t => Math.floor(Math.exp(0.12 * t / 1000) * 100) / 100;
const loCrash = () => { const u = Math.random(); if (u < 0.03) return 1; return Math.min(1000, Math.max(1, Math.floor(97 / (100 * (1 - u)) * 100) / 100)); };
const LO_LIMITS = { '16': { max: 200, daily: 1000 }, '18': { max: 1000, daily: 3000 } };
function shopRng(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function saleMap(dk) {
  const r = shopRng('apex' + dk), all = CATALOG.cats.flatMap(c => c.items.map(x => ({ k: c.k, x })));
  const pick = (arr, n) => { const a = arr.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
  const featured = pick(all.filter(e => e.x.p >= 1000 && !e.x.asc && !e.x.col && !e.x.up), 4), fk = new Set(featured.map(e => e.k + ':' + e.x.id));
  const sale = pick(all.filter(e => e.x.p >= 800 && !e.x.plus && !e.x.asc && !e.x.col && !e.x.up && !fk.has(e.k + ':' + e.x.id)), 8).map(e => ({ ...e, off: [20, 25, 30, 35, 40][Math.floor(r() * 5)] }));
  return Object.fromEntries(sale.map(e => [e.k + ':' + e.x.id, e.off]));
}
function item(k, id) { const c = CATALOG.cats.find(c => c.k === k); return c && c.items.find(x => x.id === id); }
// ❄️ Winter + ☢️ Doomsday specials leave the shop at the end of January (midnight Dubai time)
const SEASON_END = Date.UTC(2027, 0, 31, 20, 0, 0);
function price(k, id, dk) { const it = item(k, id); if (!it) return 0; const off = saleMap(dk)[k + ':' + id]; return off ? Math.max(500, Math.round(it.p * (100 - off) / 100 / 50) * 50) : it.p; }
const mutual = (a, b, ida, idb) => !!((a.friends || {})[idb] && (b.friends || {})[ida]);
const blocked = (a, idb) => !!((a.blk || {})[idb]);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

module.exports = async (req, res) => {
  if (req.method === 'GET') { res.json({ coinsServer: !!process.env.FIREBASE_SERVICE_ACCOUNT, tutor: !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY) }); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) { res.status(503).json({ error: 'not set up' }); return; }
  let dec;
  try { app(); dec = await admin.auth().verifyIdToken(String(req.headers.authorization || '').replace(/^Bearer /, '')); } catch (e) { res.status(401).json({ error: 'Please sign in again.' }); return; }
  if (!dec.email_verified) { res.status(403).json({ error: 'Please confirm your email first.' }); return; }
  const uid = dec.uid, owner = String(dec.email || '').toLowerCase() === OWNER;
  if (limited(uid)) { res.status(429).json({ error: 'Slow down a little.' }); return; }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const tz = Math.max(-840, Math.min(840, Math.round(+b.tz || 0))), now = Date.now(), dk = dayKey(now, tz);
  const db = admin.firestore(), FV = admin.firestore.FieldValue;
  const pRef = db.doc('profiles/' + uid), sRef = db.doc('srv/' + uid);
  try {
    if ((await db.doc('banned/' + uid).get()).exists) throw new E('You are banned.', 403);
    const out = await db.runTransaction(async tx => {
      const [ps, ss] = await Promise.all([tx.get(pRef), tx.get(sRef)]);
      if (!ps.exists) throw new E('Profile not ready yet.', 409);
      const p = ps.data(), s = ss.exists ? ss.data() : {};
      const day = s.day && s.day.d === dk ? s.day : { d: dk, g: 0, mis: {}, lo: 0, gifts: 0 };
      const coins = +p.coins || 0;
      // admins the owner appoints get shop items free (only when buying, never for gifts or coins)
      const staff = owner || p.admin === true, free = owner || (staff && b.action === 'buy');
      const pay = (n) => { if (!owner) up.coins = (up.coins != null ? up.coins : coins) + n; };
      const spend = (n) => { if (free) return; const c = up.coins != null ? up.coins : coins; if (c < n) throw new E('Not enough coins'); up.coins = c - n; };
      const up = {}, sup = {};
      const done = (r) => { if (Object.keys(up).length) tx.update(pRef, up); sup.day = day; tx.set(sRef, sup, { merge: true }); return r; };
      switch (b.action) {
        case 'daily': {
          if (p.daily === dk) return done({ already: true });
          const y = dayKey(now - 864e5, tz), st = p.daily === y ? (+p.dstreak || 0) + 1 : 1;
          const bonus = (isPlus(p) ? 100 : 50) + 10 * Math.min(st, 10);
          up.daily = dk; up.dstreak = st; pay(bonus); return done({ bonus, streak: st });
        }
        case 'reward': {
          const gid = String(b.gid || ''); if (!/^[A-Za-z0-9_-]{1,80}$/.test(gid)) throw new E('Bad game');
          const rw = s.rw || {}; if (rw[gid]) return done({ amt: 0, already: true });
          const gs = await tx.get(db.doc('games/' + gid)); if (!gs.exists) throw new E('No game');
          const G = gs.data(), pl = Array.isArray(G.pl) ? G.pl : [];
          if (G.status !== 'done' || !pl.includes(uid)) throw new E('Game not finished');
          const dur = (+G.end || 0) - (+G.t0 || 0), real = dur >= 20000 && dur < 6 * 3600e3;
          const others = pl.filter(x => x !== uid), oppKey = others.length === 1 ? others[0] : '';
          day.opp = day.opp || {};
          let win = Array.isArray(G.win) && G.win.includes(uid) && pl.length >= 2 && real;
          if (win && oppKey && (day.opp[oppKey] || 0) >= 5) win = false;
          if (win && oppKey) day.opp[oppKey] = (day.opp[oppKey] || 0) + 1;
          const keys = Object.keys(rw); const nrw = { ...rw, [gid]: now }; if (keys.length > 300) for (const k of keys.sort((a, c) => rw[a] - rw[c]).slice(0, 100)) delete nrw[k];
          sup.rw = nrw;
          let amt = 0;
          if (real && day.g < 30) { amt = Math.round((25 + (win ? 60 : 0)) * (isPlus(p) ? 1.5 : 1)); day.g++; pay(amt); }
          const c0 = p.cnt || {}, ct = p.cntT || {}, t = String(G.type || 'game').slice(0, 20), wk = weekKey(now, tz), w0 = p.wk && p.wk.k === wk ? p.wk : { k: wk, g: 0, w: 0 };
          up.cnt = { ...c0, g: (+c0.g || 0) + 1, w: (+c0.w || 0) + (win ? 1 : 0) };
          up.cntT = { ...ct, [t]: { g: ((ct[t] || {}).g || 0) + 1, w: ((ct[t] || {}).w || 0) + (win ? 1 : 0) } };
          up.wk = { k: wk, g: w0.g + 1, w: w0.w + (win ? 1 : 0) };
          if (t === 'kart' && G.st && G.st.lap && +G.st.lap[uid] > 0) { const best = Math.max(3000, +G.st.lap[uid]), lb = p.lb || {}, key = 'kart' + (+G.st.tr || 0); if (!lb[key] || best < lb[key]) up.lb = { ...lb, [key]: best }; }
          return done({ amt, win });
        }
        case 'solo-start': {
          const g = String(b.game || ''); if (!['cricket', 'golf', 'fc', 'gp'].includes(g)) throw new E('Unknown game');
          sup.solo = { ...(s.solo || {}), [g]: { t0: now } }; return done({ ok: true });
        }
        case 'score': {
          const g = String(b.game || ''); if (!['cricket', 'golf', 'fc', 'gp'].includes(g)) throw new E('Unknown game');
          const ses = (s.solo || {})[g]; if (!ses || !ses.t0) return done({ ok: false, why: 'no session' });
          const secs = (now - ses.t0) / 1000, MIN = { cricket: 120, golf: 240, fc: 90, gp: 60 };
          sup.solo = { ...(s.solo || {}), [g]: { t0: now } };
          if (secs < MIN[g] || secs > 4 * 3600) return done({ ok: false, why: 'too quick' });
          if (g === 'cricket' && !(+b.runs <= Math.max(36, secs * 0.9))) return done({ ok: false, why: 'not possible' });
          if (g === 'golf' && (+b.holes === 18 ? (secs < 600 || +b.toPar < -14) : (+b.toPar < -8))) return done({ ok: false, why: 'not possible' });
          if (g === 'fc' && !(+b.goals <= Math.max(3, secs / 12))) return done({ ok: false, why: 'not possible' });
          day.sc = (day.sc || 0) + 1; if (day.sc > 60) return done({ ok: false });
          const lb = { ...(p.lb || {}) }, ct = p.cntT || {}, win = !!b.win;
          if (g === 'cricket') { const r = Math.floor(+b.runs); if (r >= 0 && r <= 1500 && r > (lb.cricket || 0)) lb.cricket = r; }
          if (g === 'golf') { const tp = Math.round(+b.toPar), h = +b.holes === 18 ? 18 : 9, k = 'golf' + h; if (tp >= -30 && tp <= 150 && (lb[k] == null || tp < lb[k])) lb[k] = tp; }
          if (g === 'fc') { const gl = Math.floor(+b.goals); if (gl >= 0 && gl <= 40 && gl > (lb.fcGoals || 0)) lb.fcGoals = gl; }
          if (g === 'gp') { if (b.mp) return done({ ok: false }); const pos = Math.floor(+b.pos); if (pos >= 1 && pos <= 3) lb.gpPod = (lb.gpPod || 0) + 1; }
          const key = g === 'gp' ? 'gpsolo' : g;
          up.lb = lb; up.cntT = { ...ct, [key]: { g: ((ct[key] || {}).g || 0) + 1, w: ((ct[key] || {}).w || 0) + (win ? 1 : 0) } };
          if (win) { const wk = weekKey(now, tz), w0 = p.wk && p.wk.k === wk ? p.wk : { k: wk, g: 0, w: 0 }; up.wk = { k: wk, g: w0.g + 1, w: w0.w + 1 }; }
          return done({ ok: true });
        }
        case 'spin': {
          if (p.spin === dk) throw new E('Come back tomorrow for another spin');
          const W = [[20, 30], [40, 25], [75, 20], [120, 13], [200, 8], [500, 3.5], [1000, .5]]; let r = Math.random() * 100, prize = 20;
          for (const [v, w] of W) { if (r < w) { prize = v; break; } r -= w; }
          if (isPlus(p)) prize *= 2; up.spin = dk; pay(prize); return done({ prize });
        }
        case 'mission': {
          const k = String(b.k || ''); if (!MIS[k]) throw new E('Unknown mission');
          if (day.mis[k]) throw new E('Already claimed'); if (Object.keys(day.mis).length >= 3) throw new E('All missions claimed today');
          day.mis[k] = 1; pay(MIS[k]); return done({ amt: MIS[k] });
        }
        case 'ach': {
          const id = String(b.id || ''), a = ACH[id]; if (!a) throw new E('Unknown achievement'); if ((p.ach || {})[id]) throw new E('Already claimed');
          let fr = 0; const ids = Object.keys(p.friends || {}).filter(k => p.friends[k]).slice(0, 60);
          if (id[0] === 'f' && ids.length) { const docs = await Promise.all(ids.map(i => tx.get(db.doc('profiles/' + i)))); fr = docs.filter(d => d.exists && ((d.data().friends || {})[uid])).length; }
          if (!a[1](p, fr)) throw new E('Not unlocked yet');
          up.ach = { ...(p.ach || {}), [id]: true }; pay(a[0]); return done({ amt: a[0] });
        }
        case 'buy': {
          const k = String(b.kind || ''), id = String(b.id || ''), it = item(k, id); if (!it) throw new E('No such item');
          if (it.plus && !isPlus(p) && !staff) throw new E('Needs Plus'); if ((p.owned || {})[k + ':' + id]) throw new E('You already own it');
          if (it.col && now >= SEASON_END) throw new E('This has left the shop. Limited items can’t be bought any more.');
          if (it.asc && !owner && !(p.owned || {})[k + ':' + it.base]) throw new E('Own the normal version first, then you can ascend it.');
          if (it.req && !owner && !(p.owned || {})[k + ':' + it.req]) throw new E('Buy the level before this one first.');
          const pr = price(k, id, dk); spend(pr); up.owned = { ...(p.owned || {}), [k + ':' + id]: true }; up[k] = id; sup.paid = { [k + ':' + id]: free ? 0 : pr }; sup.nosell = { [k + ':' + id]: FV.delete() }; return done({ price: pr });
        }
        case 'plus': {
          const d = +b.days, pr = PLANS[d]; if (!pr) throw new E('Bad plan'); spend(pr);
          up.plus = Math.max(now, +p.plus || 0) + d * 864e5; return done({ until: up.plus });
        }
        case 'gift': {
          const to = String(b.to || ''); if (!/^[A-Za-z0-9_-]{1,128}$/.test(to) || to === uid) throw new E('Bad friend');
          if (day.gifts >= 20) throw new E('That’s a lot of gifts today! Try again tomorrow.');
          const ts = await tx.get(db.doc('profiles/' + to)); if (!ts.exists) throw new E('No such person'); const tp = ts.data();
          if (!mutual(p, tp, uid, to)) throw new E('You can only gift friends'); if (blocked(tp, uid) || blocked(p, to)) throw new E('You can’t send gifts to this person');
          if ((tp.priv || {}).gifts === 'off') throw new E((tp.name || 'They').split(' ')[0] + ' has turned gifts off');
          const msg = String(b.msg || '').slice(0, 80); let g;
          if (b.coins != null) { const c = Math.floor(+b.coins); if (!(c >= 10 && c <= 5000)) throw new E('Pick between 10 and 5,000 coins'); spend(c); g = { coins: c }; }
          else { const k = String(b.kind || ''), id = String(b.id || ''), it = item(k, id); if (!it) throw new E('No such item'); if (it.plus) throw new E('Plus items can’t be gifted'); if (it.up) throw new E('Upgrades can’t be gifted'); if (it.col && now >= SEASON_END) throw new E('This has left the shop.'); if ((tp.owned || {})[k + ':' + id]) throw new E('They already have it'); spend(price(k, id, dk)); g = { kind: k, id }; }
          const gid = newId(), cid = 'dm-' + [uid, to].sort().join('-').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 180);
          const dkey = new Date(now).toISOString().slice(0, 10), mid = newId();
          const cs = await tx.get(db.doc('chats/' + cid));
          tx.set(db.doc('giftsrv/' + gid), { from: uid, to, ...g, msg, at: now, open: false, cid, day: dkey, mid });
          if (!cs.exists) tx.set(db.doc('chats/' + cid), { dm: true, members: [uid, to].sort(), name: '', by: uid, at: now, last: { t: '🎁 Sent a gift', by: uid, at: now } });
          else tx.update(db.doc('chats/' + cid), { last: { t: '🎁 Sent a gift', by: uid, at: now } });
          tx.set(db.doc('chats/' + cid + '/days/' + dkey), { day: dkey, m: { [mid]: { k: 'gift', to, ...g, msg, gs: gid, by: uid, at: now } } }, { merge: true });
          day.gifts++; up.sentGift = (+p.sentGift || 0) + 1; return done({ gid, cid });
        }
        case 'giftopen': {
          const gs = String(b.gs || ''); if (!/^[A-Za-z0-9]{4,40}$/.test(gs)) throw new E('Bad gift');
          const gr = db.doc('giftsrv/' + gs), g = await tx.get(gr); if (!g.exists) throw new E('No such gift'); const G = g.data();
          if (G.to !== uid) throw new E('Not your gift'); if (G.open) return done({ already: true, ...G });
          if (G.coins) pay(+G.coins); else { up.owned = { ...(p.owned || {}), [G.kind + ':' + G.id]: true }; sup.nosell = { [G.kind + ':' + G.id]: true }; }
          tx.update(gr, { open: now }); tx.set(db.doc('chats/' + G.cid + '/days/' + G.day), { m: { [G.mid]: { gc: now } } }, { merge: true });
          return done({ ...G, open: now });
        }
        case 'ivote': {
          // vote / answer / RSVP / rate on an interactive message (polls etc.). Works in Announcements too.
          const cid = String(b.cid || ''), dk = String(b.day || ''), mid = String(b.id || '');
          if (!/^[\w-]{1,80}$/.test(cid) || !/^[\w-]{4,20}$/.test(dk) || !/^[A-Za-z0-9_-]{1,40}$/.test(mid)) throw new E('Bad message');
          const cs = await tx.get(db.doc('chats/' + cid)); if (!cs.exists) throw new E('No such chat'); const C = cs.data();
          if (!owner && !C.ann && !(C.members || []).includes(uid)) throw new E('You’re not in this chat', 403);
          const dr = db.doc('chats/' + cid + '/days/' + dk), ds = await tx.get(dr), M = ds.exists && ds.data().m && ds.data().m[mid];
          if (!M) throw new E('Message not found');
          const n = (M.opts || []).length, c = b.c, isInt = x => Number.isInteger(x);
          let val;
          if (M.k === 'poll') {
            if (M.end && now > M.end) throw new E('This poll is closed');
            if (M.multi) { if (!Array.isArray(c) || c.length > n || !c.every(x => isInt(x) && x >= 0 && x < n) || new Set(c).size !== c.length) throw new E('Bad choice'); val = c; }
            else { if (!isInt(c) || c < 0 || c >= n) throw new E('Bad choice'); val = c; }
          } else if (M.k === 'quiz') {
            if (M.v && M.v[uid] != null) throw new E('You already answered');
            if (!isInt(c) || c < 0 || c >= n) throw new E('Bad answer'); val = c;
          } else if (M.k === 'rsvp') { if (!['yes', 'maybe', 'no'].includes(c)) throw new E('Bad reply'); val = c; }
          else if (M.k === 'rate') { if (!isInt(c) || c < 1 || c > 5) throw new E('Ratings are 1 to 5'); val = c; }
          else throw new E('You can’t vote on that');
          tx.set(dr, { m: { [mid]: { v: { [uid]: val } } } }, { merge: true });
          return done({ ok: true });
        }
        case 'lo-bet': {
          const lim = owner ? { max: 5000, daily: 1e12 } : LO_LIMITS[p.ageg]; if (!lim) throw new E('Liftoff is for ages 16 and up.', 403);
          const bet = Math.floor(+b.bet); if (!(bet >= 10 && bet <= lim.max)) throw new E('Bets are 10 to ' + lim.max.toLocaleString() + ' coins');
          if (s.lo && !s.lo.done && now - s.lo.t0 < 120000) throw new E('You already have a rocket flying');
          if ((day.lo || 0) + bet > lim.daily) throw new E('Daily limit reached: ' + lim.daily.toLocaleString() + ' coins a day');
          spend(bet); day.lo = (day.lo || 0) + bet; const auto = +b.auto >= 1.01 ? Math.min(1000, +b.auto) : 0;
          sup.lo = { t0: now, crash: loCrash(), bet, auto, done: false }; return done({ t0: now, limit: lim });
        }
        case 'lo-cash': case 'lo-status': {
          const L = s.lo; if (!L || L.done) return done({ idle: true, crash: L && L.done ? L.crash : null });
          const m = loMult(Math.max(0, now - L.t0 - 250));
          if (L.auto && m >= L.auto && L.auto < L.crash) { const win = Math.floor(L.bet * L.auto); pay(win); sup.lo = { ...L, done: true }; return done({ cashed: L.auto, win, crash: L.crash, auto: true }); }
          if (m >= L.crash) { sup.lo = { ...L, done: true }; return done({ crashed: true, crash: L.crash }); }
          if (b.action === 'lo-status') return done({ flying: true });
          const win = Math.floor(L.bet * m); pay(win); sup.lo = { ...L, done: true }; return done({ cashed: m, win, crash: L.crash });
        }
        case 'admin': {
          if (!owner) throw new E('Admin only', 403); const to = String(b.to || ''); const tr = db.doc('profiles/' + to), ts = await tx.get(tr); if (!ts.exists) throw new E('No such person');
          const tp = ts.data(); if (b.coins) tx.update(tr, { coins: (+tp.coins || 0) + Math.max(0, Math.min(100000, Math.floor(+b.coins))) });
          if (b.plusDays) tx.update(tr, { plus: Math.max(now, +tp.plus || 0) + Math.min(365, +b.plusDays) * 864e5 });
          if (b.setAdmin != null) {
            // only the owner can make or remove admins, and under-13s can't be admins
            if (b.setAdmin && tp.ageg === 'u13') throw new E('Under-13s can’t be admins.');
            tx.update(tr, { admin: !!b.setAdmin });
          }
          return done({ ok: true });
        }
        case 'sell': {
          // sell something you bought for 75% of what you paid. Gifts and birthday presents can't be sold.
          const k = String(b.kind || ''), id = String(b.id || ''), it = item(k, id), key = k + ':' + id, own = p.owned || {};
          if (!it) throw new E('No such item'); if (!own[key]) throw new E('You don’t own that');
          if (it.plus) throw new E('Plus items can’t be sold');
          if ((s.nosell || {})[key]) throw new E('Gifts and birthday presents can’t be sold');
          if (!it.asc && own[k + ':asc-' + id]) throw new E('Sell the Ascended version first');
          if (it.up && CATALOG.cats.some(c => c.k === k && c.items.some(x => x.req === id && own[k + ':' + x.id]))) throw new E('Sell the higher level first');
          const paid = (s.paid || {})[key], refund = Math.floor((paid != null ? +paid : it.p) * 0.75);
          if (b.dry) return { refund, paid: paid != null };
          const no = { ...own }; delete no[key]; up.owned = no; if (p[k] === id) up[k] = FV.delete();
          pay(refund); sup.paid = { [key]: FV.delete() };
          return done({ refund });
        }
        case 'bday-set': {
          if (s.bday) throw new E('Your birthday is already set. Ask the admin if it’s wrong.');
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b.date || '')); if (!m) throw new E('Pick your full birthday');
          const Y = +m[1], M = +m[2], D = +m[3], bd = new Date(Date.UTC(Y, M - 1, D));
          if (bd.getUTCMonth() !== M - 1 || Y < 1900 || bd.getTime() > now) throw new E('That date doesn’t look right');
          const t = new Date(now - tz * 60000); let age = t.getUTCFullYear() - Y; if (t.getUTCMonth() + 1 < M || (t.getUTCMonth() + 1 === M && t.getUTCDate() < D)) age--;
          const ageg = age < 13 ? 'u13' : age < 16 ? '13' : age < 18 ? '16' : '18';
          sup.bday = b.date; up.ageg = ageg; up.bdmd = (M < 10 ? '0' : '') + M + '-' + (D < 10 ? '0' : '') + D; return done({ ageg });
        }
        case 'bday-gift': {
          if (!s.bday) throw new E('No birthday set'); const t = new Date(now - tz * 60000), md = s.bday.slice(5), y = t.getUTCFullYear();
          const tmd = String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
          if (md !== tmd) throw new E('It’s not your birthday today'); if (s.bdayGot === y) return done({ already: true });
          const own = p.owned || {}, pool = CATALOG.cats.flatMap(c => c.items.filter(x => !x.plus && !x.asc && !x.up && !(x.col && now >= SEASON_END) && !own[c.k + ':' + x.id]).map(x => ({ k: c.k, id: x.id })));
          const pick = pool[Math.floor(Math.random() * pool.length)];
          if (pick) { up.owned = { ...own, [pick.k + ':' + pick.id]: true }; sup.nosell = { [pick.k + ':' + pick.id]: true }; } pay(500); sup.bdayGot = y; return done({ item: pick || null, coins: 500 });
        }
        default: throw new E('Unknown action');
      }
    });
    res.json(out);
  } catch (e) {
    res.status(e instanceof E ? e.code : 500).json({ error: e instanceof E ? e.message : 'Something went wrong, try again.' });
    if (!(e instanceof E)) console.error(e);
  }
};
