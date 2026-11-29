importScripts('https://www.gstatic.com/firebasejs/12.6.0/firebase-app-compat.js');
importScripts(
  'https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging-compat.js',
);

const firebaseConfig = {
  apiKey: 'AIzaSyBCswQwt3nX7Us3aLPo4avR5tEA9gECB4c',
  authDomain: 'castello-a99be.firebaseapp.com',
  databaseURL: 'https://castello-a99be.firebaseio.com',
  projectId: 'castello-a99be',
  storageBucket: 'castello-a99be.firebasestorage.app',
  messagingSenderId: '639056394320',
  appId: '1:639056394320:web:684a48ea6aaafa36d0f955',
  measurementId: 'G-S5DE10FNH7',
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification?.title ?? 'Castello';
  const notificationOptions = {
    body: payload.notification?.body ?? '',
    icon: '/assets/icons/icon-192x192.png',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }

      return clients.openWindow('/');
    }),
  );
});
