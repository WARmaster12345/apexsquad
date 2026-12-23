// ApexSquad notifications helper: shows pop-ups when the site is closed, and opens the right chat when tapped.
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyA0cKP0s46CD6j6EByTf7HEqxRQD5U2hwY",
  authDomain: "apexsquad-3784d.firebaseapp.com",
  databaseURL: "https://apexsquad-3784d-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "apexsquad-3784d",
  storageBucket: "apexsquad-3784d.firebasestorage.app",
  messagingSenderId: "252669447159",
  appId: "1:252669447159:web:36c5ba2694c10de3d1fcf2"
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage(p => {
  const d = p.data || {};
  return self.registration.showNotification(d.title || 'ApexSquad', { body: d.body || '', tag: d.chat || 'apexsquad', renotify: true, icon: '/icon-192.png', badge: '/icon-192.png', data: { chat: d.chat || '' } });
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const chat = (e.notification.data || {}).chat || '';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ openChat: chat }); return c.focus(); } }
    return clients.openWindow('/#chats');
  }));
});

// Offline: keep a copy of the app so it opens without internet (always tries the network first).
const CACHE = 'apexsquad-v2', SHELL = ['/', '/index.html', '/firebase.js', '/firebase-config.js', '/manifest.json', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // On-demand parts (games, Revise) have a new file name whenever they change, so a saved copy is always right: use it straight away.
  if (u.pathname.startsWith('/p/')) { e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; })))); return; }
  e.respondWith(fetch(r).then(res => { if (res.ok && (SHELL.includes(u.pathname) || u.pathname.startsWith('/fonts/'))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(m => m || caches.match('/index.html'))));
});
