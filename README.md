# JejakVolta — Media Ajar Interaktif Sel Volta Zn–Cu

## Struktur Halaman
- `/index.html` — Login Murid (Nama lengkap, Kelas, Kelompok, Kode Sesi).
- `/murid/belajar.html` — Ruang Belajar Murid (Layar 0–8).
- `/guru/login.html` — Login Guru (Username & Password).
- `/guru/dashboard.html` — Dashboard Guru (Buat Sesi, Peta Miskonsepsi, Reveal Voltmeter, Pemantauan, Rekap Evaluate, Unduh CSV).

## Mode Data (`config.js`)
### 1. Mode DEMO (`MODE: 'DEMO'`)
- Menggunakan `localStorage` pada satu perangkat/browser.
- **Keterbatasan Mode DEMO:** Data sesi dan progres murid hanya tersimpan di browser yang sama (tidak tersinkron antar-perangkat HP murid dan laptop guru). Cocok untuk uji coba alur di satu komputer.

### 2. Mode ONLINE (`MODE: 'ONLINE'`)
- Menggunakan **Firebase Authentication + Cloud Firestore** agar data murid dari banyak perangkat masuk ke Dashboard Guru secara real-time.
- **Langkah Setup Firebase:**
  1. Buat project di [Firebase Console](https://console.firebase.google.com/).
  2. Aktifkan **Authentication → Email/Password** dan **Firestore Database**.
  3. Salin `firebaseConfig` dari **Project Settings → General → Your apps (Web)** ke `FIREBASE_CONFIG` di `config.js`.
  4. Ubah `MODE: 'DEMO'` menjadi `MODE: 'ONLINE'` di `config.js`.

## Akun Guru Default (Mode DEMO)
- Username: `guru`
- Password: `admin` (disimpan sebagai hash SHA-256 di `config.js`).
