// Konfigurasi Firebase untuk JejakVolta
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAH4RWV9X2PLc5Em24bhZegm2nhtGfSPsY",
  authDomain: "jejakvolta.firebaseapp.com",
  projectId: "jejakvolta",
  storageBucket: "jejakvolta.firebasestorage.app",
  messagingSenderId: "310371261268",
  appId: "1:310371261268:web:6fe7c8723ca998240286c1",
  measurementId: "G-VXTHJPYS6Z"
};

// Daftar email khusus Guru
window.GURU_EMAILS = [
  "azizahsantidewi@gmail.com"
];

window.isFirebaseConfigured = Boolean(window.FIREBASE_CONFIG.apiKey && window.FIREBASE_CONFIG.projectId);

if (window.isFirebaseConfigured && window.firebase) {
  firebase.initializeApp(window.FIREBASE_CONFIG);
  window.fbAuth = firebase.auth();
  window.fbDb = firebase.firestore();
}
