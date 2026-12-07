// Konfigurasi Utama JejakVolta
// Mode: 'DEMO' (localStorage, 1 perangkat) atau 'ONLINE' (Firebase Firestore real-time)

window.APP_CONFIG = {
  MODE: 'DEMO', // Ubah ke 'ONLINE' jika sudah mengisi FIREBASE_CONFIG di bawah

  // Akun Guru (password disimpan sebagai hash SHA-256)
  GURU_ACCOUNT: {
    username: 'azizahsantidewi@gmail.com',
    passwordHash: 'b7fd5725ef6a0c45894b1a56eb2fc869468ef3d9df038ed2849b231bc23ad516'
  },

  FIREBASE_CONFIG: {
    apiKey: "AIzaSyAH4RWV9X2PLc5Em24bhZegm2nhtGfSPsY",
    authDomain: "jejakvolta.firebaseapp.com",
    projectId: "jejakvolta",
    storageBucket: "jejakvolta.firebasestorage.app",
    messagingSenderId: "310371261268",
    appId: "1:310371261268:web:6fe7c8723ca998240286c1"
  }
};
