// ApexSquad: sends push notifications for new messages to the other people in a chat.
// Needs the Vercel environment variable FIREBASE_SERVICE_ACCOUNT (the whole service-account JSON from
// Firebase > Project settings > Service accounts > Generate new private key). Keep it secret.
const admin = require('firebase-admin');
const OWNER = (process.env.OWNER_EMAIL || 'aryanjain2040@gmail.com').toLowerCase();
function app() { if (admin.apps.length) return admin.app(); return admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }); }
const hits = new Map();
function limited(uid) { const now = Date.now(), a = (hits.get(uid) || []).filter(t => now - t < 60000); a.push(now); hits.set(uid, a); return a.length > 40; }
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) { res.status(503).json({ error: 'Push notifications are not set up yet.' }); return; }
  let dec;
  try { app(); dec = await admin.auth().verifyIdToken(String(req.headers.authorization || '').replace(/^Bearer /, '')); } catch (e) { res.status(401).json({ error: 'Please sign in again.' }); return; }
  const uid = dec.uid;
  if (limited(uid)) { res.status(429).json({ error: 'Slow down' }); return; }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const chatId = String(b.chat || '').slice(0, 200);
  if (!/^[A-Za-z0-9_-]+$/.test(chatId)) { res.status(400).json({ error: 'Bad chat' }); return; }
  const db = admin.firestore();
  try {
    const cs = await db.doc('chats/' + chatId).get();
    if (!cs.exists) { res.status(404).json({ error: 'No chat' }); return; }
    const c = cs.data(), members = Array.isArray(c.members) ? c.members : [];
    if (c.self) { res.json({ sent: 0 }); return; }
    let targets;
    if (c.ann) {
      if (!dec.email_verified || String(dec.email || '').toLowerCase() !== OWNER) { res.status(403).json({ error: 'Only the admin can announce' }); return; }
      targets = (await db.collection('profiles').select().limit(1000).get()).docs.map(d => d.id);
    } else {
      if (!members.includes(uid)) { res.status(403).json({ error: 'Not a member' }); return; }
      targets = members;
    }
    targets = targets.filter(t => t && t !== uid);
    if (!targets.length) { res.json({ sent: 0 }); return; }
    const me = await db.doc('profiles/' + uid).get();
    const name = ((me.exists && me.data().name) || 'Someone').split(' ')[0];
    const title = c.ann ? '📢 ApexSquad' : c.dm ? ((me.exists && me.data().name) || name) : name + ' in ' + String(c.name || 'a group').slice(0, 40);
    const body = String(b.preview || 'New message').slice(0, 160);
    const docs = await db.getAll(...targets.map(t => db.doc('data/users/' + t + '/push')));
    const owners = [], tokens = [];
    docs.forEach((d, i) => { if (d.exists) for (const tok of Object.keys(d.data().tokens || {})) { tokens.push(tok); owners.push(targets[i]); } });
    let sent = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const batch = tokens.slice(i, i + 500);
      const r = await admin.messaging().sendEachForMulticast({ tokens: batch, data: { title, body, chat: chatId }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } });
      sent += r.successCount;
      await Promise.all(r.responses.map(async (x, j) => {
        const code = x.error && x.error.code;
        if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token' || code === 'messaging/invalid-argument') {
          await db.doc('data/users/' + owners[i + j] + '/push').update({ ['tokens.' + batch[j]]: admin.firestore.FieldValue.delete() }).catch(() => {});
        }
      }));
    }
    res.json({ sent });
  } catch (e) { res.status(500).json({ error: 'Could not send', detail: String(e.message || e).slice(0, 200) }); }
};
