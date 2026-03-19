const cacheName = 'quran-v5'; // غيرنا الرقم لـ 5 حتى نضمن التحديث
const assets = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  self.skipWaiting(); // يجبر النسخة الجديدة على التفعيل فوراً
  e.waitUntil(
    caches.open(cacheName).then(cache => cache.addAll(assets))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== cacheName) {
            return caches.delete(key); // يمسح أي كاش قديم خربان
          }
        })
      );
    })
  );
  return self.clients.claim(); // يسيطر على كل الصفحات المفتوحة فوراً
});

self.addEventListener('fetch', e => {
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});

// استماع لرسائل الـ Push من الخادم
self.addEventListener('push', event => {
  let data = { title: 'القرآن الكريم', body: 'حان موعد الأذان', tag: 'adhan' };
  try {
    if (event.data) data = event.data.json();
  } catch (e) { }

  const options = {
    body: data.body || 'حان موعد الأذان',
    tag: data.tag || 'adhan',
    renotify: true,
    data: { url: data.url || '/', play: data.play || true, prayer: data.prayer || '' },
    badge: './icon-192.png',
    icon: './icon-192.png'
  };

  event.waitUntil(self.registration.showNotification(data.title || 'القرآن الكريم', options));
});

// عند ضغط المستخدم على الإشعار، افتح التطبيق (أو ركز عليه) ومرّر معلومات لتشغيل الصوت
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const urlToOpen = new URL('/', self.location.origin);
  urlToOpen.searchParams.set('play', '1');
  if (event.notification.data && event.notification.data.prayer) {
    urlToOpen.searchParams.set('prayer', event.notification.data.prayer);
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        const url = new URL(client.url);
        if (url.pathname === '/' || url.pathname.endsWith('index.html')) {
          client.focus();
          client.navigate(urlToOpen.href);
          return;
        }
      }
      // إذا لم يكن هناك نافذة مفتوحة، افتح واحدة جديدة
      return self.clients.openWindow(urlToOpen.href);
    })
  );
});
