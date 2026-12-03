/* ============================================================
   Kelas CTF Rooms — frontend app (vanilla JS + Supabase JS v2)
   Dipakai index.html, room.html, dan leaderboard.html.
   Fungsi murni (filterRooms, roomProgress, scoreQuiz,
   renderContent) diekspos di window.KCR supaya bisa dites.
   ============================================================ */
(function () {
  'use strict';

  var CFG = (typeof window !== 'undefined' && window.KELAS_CTF_CONFIG) || {};
  var SUPABASE_URL = String(CFG.SUPABASE_URL || '').trim();
  var SUPABASE_ANON_KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
  var CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

  var supabase = null;
  if (CONFIGURED && typeof window !== 'undefined' && window.supabase) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  /* ---------------- Data pratinjau (kalau Supabase belum diisi) ----------------
     Dipakai supaya halaman bisa dilihat/dites tanpa backend. Semua aksi
     tulis (selesai, kuis, submit flag) dimatikan di mode ini. */
  var FALLBACK_ROOMS = [
    { id: 'fb-web', slug: 'web-dasar', title: 'Web Dasar', description: 'Pintu masuk CTF web: belajar membaca source halaman dan file tersembunyi, lalu buktikan dengan mengubah cookie menjadi admin.', category: 'Web', difficulty: 'Easy', team: 'Blue', points: 125, minutes: 27, published: true,
      tasks: [
        { id: 'fb-web-1', kind: 'lesson', title: 'View Source & Komentar HTML', points: 25, content: 'Soal paling klasik di CTF web pemula: flag atau petunjuknya ditulis developer di komentar HTML. Browser tidak pernah menyembunyikan apa pun: semua yang dikirim server — termasuk komentar — sampai utuh ke browser.' },
        { id: 'fb-web-2', kind: 'lesson', title: 'robots.txt & File Tersembunyi', points: 25, content: 'robots.txt memberi tahu crawler halaman mana yang jangan dikunjungi — dan justru karena itu, isinya adalah daftar halaman sensitif yang diakui sendiri oleh pemilik website.' },
        { id: 'fb-web-3', kind: 'quiz', title: 'Checkpoint: View Source', points: 25, content: 'Jawab semua pertanyaan dengan benar untuk menyelesaikan checkpoint ini.', quiz_json: { questions: [{ q: 'Komentar HTML tidak tampil di layar, tapi…', o: ['Ikut terkirim ke browser siapa pun yang membuka halaman', 'Hanya bisa dibaca pemilik server', 'Otomatis terhapus oleh browser'], a: 0 }] } },
        { id: 'fb-web-4', kind: 'flag', title: 'Lab 1 — Cookie: Jadi Admin', points: 50, content: 'Sebuah aplikasi (simulasi) menyimpan role-mu di cookie dalam bentuk base64. Server-nya percaya isi cookie begitu saja. Decode, ubah role jadi admin, kirim request, lalu submit flag-nya di sini.' },
      ] },
    { id: 'fb-crypto', slug: 'kriptografi-dasar', title: 'Kriptografi Dasar', description: 'Dasar-dasar crypto CTF: XOR dan RSA. Pelajari cara membaca parameter, lalu pecahkan ciphertext XOR satu byte dengan brute force.', category: 'Crypto', difficulty: 'Easy', team: 'Blue', points: 125, minutes: 29, published: true,
      tasks: [
        { id: 'fb-crypto-1', kind: 'lesson', title: 'XOR — Operasi Paling Penting di Crypto CTF', points: 25, content: 'XOR adalah operasi enkripsi paling sering muncul di CTF pemula. Sifat ajaibnya: kalau C = P XOR K, maka P = C XOR K.' },
        { id: 'fb-crypto-2', kind: 'lesson', title: 'RSA Dasar — n, e, c dan Cara Membacanya', points: 25, content: 'RSA mengenkripsi dengan kunci publik (n, e): c = m^e mod n. Soal CTF memberimu n, e, dan ciphertext c — dan hampir selalu ada kelemahan di cara p, q, atau e dipilih.' },
        { id: 'fb-crypto-3', kind: 'quiz', title: 'Checkpoint: XOR', points: 25, content: 'Jawab semua pertanyaan dengan benar untuk menyelesaikan checkpoint ini.', quiz_json: { questions: [{ q: 'Kenapa single-byte XOR selalu bisa dipecahkan dengan brute force?', o: ['Karena kunci hanya 1 byte, jadi cuma ada 256 kemungkinan', 'Karena XOR tidak mengacak bit sama sekali', 'Karena ciphertext single-byte XOR selalu pendek'], a: 0 }] } },
        { id: 'fb-crypto-4', kind: 'flag', title: 'Lab 5 — Crypto: XOR Satu Byte', points: 50, content: 'Ciphertext dibuat dengan XOR satu byte yang sama ke seluruh flag. Brute force semua 256 kunci dan lihat mana yang terbaca sebagai teks.' },
      ] },
    { id: 'fb-rev', slug: 'reverse-dasar', title: 'Reverse Dasar', description: 'Membaca program tanpa source code: mulai dari strings dan file, lalu pecahkan crackme dengan membalik transformasi XOR-nya.', category: 'Reverse', difficulty: 'Medium', team: 'Blue', points: 125, minutes: 27, published: true,
      tasks: [
        { id: 'fb-rev-1', kind: 'lesson', title: 'Selamat Datang di Reverse — Membaca Program Tanpa Source', points: 25, content: 'Reverse engineering adalah membedah program yang sudah jadi (binary) untuk memahami cara kerjanya — tanpa source code.' },
        { id: 'fb-rev-2', kind: 'lesson', title: 'Crackme — Mencari Password yang Disembunyikan Program', points: 25, content: 'Crackme adalah binary yang memintamu menemukan password / serial yang benar. Logika ceknya selalu ada di dalam binary.' },
        { id: 'fb-rev-3', kind: 'quiz', title: 'Checkpoint: Crackme', points: 25, content: 'Jawab semua pertanyaan dengan benar untuk menyelesaikan checkpoint ini.', quiz_json: { questions: [{ q: 'Apa yang biasanya diperiksa paling awal oleh crackme?', o: ['Panjang input', 'Warna terminal', 'Nama file binary'], a: 0 }] } },
        { id: 'fb-rev-4', kind: 'flag', title: 'Lab 6 — Reverse: Baca Disassembly-nya', points: 50, content: 'Fungsi cek_password memeriksa inputmu byte demi byte: tiap byte di-XOR 0x55 lalu dibandingkan dengan byte encoded di 0x402010.' },
      ] },
    { id: 'fb-for', slug: 'forensik-osint', title: 'Misc: Forensik & OSINT', description: 'Membaca bukti digital: ikuti aliran paket PCAP di Wireshark dan telusuri jejak username di internet.', category: 'Misc', difficulty: 'Medium', team: 'Blue', points: 125, minutes: 28, published: true,
      tasks: [
        { id: 'fb-for-1', kind: 'lesson', title: 'PCAP & Wireshark — Membaca Lalu Lintas Jaringan', points: 25, content: 'File PCAP merekam paket jaringan. Wireshark membukanya jadi percakapan yang bisa dibaca: HTTP tanpa enkripsi, DNS, transfer file, sampai kredensial yang terkirim polos.' },
        { id: 'fb-for-2', kind: 'lesson', title: 'OSINT Username — Menelusuri Jejak Nama yang Sama', points: 25, content: 'Satu username sering dipakai seseorang di banyak platform. Soal OSINT username memberimu satu nama dan memintamu menemukan akun-akun terkaitnya.' },
        { id: 'fb-for-3', kind: 'quiz', title: 'Checkpoint: PCAP', points: 25, content: 'Jawab semua pertanyaan dengan benar untuk menyelesaikan checkpoint ini.', quiz_json: { questions: [{ q: 'Apa fungsi Follow TCP/HTTP Stream di Wireshark?', o: ['Merakit ulang satu percakapan utuh dari ratusan paket', 'Menghapus paket yang tidak terenkripsi', 'Mengubah filter tampilan menjadi permanen'], a: 0 }] } },
        { id: 'fb-for-4', kind: 'flag', title: 'Lab 7 — Forensik: PCAP, Ikuti Alirannya', points: 50, content: 'Ada 8 paket hasil tangkapan. Jangan baca paket satu per satu — pilih alirannya lalu Follow Stream untuk melihat percakapan yang sudah dirakit ulang.' },
      ] },
  ];

  /* ---------------- Data pratinjau learning paths ----------------
     Dipakai kalau Supabase belum diisi (sama seperti FALLBACK_ROOMS).
     `rooms` berisi slug room berurutan. Poin & menit dihitung dari
     room-nya (lihat pathProgress), jadi tidak ditulis di sini. */
  var FALLBACK_PATHS = [
    { id: 'fb-path-pemula', slug: 'jalur-pemula-ctf', title: 'Jalur Pemula CTF', description: 'Mulai dari nol: urutan room paling ramah buat yang baru pertama kali ikut CTF. Web dulu, lalu crypto, reverse, dan forensik — selesai jalur ini, kamu sudah punya dasar semua kategori.', difficulty: 'Easy', sort_order: 1, published: true,
      rooms: ['web-dasar', 'kriptografi-dasar', 'reverse-dasar', 'forensik-osint'] },
    { id: 'fb-path-web', slug: 'jalur-web-hacker', title: 'Jalur Web Hacker', description: 'Fokus menyerang aplikasi web: mulai dari Web Dasar, lalu OSINT untuk recon, kriptografi untuk memahami session dan token, dan reverse untuk membaca JavaScript yang diacak.', difficulty: 'Medium', sort_order: 2, published: true,
      rooms: ['web-dasar', 'forensik-osint', 'kriptografi-dasar', 'reverse-dasar'] },
    { id: 'fb-path-crypto', slug: 'jalur-kriptografi-reverse', title: 'Jalur Kriptografi & Reverse', description: 'Buat yang suka memecahkan kode dan membedah program: XOR dan RSA dulu, lalu crackme dan disassembly, ditutup dengan membaca bukti digital dari PCAP.', difficulty: 'Medium', sort_order: 3, published: true,
      rooms: ['kriptografi-dasar', 'reverse-dasar', 'forensik-osint'] },
  ];

  /* ---------------- Fungsi murni (bisa dites tanpa browser) ---------------- */

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Deteksi blok kode (tabel paket, disassembly, hex panjang) di konten task.
  function looksLikeCode(block) {
    var lines = block.split('\n').filter(function (l) { return l.trim() !== ''; });
    if (lines.length === 0) return false;
    if (lines.length === 1 && /^[0-9a-f]{32,}$/i.test(lines[0].trim())) return true;
    var hits = 0;
    lines.forEach(function (l) {
      var t = l.trim();
      if (/^\d+\s{2,}\S/.test(t)) hits++;               // baris tabel paket: "1   0.000000 ..."
      else if (/^[0-9a-f]{6,}:/i.test(t)) hits++;        // disassembly: "401136: ..."
      else if (/^No\s+Time\b/.test(t)) hits++;           // header tabel paket
      else if (/^[0-9a-f]{32,}$/i.test(t)) hits++;       // hex panjang
      else if (/^\s*(0x[0-9a-f]+|\d+)\s+/.test(l) && /->/.test(l)) hits++;
    });
    return hits * 2 >= lines.length;
  }

  // Konten task (teks polos) -> HTML aman: paragraf, subjudul, list, blok kode.
  // Satu blok (dipisah baris kosong) boleh berisi subjudul + list berurutan.
  function renderContent(text) {
    var blocks = String(text || '').split(/\n\s*\n/);
    var html = '';
    blocks.forEach(function (block) {
      var trimmed = block.trim();
      if (!trimmed) return;
      if (looksLikeCode(block)) {
        html += '<pre>' + escapeHtml(block) + '</pre>';
        return;
      }
      var lines = block.split('\n');
      var i = 0;
      var para = [];
      function flushPara() {
        if (para.length) {
          html += '<p>' + para.map(escapeHtml).join('<br>') + '</p>';
          para = [];
        }
      }
      while (i < lines.length) {
        var line = lines[i];
        var t = line.trim();
        if (!t) { i++; continue; }
        if (/^\s*-\s/.test(line)) {
          flushPara();
          var items = [];
          while (i < lines.length && /^\s*-\s/.test(lines[i])) {
            items.push('<li>' + escapeHtml(lines[i].replace(/^\s*-\s*/, '')) + '</li>');
            i++;
          }
          html += '<ul>' + items.join('') + '</ul>';
        } else if (/^\s*\d+\.\s/.test(line)) {
          flushPara();
          var nums = [];
          while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
            nums.push('<li>' + escapeHtml(lines[i].replace(/^\s*\d+\.\s*/, '')) + '</li>');
            i++;
          }
          html += '<ol>' + nums.join('') + '</ol>';
        } else if (/:\s*$/.test(t) && t.length < 60 && !/\.\s/.test(t)) {
          flushPara();
          html += '<h4>' + escapeHtml(t) + '</h4>';
          i++;
        } else {
          para.push(t);
          i++;
        }
      }
      flushPara();
    });
    return html;
  }

  // Filter rooms: { q, category, difficulty, status, progressByRoom }
  // status: 'all' | 'not-started' | 'in-progress' | 'done'
  function filterRooms(rooms, opts) {
    opts = opts || {};
    var q = String(opts.q || '').trim().toLowerCase();
    return rooms.filter(function (r) {
      if (q) {
        var hay = ((r.title || '') + ' ' + (r.description || '') + ' ' + (r.category || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (opts.category && opts.category !== 'all' && r.category !== opts.category) return false;
      if (opts.difficulty && opts.difficulty !== 'all' && r.difficulty !== opts.difficulty) return false;
      if (opts.status && opts.status !== 'all') {
        var p = (opts.progressByRoom && opts.progressByRoom[r.id]) || { done: 0, total: 0 };
        var st = p.total === 0 ? 'not-started' : (p.done >= p.total ? 'done' : (p.done > 0 ? 'in-progress' : 'not-started'));
        if (st !== opts.status) return false;
      }
      return true;
    });
  }

  // Progres satu room dari daftar task + set id task yang selesai.
  function roomProgress(tasks, completedIds) {
    var done = 0, points = 0;
    (tasks || []).forEach(function (t) {
      if (completedIds && completedIds[t.id]) {
        done++;
        points += t.points || 0;
      }
    });
    return { done: done, total: (tasks || []).length, points: points };
  }

  // Progres satu learning path, diturunkan dari progres rooms-nya.
  // path: { rooms: [slug, ...] } — urutan room di dalam path.
  // roomsBySlug: { slug: room }, tasksByRoom: { roomId: [task] },
  // completed: { taskId: {...} } (state.completed).
  // Sebuah room dianggap selesai kalau semua task-nya selesai.
  // Poin & menit total dihitung dari room-nya, bukan dari path.
  function pathProgress(path, roomsBySlug, tasksByRoom, completed) {
    var slugs = (path && path.rooms) || [];
    var done = 0, points = 0, totalPoints = 0, minutes = 0;
    slugs.forEach(function (slug) {
      var room = roomsBySlug ? roomsBySlug[slug] : null;
      if (!room) return;
      totalPoints += room.points || 0;
      minutes += room.minutes || 0;
      var p = roomProgress((tasksByRoom && tasksByRoom[room.id]) || [], completed || {});
      points += p.points;
      if (p.total > 0 && p.done >= p.total) done++;
    });
    return {
      done: done, total: slugs.length,
      points: points, totalPoints: totalPoints, minutes: minutes,
      complete: slugs.length > 0 && done >= slugs.length,
    };
  }

  // Nilai kuis: answers = array index jawaban user per soal.
  function scoreQuiz(quiz, answers) {
    var questions = (quiz && quiz.questions) || [];
    var correct = 0;
    questions.forEach(function (qq, i) {
      if (answers[i] === qq.a) correct++;
    });
    return { correct: correct, total: questions.length, passed: questions.length > 0 && correct === questions.length };
  }

  /* ---------------- State + Supabase ---------------- */
  var state = {
    user: null,
    username: null,
    rooms: [],
    tasksByRoom: {},
    paths: [],           // [{ id, slug, title, description, difficulty, rooms: [slug, ...] }]
    completed: {},       // taskId -> { points_earned }
    totalPoints: 0,
  };

  function roomsBySlug() {
    var map = {};
    state.rooms.forEach(function (r) { map[r.slug] = r; });
    return map;
  }

  function el(id) { return document.getElementById(id); }
  function showBanner(msg) {
    var b = el('setupBanner');
    if (b) { b.style.display = 'block'; b.textContent = msg; }
  }

  async function loadProfile(user) {
    if (!supabase || !user) return null;
    var res = await supabase.from('profiles').select('username').eq('id', user.id).maybeSingle();
    return res.data ? res.data.username : null;
  }

  async function refreshAuthUI() {
    var authArea = el('authArea');
    var fs = el('filterStatus');
    if (fs) { fs.disabled = !state.user; if (!state.user) fs.value = 'all'; }
    if (!authArea) return;
    if (!state.user) {
      authArea.innerHTML = '<button class="btn btn-ghost" data-auth-open="login">Masuk</button>' +
        '<button class="btn btn-primary" data-auth-open="signup">Daftar</button>';
    } else {
      authArea.innerHTML = '<span class="user-chip">' + escapeHtml(state.username || state.user.email) +
        ' · <b>' + state.totalPoints + ' pts</b></span>' +
        '<button class="btn btn-ghost" id="logoutBtn">Keluar</button>';
      var lb = el('logoutBtn');
      if (lb) lb.addEventListener('click', signOut);
    }
    document.querySelectorAll('[data-auth-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { openAuthModal(btn.getAttribute('data-auth-open')); });
    });
  }

  async function loadProgress() {
    state.completed = {};
    state.totalPoints = 0;
    if (!supabase || !state.user) return;
    var res = await supabase.from('user_progress').select('task_id, points_earned').eq('user_id', state.user.id);
    if (res.error) { console.error('loadProgress:', res.error.message); return; }
    (res.data || []).forEach(function (row) {
      state.completed[row.task_id] = row;
      state.totalPoints += row.points_earned || 0;
    });
  }

  async function loadRooms() {
    if (!CONFIGURED) {
      state.rooms = FALLBACK_ROOMS;
      state.tasksByRoom = {};
      FALLBACK_ROOMS.forEach(function (r) { state.tasksByRoom[r.id] = r.tasks; });
      return;
    }
    var res = await supabase.from('rooms').select('*').eq('published', true).order('created_at', { ascending: true });
    if (res.error) { console.error('loadRooms:', res.error.message); state.rooms = []; return; }
    state.rooms = res.data || [];
    var taskRes = await supabase.from('tasks').select('*').order('sort_order', { ascending: true });
    if (taskRes.error) { console.error('loadTasks:', taskRes.error.message); return; }
    state.tasksByRoom = {};
    (taskRes.data || []).forEach(function (t) {
      (state.tasksByRoom[t.room_id] = state.tasksByRoom[t.room_id] || []).push(t);
    });
  }

  async function loadPaths() {
    // Mode pratinjau: pakai data lokal.
    state.paths = FALLBACK_PATHS.map(function (p) {
      return { id: p.id, slug: p.slug, title: p.title, description: p.description, difficulty: p.difficulty, sort_order: p.sort_order, published: true, rooms: p.rooms.slice() };
    });
    if (!CONFIGURED) return;
    var res = await supabase.from('paths').select('*').eq('published', true).order('sort_order', { ascending: true });
    if (res.error) { console.error('loadPaths:', res.error.message); return; }
    var linkRes = await supabase.from('path_rooms').select('path_id, sort_order, paths(slug), rooms(slug)').order('sort_order', { ascending: true });
    if (linkRes.error) { console.error('loadPathRooms:', linkRes.error.message); return; }
    var byPath = {};
    (linkRes.data || []).forEach(function (row) {
      var slug = row.paths && row.paths.slug;
      var roomSlug = row.rooms && row.rooms.slug;
      if (!slug || !roomSlug) return;
      (byPath[slug] = byPath[slug] || []).push(roomSlug);
    });
    state.paths = (res.data || []).map(function (p) {
      return { id: p.id, slug: p.slug, title: p.title, description: p.description, difficulty: p.difficulty, sort_order: p.sort_order, published: p.published, rooms: byPath[p.slug] || [] };
    });
  }

  async function completeTask(room, task) {
    if (!CONFIGURED) { alert('Mode pratinjau: hubungkan Supabase dulu (lihat README langkah 5).'); return false; }
    if (!state.user) { alert('Login dulu untuk menyimpan progres.'); openAuthModal('login'); return false; }
    if (state.completed[task.id]) return true;
    var res = await supabase.from('user_progress').insert({
      user_id: state.user.id, room_id: room.id, task_id: task.id, points_earned: task.points,
    });
    if (res.error) {
      // 23505 = sudah ada (race / double-click) — anggap selesai.
      if (String(res.error.code) === '23505') { state.completed[task.id] = { points_earned: task.points }; state.totalPoints += task.points; return true; }
      alert('Gagal menyimpan progres: ' + res.error.message);
      return false;
    }
    state.completed[task.id] = { points_earned: task.points };
    state.totalPoints += task.points;
    await refreshAuthUI();
    return true;
  }

  async function submitFlag(room, task, flag, msgEl) {
    if (!CONFIGURED) { alert('Mode pratinjau: hubungkan Supabase dulu (lihat README langkah 5).'); return; }
    if (!state.user) { alert('Login dulu untuk submit flag.'); openAuthModal('login'); return; }
    msgEl.textContent = 'Memeriksa flag…';
    msgEl.className = 'task-msg';
    var res = await supabase.functions.invoke('verify-flag', { body: { task_id: task.id, flag: flag } });
    if (res.error) {
      msgEl.textContent = 'Gagal menghubungi server: ' + res.error.message;
      msgEl.className = 'task-msg err';
      return;
    }
    var data = res.data || {};
    if (data.correct) {
      if (data.already) {
        msgEl.textContent = 'Benar, tapi task ini sudah selesai sebelumnya (+0 poin).';
        msgEl.className = 'task-msg ok';
      } else {
        msgEl.textContent = data.message || ('Benar! +' + (data.points || task.points) + ' poin.');
        msgEl.className = 'task-msg ok';
        state.completed[task.id] = { points_earned: data.points || task.points };
        state.totalPoints += data.points || task.points;
        await refreshAuthUI();
        if (typeof renderRoomPage === 'function') renderRoomPage();
      }
    } else {
      msgEl.textContent = data.message || data.error || 'Flag salah. Coba lagi.';
      msgEl.className = 'task-msg err';
    }
  }

  /* ---------------- Auth modal ---------------- */
  function openAuthModal(mode) {
    var m = el('authModal');
    if (!m) return;
    m.style.display = 'flex';
    setAuthTab(mode === 'signup' ? 'signup' : 'login');
  }
  function closeAuthModal() {
    var m = el('authModal');
    if (m) m.style.display = 'none';
  }
  function setAuthTab(tab) {
    var loginForm = el('loginForm'), signupForm = el('signupForm');
    var loginTab = el('tabLogin'), signupTab = el('tabSignup');
    if (!loginForm || !signupForm) return;
    loginForm.style.display = tab === 'login' ? 'block' : 'none';
    signupForm.style.display = tab === 'signup' ? 'block' : 'none';
    if (loginTab) loginTab.classList.toggle('active', tab === 'login');
    if (signupTab) signupTab.classList.toggle('active', tab === 'signup');
    var msg = el('authMsg'); if (msg) msg.textContent = '';
  }

  async function signUp(ev) {
    ev.preventDefault();
    var msg = el('authMsg');
    var username = el('suUsername').value.trim();
    var email = el('suEmail').value.trim();
    var password = el('suPassword').value;
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      msg.textContent = 'Username 3–30 karakter, hanya huruf, angka, _ . -';
      return;
    }
    msg.textContent = 'Mendaftarkan…';
    var res = await supabase.auth.signUp({ email: email, password: password, options: { data: { username: username } } });
    if (res.error) { msg.textContent = 'Gagal daftar: ' + res.error.message; return; }
    if (res.data.session) {
      msg.textContent = 'Berhasil! Selamat datang, ' + username + '.';
      setTimeout(closeAuthModal, 800);
    } else {
      msg.textContent = 'Akun dibuat. Cek email untuk konfirmasi (atau matikan "Confirm email" di Supabase Auth settings untuk tes lokal).';
    }
  }

  async function signIn(ev) {
    ev.preventDefault();
    var msg = el('authMsg');
    var email = el('siEmail').value.trim();
    var password = el('siPassword').value;
    msg.textContent = 'Masuk…';
    var res = await supabase.auth.signInWithPassword({ email: email, password: password });
    if (res.error) { msg.textContent = 'Gagal masuk: ' + res.error.message; return; }
    closeAuthModal();
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    state.user = null; state.username = null; state.completed = {}; state.totalPoints = 0;
    await refreshAuthUI();
    if (typeof renderRoomsPage === 'function') renderRoomsPage();
    if (typeof renderRoomPage === 'function') renderRoomPage();
    if (typeof renderPathsPage === 'function') renderPathsPage();
  }

  /* ---------------- Halaman: daftar rooms ---------------- */
  function difficultyBadge(d) {
    return '<span class="badge diff-' + d.toLowerCase() + '">' + escapeHtml(d) + '</span>';
  }
  function teamBadge(t) {
    return '<span class="badge team-' + t.toLowerCase() + '">' + escapeHtml(t) + '</span>';
  }

  function progressByRoom() {
    var map = {};
    state.rooms.forEach(function (r) {
      map[r.id] = roomProgress(state.tasksByRoom[r.id] || [], state.completed);
    });
    return map;
  }

  function renderRoomsPage() {
    var grid = el('roomsGrid');
    if (!grid) return;
    var q = el('searchInput') ? el('searchInput').value : '';
    var category = el('filterCategory') ? el('filterCategory').value : 'all';
    var difficulty = el('filterDifficulty') ? el('filterDifficulty').value : 'all';
    var status = el('filterStatus') ? el('filterStatus').value : 'all';
    var prog = progressByRoom();
    var rooms = filterRooms(state.rooms, { q: q, category: category, difficulty: difficulty, status: status, progressByRoom: prog });
    if (rooms.length === 0) {
      grid.innerHTML = '<p class="empty">Tidak ada room yang cocok dengan filter. Coba ubah pencarian atau filter.</p>';
      return;
    }
    grid.innerHTML = rooms.map(function (r, idx) {
      var p = prog[r.id] || { done: 0, total: 0, points: 0 };
      var pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;
      var statusLabel = p.total > 0 && p.done >= p.total ? 'Selesai' : (p.done > 0 ? 'Berjalan ' + pct + '%' : 'Belum mulai');
      return '<article class="room-card">' +
        '<div class="room-card-top"><span class="room-series">' + escapeHtml(r.category.toUpperCase()) + ' · ROOM ' + (idx + 1) + '</span></div>' +
        '<h3 class="room-title">' + escapeHtml(r.title) + '</h3>' +
        '<p class="room-desc">' + escapeHtml(r.description) + '</p>' +
        '<div class="room-badges">' + difficultyBadge(r.difficulty) + teamBadge(r.team) + '</div>' +
        '<div class="room-meta"><span>' + p.total + ' tugas</span><span>~' + r.minutes + ' mnt</span><span>' + r.points + ' pts</span></div>' +
        (state.user ? '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div><p class="room-status">' + statusLabel + ' · ' + p.done + '/' + p.total + ' tugas · ' + p.points + ' pts</p>' : '') +
        '<a class="btn btn-primary btn-block" href="room.html?room=' + encodeURIComponent(r.slug) + '">Start Room →</a>' +
        '</article>';
    }).join('');
    var count = el('roomCount');
    if (count) count.textContent = rooms.length + ' rooms';
  }

  function fillCategoryFilter() {
    var sel = el('filterCategory');
    if (!sel) return;
    var cats = [];
    state.rooms.forEach(function (r) { if (cats.indexOf(r.category) === -1) cats.push(r.category); });
    sel.innerHTML = '<option value="all">Semua Kategori</option>' +
      cats.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('');
  }

  /* ---------------- Halaman: learning paths ---------------- */
  // paths.html punya dua tampilan: daftar paths (tanpa ?path=) dan
  // detail satu path (?path=<slug>). Keduanya dirender dari state.
  function renderPathsPage() {
    var list = el('pathsList'), detail = el('pathDetail');
    var slug = getQueryParam('path');
    if (slug) {
      if (list) list.style.display = 'none';
      if (detail) detail.style.display = 'block';
      var main = el('pathMain');
      if (main) renderPathDetail(main);
      return;
    }
    if (list) list.style.display = 'block';
    if (detail) detail.style.display = 'none';
    var grid = el('pathsGrid');
    if (!grid) return;
    if (state.paths.length === 0) {
      grid.innerHTML = '<p class="empty">Belum ada learning path.</p>';
      return;
    }
    grid.innerHTML = state.paths.map(function (p, idx) {
      var prog = pathProgress(p, roomsBySlug(), state.tasksByRoom, state.completed);
      var pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
      var statusLabel = !state.user ? 'Masuk untuk menyimpan progres' : (prog.complete ? 'Selesai ✓' : (prog.done > 0 ? 'Berjalan ' + pct + '%' : 'Belum mulai'));
      return '<article class="room-card">' +
        '<div class="room-card-top"><span class="room-series">LEARNING PATH · JALUR ' + (idx + 1) + '</span></div>' +
        '<h3 class="room-title">' + escapeHtml(p.title) + '</h3>' +
        '<p class="room-desc">' + escapeHtml(p.description) + '</p>' +
        '<div class="room-badges">' + difficultyBadge(p.difficulty) + '</div>' +
        '<div class="room-meta"><span>' + prog.total + ' rooms</span><span>~' + prog.minutes + ' mnt</span><span>' + prog.totalPoints + ' pts</span></div>' +
        (state.user ? '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div><p class="room-status">' + statusLabel + ' · ' + prog.done + '/' + prog.total + ' rooms · ' + prog.points + ' pts</p>' : '<p class="room-status">' + statusLabel + '</p>') +
        '<a class="btn btn-primary btn-block" href="paths.html?path=' + encodeURIComponent(p.slug) + '">Lihat Jalur →</a>' +
        '</article>';
    }).join('');
    var count = el('pathCount');
    if (count) count.textContent = state.paths.length + ' learning paths';
  }

  function renderPathDetail(main) {
    var slug = getQueryParam('path');
    var path = null;
    state.paths.forEach(function (p) { if (p.slug === slug) path = p; });
    if (!path) {
      main.innerHTML = '<p class="empty">Learning path tidak ditemukan. <a href="paths.html">Kembali ke daftar paths</a>.</p>';
      return;
    }
    var prog = pathProgress(path, roomsBySlug(), state.tasksByRoom, state.completed);
    var pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
    var html = '<a class="back-link" href="paths.html">← Semua Learning Paths</a>' +
      '<div class="room-hero"><span class="room-series">LEARNING PATH · ' + escapeHtml(path.difficulty.toUpperCase()) + '</span>' +
      '<h1>' + escapeHtml(path.title) + '</h1>' +
      '<p class="room-desc">' + escapeHtml(path.description) + '</p>' +
      '<div class="room-badges">' + difficultyBadge(path.difficulty) + '</div>' +
      '<div class="room-meta"><span>' + prog.total + ' rooms</span><span>~' + prog.minutes + ' mnt</span><span>' + prog.totalPoints + ' pts total</span></div>' +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="room-status">Progres kamu: ' + prog.done + '/' + prog.total + ' rooms · ' + prog.points + ' / ' + prog.totalPoints + ' pts</p></div>';
    if (prog.complete) {
      html += '<div class="path-complete">🎉 Jalur selesai! Kamu mengumpulkan ' + prog.points + ' poin dari ' + prog.total + ' rooms. Lanjutkan ke jalur berikutnya!</div>';
    } else if (!state.user) {
      html += '<p class="empty">Masuk untuk menyimpan progres jalur ini.</p>';
    }
    html += '<h2 class="tasks-title">Urutan Rooms</h2><div class="path-steps">';
    var currentFound = false;
    (path.rooms || []).forEach(function (roomSlug, i) {
      var room = roomsBySlug()[roomSlug];
      if (!room) return;
      var rp = roomProgress(state.tasksByRoom[room.id] || [], state.completed);
      var done = rp.total > 0 && rp.done >= rp.total;
      var isCurrent = false;
      if (!done && !currentFound) { isCurrent = true; currentFound = true; }
      // Terkunci = room setelah room saat ini (hanya saat login, supaya
      // mode pratinjau tetap bisa melihat semua room).
      var locked = !done && !isCurrent && !!state.user;
      var stateLabel = done ? '✓ Selesai' : (isCurrent ? '▶ Room saat ini' : (locked ? '🔒 Terkunci' : 'Belum mulai'));
      var stateClass = done ? ' done' : (isCurrent ? ' current' : (locked ? ' locked' : ''));
      html += '<section class="task-card path-step' + stateClass + '">' +
        '<div class="task-head"><span class="task-num">' + (i + 1) + '</span>' +
        '<div><h3>' + escapeHtml(room.title) + '</h3>' +
        '<span class="task-kind">' + escapeHtml(room.category) + ' · ' + escapeHtml(room.difficulty) + ' · ' + rp.done + '/' + rp.total + ' tugas · ' + rp.points + '/' + room.points + ' pts · ' + stateLabel + '</span></div></div>' +
        '<p class="room-desc">' + escapeHtml(room.description) + '</p>' +
        (locked
          ? '<p class="task-msg">Selesaikan room sebelumnya dulu untuk membuka room ini.</p>'
          : '<a class="btn btn-primary" href="room.html?room=' + encodeURIComponent(room.slug) + '">' + (done ? 'Ulangi Room →' : 'Mulai Room →') + '</a>') +
        '</section>';
    });
    html += '</div>';
    main.innerHTML = html;
  }

  /* ---------------- Halaman: detail room ---------------- */
  function getQueryParam(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function taskIcon(kind) {
    return kind === 'lesson' ? '📖' : (kind === 'quiz' ? '❓' : '🚩');
  }
  function taskKindLabel(kind) {
    return kind === 'lesson' ? 'Materi' : (kind === 'quiz' ? 'Kuis' : 'Lab Flag');
  }

  function renderRoomPage() {
    var main = el('roomMain');
    if (!main) return;
    var slug = getQueryParam('room');
    var room = state.rooms.find(function (r) { return r.slug === slug; });
    if (!room) {
      main.innerHTML = '<p class="empty">Room tidak ditemukan. <a href="index.html">Kembali ke daftar rooms</a>.</p>';
      return;
    }
    var tasks = state.tasksByRoom[room.id] || [];
    var p = roomProgress(tasks, state.completed);
    var pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;
    var html = '<a class="back-link" href="index.html">← Semua Rooms</a>' +
      '<div class="room-hero"><span class="room-series">' + escapeHtml(room.category.toUpperCase()) + ' · ' + escapeHtml(room.difficulty.toUpperCase()) + '</span>' +
      '<h1>' + escapeHtml(room.title) + '</h1>' +
      '<p class="room-desc">' + escapeHtml(room.description) + '</p>' +
      '<div class="room-badges">' + difficultyBadge(room.difficulty) + teamBadge(room.team) + '</div>' +
      '<div class="room-meta"><span>' + tasks.length + ' tugas</span><span>~' + room.minutes + ' mnt</span><span>' + room.points + ' pts total</span></div>' +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="room-status">Progres kamu: ' + p.done + '/' + p.total + ' tugas · ' + p.points + ' / ' + room.points + ' pts</p>' +
      '<button class="btn btn-primary" id="startRoomBtn">Mulai dari tugas berikutnya ↓</button></div>' +
      '<h2 class="tasks-title">Daftar Tugas</h2><div class="task-list">';
    tasks.forEach(function (t, i) {
      var done = !!state.completed[t.id];
      html += '<section class="task-card' + (done ? ' done' : '') + '" id="task-' + t.id + '">' +
        '<div class="task-head"><span class="task-num">' + (i + 1) + '</span>' +
        '<div><h3>' + taskIcon(t.kind) + ' ' + escapeHtml(t.title) + '</h3>' +
        '<span class="task-kind">' + taskKindLabel(t.kind) + ' · ' + t.points + ' pts' + (done ? ' · ✓ Selesai' : '') + '</span></div></div>' +
        '<div class="task-body">' + renderContent(t.content || '') + '</div>';
      if (t.kind === 'lesson') {
        html += done
          ? '<p class="task-msg ok">✓ Materi ini sudah ditandai selesai.</p>'
          : '<button class="btn btn-primary" data-complete-task="' + t.id + '">Tandai selesai (+' + t.points + ' pts)</button>';
      } else if (t.kind === 'quiz') {
        html += renderQuizBlock(t, done);
      } else if (t.kind === 'flag') {
        html += done
          ? '<p class="task-msg ok">✓ Flag sudah benar (+' + t.points + ' pts).</p>'
          : '<div class="flag-form"><input type="text" placeholder="flag{...}" data-flag-input="' + t.id + '" autocomplete="off" spellcheck="false">' +
            '<button class="btn btn-primary" data-flag-submit="' + t.id + '">Submit Flag</button></div>' +
            '<p class="task-msg" data-flag-msg="' + t.id + '"></p>';
      }
      html += '</section>';
    });
    html += '</div>';
    main.innerHTML = html;
    var startBtn = el('startRoomBtn');
    if (startBtn) startBtn.addEventListener('click', function () {
      var next = tasks.find(function (t) { return !state.completed[t.id]; });
      var target = el('task-' + (next ? next.id : tasks[0].id));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    bindTaskButtons(room, tasks);
  }

  function renderQuizBlock(task, done) {
    var quiz = task.quiz_json || { questions: [] };
    var qs = quiz.questions || [];
    if (done) return '<p class="task-msg ok">✓ Checkpoint ini sudah selesai.</p>';
    if (qs.length === 0) return '<p class="task-msg err">Soal kuis belum tersedia.</p>';
    var html = '<div class="quiz-block" data-quiz-task="' + task.id + '">';
    qs.forEach(function (qq, qi) {
      html += '<div class="quiz-q"><p><b>Q' + (qi + 1) + '.</b> ' + escapeHtml(qq.q) + '</p><div class="quiz-opts">';
      qq.o.forEach(function (opt, oi) {
        html += '<button class="quiz-opt" data-quiz-q="' + qi + '" data-quiz-o="' + oi + '">' + escapeHtml(opt) + '</button>';
      });
      html += '</div></div>';
    });
    html += '<button class="btn btn-primary" data-quiz-check="' + task.id + '">Periksa jawaban</button>' +
      '<p class="task-msg" data-quiz-msg="' + task.id + '"></p></div>';
    return html;
  }

  function bindTaskButtons(room, tasks) {
    document.querySelectorAll('[data-complete-task]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var task = tasks.find(function (t) { return t.id === btn.getAttribute('data-complete-task'); });
        if (!task) return;
        btn.disabled = true;
        var ok = await completeTask(room, task);
        if (ok) renderRoomPage();
        else btn.disabled = false;
      });
    });
    document.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var block = btn.closest('.quiz-block');
        block.querySelectorAll('[data-quiz-q="' + btn.getAttribute('data-quiz-q') + '"]').forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
      });
    });
    document.querySelectorAll('[data-quiz-check]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var task = tasks.find(function (t) { return t.id === btn.getAttribute('data-quiz-check'); });
        if (!task) return;
        var block = btn.closest('.quiz-block');
        var answers = [];
        (task.quiz_json.questions || []).forEach(function (_q, qi) {
          var sel = block.querySelector('[data-quiz-q="' + qi + '"].selected');
          answers.push(sel ? parseInt(sel.getAttribute('data-quiz-o'), 10) : -1);
        });
        var result = scoreQuiz(task.quiz_json, answers);
        var msg = block.querySelector('[data-quiz-msg]');
        if (!result.passed) {
          msg.textContent = 'Belum semua benar: ' + result.correct + '/' + result.total + '. Baca lagi materinya dan coba lagi.';
          msg.className = 'task-msg err';
          return;
        }
        msg.textContent = 'Semua benar! Menyimpan…';
        msg.className = 'task-msg ok';
        var ok = await completeTask(room, task);
        if (ok) renderRoomPage();
        else { msg.textContent = 'Jawaban benar, tapi gagal menyimpan. Login dulu?'; msg.className = 'task-msg err'; }
      });
    });
    document.querySelectorAll('[data-flag-submit]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var task = tasks.find(function (t) { return t.id === btn.getAttribute('data-flag-submit'); });
        if (!task) return;
        var input = document.querySelector('[data-flag-input="' + task.id + '"]');
        var msg = document.querySelector('[data-flag-msg="' + task.id + '"]');
        var flag = input ? input.value.trim() : '';
        if (!flag) { msg.textContent = 'Masukkan flag dulu.'; msg.className = 'task-msg err'; return; }
        btn.disabled = true;
        await submitFlag(room, task, flag, msg);
        btn.disabled = false;
      });
    });
  }

  /* ---------------- Halaman: leaderboard ---------------- */
  async function renderLeaderboardPage() {
    var tbody = el('leaderboardBody');
    if (!tbody) return;
    if (!CONFIGURED) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Leaderboard butuh Supabase. Hubungkan dulu (lihat README langkah 5) — atau lihat daftar rooms di mode pratinjau.</td></tr>';
      return;
    }
    var res = await supabase.from('leaderboard').select('*').order('total_points', { ascending: false }).limit(50);
    if (res.error) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Gagal memuat leaderboard: ' + escapeHtml(res.error.message) + '</td></tr>';
      return;
    }
    var rows = res.data || [];
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Belum ada yang menyelesaikan task. Jadilah yang pertama!</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (r, i) {
      var me = state.user && r.user_id === state.user.id;
      return '<tr' + (me ? ' class="me"' : '') + '><td>' + (i + 1) + '</td><td>' + escapeHtml(r.username) + (me ? ' (kamu)' : '') + '</td>' +
        '<td>' + r.rooms_completed + '</td><td>' + r.tasks_completed + '</td><td><b>' + r.total_points + '</b></td></tr>';
    }).join('');
  }

  /* ---------------- Init ---------------- */
  async function init() {
    if (typeof document === 'undefined') return;
    // Banner mode pratinjau / belum dikonfigurasi
    if (!CONFIGURED) {
      showBanner('Mode pratinjau: Supabase belum dikonfigurasi. Isi frontend/config.js (lihat README langkah 5) untuk mengaktifkan login, progres, dan submit flag. Data di bawah ini hanya contoh.');
    }
    // Auth modal wiring
    var modal = el('authModal');
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) closeAuthModal(); });
      var x = el('authClose'); if (x) x.addEventListener('click', closeAuthModal);
      var tl = el('tabLogin'); if (tl) tl.addEventListener('click', function () { setAuthTab('login'); });
      var ts = el('tabSignup'); if (ts) ts.addEventListener('click', function () { setAuthTab('signup'); });
      var lf = el('loginForm'); if (lf) lf.addEventListener('submit', signIn);
      var sf = el('signupForm'); if (sf) sf.addEventListener('submit', signUp);
    }
    if (supabase) {
      var sess = await supabase.auth.getSession();
      state.user = sess.data.session ? sess.data.session.user : null;
      if (state.user) state.username = await loadProfile(state.user);
      supabase.auth.onAuthStateChange(async function (_event, session) {
        state.user = session ? session.user : null;
        state.username = state.user ? await loadProfile(state.user) : null;
        await loadProgress();
        await refreshAuthUI();
        if (el('roomsGrid')) renderRoomsPage();
        if (el('roomMain')) renderRoomPage();
        if (el('leaderboardBody')) renderLeaderboardPage();
        if (el('pathsGrid') || el('pathMain')) renderPathsPage();
      });
    }
    await loadProgress();
    await loadRooms();
    await loadPaths();
    await refreshAuthUI();
    // Filter wiring (halaman daftar)
    if (el('roomsGrid')) {
      fillCategoryFilter();
      ['searchInput', 'filterCategory', 'filterDifficulty', 'filterStatus'].forEach(function (id) {
        var n = el(id);
        if (n) n.addEventListener('input', renderRoomsPage);
      });
      var fs = el('filterStatus');
      if (fs && !state.user) fs.disabled = true;
      renderRoomsPage();
    }
    if (el('roomMain')) renderRoomPage();
    if (el('leaderboardBody')) renderLeaderboardPage();
    if (el('pathsGrid') || el('pathMain')) renderPathsPage();
  }

  // Ekspos fungsi murni untuk testing (node) dan debugging (browser).
  var api = {
    filterRooms: filterRooms,
    roomProgress: roomProgress,
    pathProgress: pathProgress,
    scoreQuiz: scoreQuiz,
    renderContent: renderContent,
    looksLikeCode: looksLikeCode,
    FALLBACK_ROOMS: FALLBACK_ROOMS,
    FALLBACK_PATHS: FALLBACK_PATHS,
    isConfigured: function () { return CONFIGURED; },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') {
    window.KCR = api;
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();
    }
  }
})();
