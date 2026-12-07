// Lapisan Data Terpisah: Mode DEMO (localStorage) & Mode ONLINE (Firebase)
(function () {
  const KEYS = {
    SESSIONS: 'jv_sessions_v2',
    PROGRESS: 'jv_progress_v2',
    CURRENT_STUDENT: 'jv_current_student_v2',
    CURRENT_GURU: 'jv_current_guru_v2'
  };

  function readLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLS(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  window.DataService = {
    // --- AUTH GURU ---
    async loginGuru(username, password) {
      const cfg = window.APP_CONFIG.GURU_ACCOUNT;
      const hash = await sha256(password);
      // Mendukung hash SHA-256 dari password (default: "admin")
      if (username.trim() === cfg.username && hash === cfg.passwordHash) {
        writeLS(KEYS.CURRENT_GURU, { username, loggedInAt: Date.now() });
        return { ok: true };
      }
      return { ok: false, error: 'Username atau password salah.' };
    },

    getGuruSession() {
      return readLS(KEYS.CURRENT_GURU, null);
    },

    logoutGuru() {
      localStorage.removeItem(KEYS.CURRENT_GURU);
    },

    // --- SESI BELAJAR ---
    createSession(namaSesi, kelas) {
      const sessions = readLS(KEYS.SESSIONS, {});
      const code = generateCode();
      sessions[code] = {
        code,
        namaSesi,
        kelas,
        active: true,
        voltRevealed: false,
        createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      writeLS(KEYS.SESSIONS, sessions);
      return sessions[code];
    },

    getSessions() {
      return Object.values(readLS(KEYS.SESSIONS, {}));
    },

    getSessionByCode(code) {
      const sessions = readLS(KEYS.SESSIONS, {});
      return sessions[String(code || '').trim().toUpperCase()] || null;
    },

    toggleSessionActive(code) {
      const sessions = readLS(KEYS.SESSIONS, {});
      if (sessions[code]) {
        sessions[code].active = !sessions[code].active;
        writeLS(KEYS.SESSIONS, sessions);
      }
    },

    triggerReveal(code) {
      const sessions = readLS(KEYS.SESSIONS, {});
      if (sessions[code]) {
        sessions[code].voltRevealed = true;
        writeLS(KEYS.SESSIONS, sessions);
      }
    },

    // --- AUTH & PROGRES MURID ---
    loginStudent({ nama, kelas, kelompok, kodeSesi }) {
      const code = String(kodeSesi || '').trim().toUpperCase();
      const session = this.getSessionByCode(code);
      if (!session || !session.active) {
        return { ok: false, error: 'Kode sesi tidak ditemukan, tanyakan ke gurumu' };
      }
      const studentId = `${code}_${kelas.trim()}_${kelompok.trim()}_${nama.trim()}`.toLowerCase().replace(/\s+/g, '_');
      const profile = { studentId, nama: nama.trim(), kelas: kelas.trim(), kelompok: kelompok.trim(), kodeSesi: code };
      writeLS(KEYS.CURRENT_STUDENT, profile);
      return { ok: true, profile };
    },

    getStudentSession() {
      return readLS(KEYS.CURRENT_STUDENT, null);
    },

    logoutStudent() {
      localStorage.removeItem(KEYS.CURRENT_STUDENT);
    },

    saveStudentProgress(studentId, progressData) {
      const all = readLS(KEYS.PROGRESS, {});
      all[studentId] = {
        ...progressData,
        updatedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      writeLS(KEYS.PROGRESS, all);
    },

    getStudentProgress(studentId) {
      const all = readLS(KEYS.PROGRESS, {});
      return all[studentId] || null;
    },

    getAllProgressBySession(code) {
      const all = readLS(KEYS.PROGRESS, {});
      return Object.values(all).filter(p => !code || p.kodeSesi === code);
    }
  };
})();
