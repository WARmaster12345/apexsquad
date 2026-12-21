// ApexSquad: connects the app to Firebase (logins, database, live presence).
// The app talks to `claude.use(...)`; this file provides the same calls using Firebase.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, reload } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { initializeFirestore, doc, collection, getDoc, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot, getDocs, query, where, orderBy, limit, FieldPath } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { getDatabase, ref, set, onValue, onDisconnect, remove, push, off } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js';
import { firebaseConfig, OWNER_EMAIL, VAPID_KEY } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
const rdb = getDatabase(app);

// ---------- sign-in screen ----------
const gate = document.getElementById('signin');
document.getElementById('signinBtn').onclick = async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { document.getElementById('signinErr').textContent = 'Sign-in did not work: ' + (e.code || e.message); }
};
window.__signOut = () => signOut(auth).then(() => location.reload());
// ---------- email + password, with a confirmation email ----------
const $i = id => document.getElementById(id);
const siErr = t => { $i('signinErr').textContent = t || ''; if (t) $i('signinMsg').textContent = ''; };
const siMsg = t => { $i('signinMsg').textContent = t || ''; if (t) $i('signinErr').textContent = ''; };
const ERRTXT = { 'auth/invalid-email': 'That email address doesn’t look right.', 'auth/missing-password': 'Please type a password.', 'auth/weak-password': 'Use a password with at least 8 characters.',
  'auth/email-already-in-use': 'That email already has an account. Press Sign in instead (or Continue with Google if you used Google before).', 'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'No account with that email. Press Create account.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.', 'auth/operation-not-allowed': 'Email sign-in isn’t switched on yet. (Admin: turn on Email/Password in Firebase → Authentication.)', 'auth/network-request-failed': 'No internet connection.' };
const errText = e => ERRTXT[e && e.code] || ('Sign-in did not work: ' + ((e && (e.code || e.message)) || e));
const showVerify = u => { $i('siMain').classList.add('hide'); $i('siVerify').classList.remove('hide'); $i('siVEmail').textContent = u.email; };
let siBusy = false;
$i('siForm').addEventListener('submit', async ev => {
  ev.preventDefault(); if (siBusy) return;
  const mode = (ev.submitter && ev.submitter.dataset.m) || 'in', email = $i('siEmail').value.trim(), pass = $i('siPass').value;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { siErr('Please type your email address.'); return; }
  if (pass.length < 8) { siErr('Passwords need at least 8 characters.'); return; }
  siBusy = true; siErr(''); siMsg(mode === 'up' ? 'Creating your account…' : 'Signing in…');
  try {
    if (mode === 'up') { const c = await createUserWithEmailAndPassword(auth, email, pass); await sendEmailVerification(c.user); showVerify(c.user); siMsg('Confirmation email sent!'); }
    else { await signInWithEmailAndPassword(auth, email, pass); siMsg(''); }
  } catch (e) { siErr(errText(e)); } finally { siBusy = false; }
});
$i('siForgot').onclick = async () => {
  const email = $i('siEmail').value.trim(); if (!email) { siErr('Type your email above first, then press Forgot password.'); return; }
  try { await sendPasswordResetEmail(auth, email); siMsg('If there’s an account for ' + email + ', a reset link is on its way.'); } catch (e) { siErr(errText(e)); }
};
$i('siVResend').onclick = async () => { try { if (auth.currentUser) { await sendEmailVerification(auth.currentUser); siMsg('Sent again. Check your inbox and spam folder.'); } } catch (e) { siErr(errText(e)); } };
$i('siVOut').onclick = () => window.__signOut();
$i('siVDone').onclick = async () => {
  const u = auth.currentUser; if (!u) return; siErr('');
  try { await reload(u); if (!u.emailVerified) { siErr('Not confirmed yet. Open the link in the email, then press this again.'); return; } await u.getIdToken(true); location.reload(); } catch (e) { siErr(errText(e)); }
};
// push notifications (needs VAPID_KEY in firebase-config.js)
window.__pushToken = async (reg) => { try { if (!VAPID_KEY || !reg || !(await isSupported())) return null; return await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg }); } catch (e) { return null; } };
window.__idToken = () => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null));

// ---------- database ----------
const ERR = { 'not-found': 'invalid_argument', 'permission-denied': 'invalid_argument', 'invalid-argument': 'invalid_argument', 'failed-precondition': 'invalid_argument', 'resource-exhausted': 'resource_exhausted', 'unavailable': 'unavailable' };
const mapErr = e => ({ code: ERR[String(e && e.code || '').replace(/^firestore\//, '')] || 'unavailable', message: (e && e.message) || String(e) });
const wrap = async p => { try { return await p; } catch (e) { throw mapErr(e); } };
const isPlain = v => v && typeof v === 'object' && !Array.isArray(v);
function flatten(obj, pre = [], out = []) {
  for (const k of Object.keys(obj)) { const v = obj[k]; if (v === undefined) continue;
    if (isPlain(v) && Object.keys(v).length) flatten(v, [...pre, k], out); else out.push([[...pre, k], v]); }
  return out;
}
const docSnap = s => ({ id: s.id, exists: s.exists(), data: () => (s.exists() ? s.data() : undefined), metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } });
const qSnap = s => { const docs = s.docs.map(docSnap); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites }, docChanges: () => s.docChanges().map(c => ({ type: c.type, doc: docSnap(c.doc), oldIndex: c.oldIndex, newIndex: c.newIndex })) }; };
function docRef(path) {
  const r = doc(fs, path);
  return {
    id: r.id, path,
    get: () => wrap(getDoc(r).then(docSnap)),
    set: d => wrap(setDoc(r, d)),
    update: d => { const f = flatten(d); if (!f.length) return Promise.resolve(); const args = []; for (const [p, v] of f) args.push(new FieldPath(...p), v); return wrap(updateDoc(r, ...args)); },
    delete: () => wrap(deleteDoc(r)),
    acquire: async () => ({ acquired: true }), // usernames are protected by the database rules instead
    onSnapshot: (next, err) => onSnapshot(r, s => next(docSnap(s)), e => err && err(mapErr(e))),
    collection: sub => colRef(path + '/' + sub),
  };
}
function colRef(path, cons = []) {
  const c = collection(fs, path);
  const q = () => (cons.length ? query(c, ...cons) : c);
  return {
    path,
    where: (f, op, v) => colRef(path, [...cons, where(f, op, v)]),
    orderBy: (f, d) => colRef(path, [...cons, orderBy(f, d || 'asc')]),
    limit: n => colRef(path, [...cons, limit(n)]),
    get: () => wrap(getDocs(q()).then(qSnap)),
    onSnapshot: (next, err) => onSnapshot(q(), s => next(qSnap(s)), e => err && err(mapErr(e))),
    doc: id => docRef(id ? path + '/' + id : doc(c).path),
    add: async d => { const r = await wrap(addDoc(c, d)); return docRef(r.path); },
  };
}
const dbNS = { doc: docRef, collection: p => colRef(p) };

// ---------- live presence (who's online, live games) ----------
function makeRoom(base, uid) {
  const connId = push(ref(rdb, 'conns')).key;
  const myRef = ref(rdb, base + '/' + uid + '/' + connId);
  onDisconnect(myRef).remove();
  let mine = {}, peers = [], handlers = [], timer = 0, last = 0, live = true;
  const flush = () => { timer = 0; last = Date.now(); if (live) set(myRef, { ...mine, _t: Date.now() }).catch(() => {}); };
  const listRef = ref(rdb, base);
  const cb = s => {
    const v = s.val() || {}, arr = [];
    for (const [u, conns] of Object.entries(v)) for (const [cid, p] of Object.entries(conns || {})) {
      if (!p || Date.now() - (p._t || 0) > 10 * 60 * 1000) continue;
      arr.push(Object.freeze({ peer: cid, by: u, isMe: u === uid, sameTab: cid === connId, kind: 'viewer', guest: false, presence: Object.freeze({ ...p }), updatedAt: Date.now() }));
    }
    peers = arr; const ch = { peers: arr, joined: [], left: [], updated: [] }; handlers.forEach(h => { try { h(ch); } catch (e) {} });
  };
  onValue(listRef, cb);
  // keep presence fresh so it isn't treated as stale
  const keep = setInterval(() => { if (Object.keys(mine).length) flush(); }, 60000);
  return {
    presence(patch) { for (const [k, v] of Object.entries(patch)) { if (v === null) delete mine[k]; else mine[k] = v; } if (!timer) timer = setTimeout(flush, Math.max(0, 66 - (Date.now() - last))); return Promise.resolve(); },
    peers: () => peers,
    onPeers(h) { handlers.push(h); setTimeout(() => h({ peers, joined: peers, left: [], updated: [] }), 0); return () => { handlers = handlers.filter(x => x !== h); }; },
    connected: () => true, onConnection(h) { setTimeout(() => h(true), 0); return () => {}; },
    emit: async () => {}, on: () => () => {},
    async leave() { live = false; clearInterval(keep); off(listRef, 'value', cb); handlers = []; await remove(myRef).catch(() => {}); },
  };
}

// ---------- the claude.use(...) answers ----------
onAuthStateChanged(auth, u => {
  if (!u) { gate.classList.remove('hide'); return; }
  if (!u.emailVerified) { gate.classList.remove('hide'); showVerify(u); return; }
  gate.classList.add('hide');
  const isOwner = !!u.email && u.emailVerified && u.email.toLowerCase() === String(OWNER_EMAIL).toLowerCase();
  const lobby = makeRoom('presence', u.uid);
  lobby.join = async name => makeRoom('rooms/' + name, u.uid);
  const userNS = {
    id: async () => u.uid, isOwner: async () => isOwner, canEdit: async () => isOwner, can: async () => true,
    me: async () => ({ name: u.displayName || (u.email || '').split('@')[0] || 'Player' }),
    profiles: async ids => { const out = {}; await Promise.all(ids.map(async id => { try { const s = await getDoc(doc(fs, 'profiles/' + id)); out[id] = { name: s.exists() ? (s.data().name || '') : '' }; } catch (e) { out[id] = { name: '' }; } })); return out; },
  };
  const downloadsNS = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); } };
  const ns = { db: dbNS, user: userNS, room: lobby, downloads: downloadsNS };
  window.__fbResolve(name => ns[name] || null);
});
