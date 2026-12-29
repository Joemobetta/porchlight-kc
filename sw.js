const CACHE_NAME = 'porchlight-kc-v102';
const API_STATE_URL = 'https://porchlight-kc-api.smokeys328.workers.dev/public-state';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(function () {
      return caches.match(e.request);
    })
  );
});

async function buildLivePushNotification() {
  let title = 'Porchlight USA';
  let body = 'You have new neighborhood activity.';
  try {
    const metaCache = await caches.open('porchlight-push-meta-v1');
    const uidResp = await metaCache.match('/__push_uid.json');
    const uidObj = uidResp ? await uidResp.json() : null;
    const uid = uidObj && uidObj.userId;
    if (uid) {
      const stResp = await fetch(API_STATE_URL, { cache: 'no-store' });
      if (stResp.ok) {
        const st = await stResp.json();
        const pendingReqs = (st.friendRequests || []).filter((r) => r && r.toUserId === uid && r.status === 'pending').length;
        const unreadMsgs = (st.chats || []).filter((m) => m && !m.deleted && m.senderId !== uid && String(m.threadId || '').indexOf(uid) !== -1).length;
        const postCmts = (st.posts || []).reduce((sum, p) => {
          if (!p || p.authorId !== uid || !Array.isArray(p.comments)) return sum;
          return sum + p.comments.filter((c) => c && c.authorId !== uid).length;
        }, 0);
        const mktViews = (st.marketListings || []).reduce((sum, m) => (m && m.sellerId === uid ? sum + (m.views || 0) : sum), 0);
        const parts = [];
        if (unreadMsgs > 0) parts.push(unreadMsgs + ' chat message' + (unreadMsgs === 1 ? '' : 's'));
        if (pendingReqs > 0) parts.push(pendingReqs + ' friend request' + (pendingReqs === 1 ? '' : 's'));
        if (postCmts > 0) parts.push(postCmts + ' post comment' + (postCmts === 1 ? '' : 's'));
        if (mktViews > 0) parts.push(mktViews + ' listing view' + (mktViews === 1 ? '' : 's'));
        if (parts.length > 0) {
          title = 'Porchlight USA — Activity Update';
          body = parts.join(' • ');
        }
      }
    }
  } catch (err) {}
  return { title, body };
}

self.addEventListener('push', function (e) {
  e.waitUntil(
    (async function () {
      let payload = null;
      try {
        if (e.data) payload = e.data.json();
      } catch (err) {}
      if (!payload || !payload.title) {
        payload = await buildLivePushNotification();
      }
      return self.registration.showNotification(payload.title || 'Porchlight USA', {
        body: payload.body || 'You have new neighborhood activity.',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        data: { url: payload.url || '/' }
      });
    })()
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  const targetUrl = (e.notification && e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (let i = 0; i < clients.length; i++) {
        if ('focus' in clients[i]) return clients[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
