importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyCQRrM46QeIkfctpRGjKsAp5BgRhoZa81Q",
  authDomain: "studentpreneur-ea5be.firebaseapp.com",
  projectId: "studentpreneur-ea5be",
  storageBucket: "studentpreneur-ea5be.firebasestorage.app",
  messagingSenderId: "388051740376",
  appId: "1:388051740376:web:34c831719a3e898b20d9ad",
  measurementId: "G-ENCWFR6XBD"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/pwa-192x192.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
