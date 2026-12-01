// Logika game Tebak Kata. Timer dihitung per kata dan di-reset setiap pindah kata.
const LEVELS = {
  mudah:  { nama: 'Mudah',  waktu: 20, nyawa: 4, jumlah: 3 },
  sedang: { nama: 'Sedang', waktu: 15, nyawa: 3, jumlah: 5 },
  sulit:  { nama: 'Sulit',  waktu: 12, nyawa: 3, jumlah: 7 }
};
// Daftar wallpaper. Satu dipilih acak setiap halaman game dibuka.
const WALPAPER = ['wlpr1.jpg', 'wlpr2.jpg', 'wlpr3.jpg', 'wlpr4.jpg', 'wlpr5.jpg', 'wlpr6.jpg'];
const username = sessionStorage.getItem('tk_username');
const level = sessionStorage.getItem('tk_level');

if (!username || !LEVELS[level]) {
  window.location.replace('index.html'); // belum login
} else {
  init();
}

function init() {
  const cfg = LEVELS[level];
  const $ = (id) => document.getElementById(id);
  let s = {};

  $('nama').textContent = username;
  $('level').textContent = cfg.nama;

  siapkanSuara();

  // Pasang wallpaper acak sebagai latar halaman game.
  const pilih = Math.floor(Math.random() * WALPAPER.length);
  document.body.classList.add('walpaper');
  document.body.style.backgroundImage = "url('aset/" + WALPAPER[pilih] + "')";

  // Tombol huruf untuk menyusun jawaban (susunan QWERTY).
  'QWERTYUIOP ASDFGHJKL ZXCVBNM'.split(' ').forEach((baris) => {
    const d = document.createElement('div');
    d.className = 'baris-tombol';
    [...baris].forEach((h) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tombol'; b.textContent = h;
      b.addEventListener('click', () => ketik(h));
      d.appendChild(b);
    });
    $('keyboard').appendChild(d);
  });

  const acak = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  const pesan = (t) => { $('pesan').textContent = t; };

  function mulai() {
    clearInterval(s.timer);
    s = { daftar: acak(WORDS[level]).slice(0, cfg.jumlah), i: 0, nyawa: cfg.nyawa, skor: 0,
          benar: 0, total: 0, kunci: false, timer: null, batas: 0 };
    $('overlay').hidden = true;
    gambarNyawa();
    kata();
  }

  // Backsound: satu file audio yang diputar berulang, bisa dimatikan pemain.
  function siapkanSuara() {
    const musik = $('musik');
    const tombol = $('suara');
    let nyala = true;

    musik.volume = 0.35; // jangan terlalu keras, biar tidak mengganggu

    const tampilkan = () => {
      tombol.textContent = nyala ? 'Suara: Nyala' : 'Suara: Mati';
      tombol.setAttribute('aria-pressed', String(nyala));
    };
    const putar = () => {
      if (!nyala) return;
      const janji = musik.play();
      if (janji) janji.catch(() => {}); // browser bisa menolak sebelum ada klik
    };

    tampilkan();
    putar();

    // Browser biasanya menahan audio sampai pemain menyentuh halaman.
    document.addEventListener('pointerdown', putar, { once: true });
    document.addEventListener('keydown', putar, { once: true });

    tombol.addEventListener('click', () => {
      nyala = !nyala;
      if (nyala) putar(); else musik.pause();
      tampilkan();
    });
  }

  function gambarNyawa() {
    $('nyawa').setAttribute('aria-label', 'Nyawa ' + s.nyawa + ' dari ' + cfg.nyawa);
    $('nyawa').innerHTML = '';
    for (let i = 0; i < cfg.nyawa; i++) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = i < s.nyawa ? 'aset/ikon/nyawa.svg' : 'aset/ikon/nyawa-kosong.svg';
      $('nyawa').appendChild(img);
    }
  }

  function kata() {
    const k = s.daftar[s.i];
    s.kunci = false;
    $('urut').textContent = 'Kata ' + (s.i + 1) + ' dari ' + cfg.jumlah;
    $('kategori').textContent = 'Kategori: ' + k.kategori;
    $('petunjuk').textContent = k.clue;
    $('ubin').className = 'ubin-baris';
    $('ubin').style.setProperty('--n', k.word.length);
    $('ubin').innerHTML = '';
    [...k.word].forEach(() => {
      const t = document.createElement('span');
      t.className = 'ubin-huruf';
      $('ubin').appendChild(t);
    });
    document.querySelectorAll('.tombol').forEach((b) => { b.disabled = false; });
    // Huruf pertama langsung dibuka sebagai bantuan di awal kata.
    s.ketik = k.word[0];
    tulisUbin();
    pesan('');
    s.batas = Date.now() + cfg.waktu * 1000;
    clearInterval(s.timer);
    s.timer = setInterval(tik, 100);
    tik();
  }

  function tik() {
    const sisa = Math.max(0, s.batas - Date.now());
    const detik = Math.ceil(sisa / 1000);
    $('waktu').textContent = detik;
    $('bar').style.width = (sisa / (cfg.waktu * 1000)) * 100 + '%';
    $('timer').classList.toggle('kritis', detik <= 5);
    if (sisa <= 0) habis();
  }

  // Pemain menyusun kata dengan tombol huruf, bukan mengetik di keyboard.
  function ketik(h) {
    if (s.kunci) return;
    const k = s.daftar[s.i];
    if (s.ketik.length >= k.word.length) return;
    s.ketik += h;
    tulisUbin();
    if (s.ketik.length === k.word.length) periksa();
  }

  function hapus() {
    if (s.kunci) return;
    if (s.ketik.length <= 1) return; // huruf bantuan di awal tidak bisa dihapus
    s.ketik = s.ketik.slice(0, -1);
    tulisUbin();
  }

  // Dipanggil otomatis saat semua ubin sudah terisi.
  // Nyawa hanya berkurang kalau kata hasil susunannya salah.
  function periksa() {
    const k = s.daftar[s.i];
    if (s.ketik === k.word) {
      menang();
      return;
    }

    s.nyawa--;
    gambarNyawa();
    pesan('Kata ' + s.ketik + ' salah. Sisa nyawa: ' + Math.max(0, s.nyawa) + '.');

    if (s.nyawa <= 0) {
      clearInterval(s.timer);
      s.kunci = true;
      bukaJawaban();
      pesan('Nyawa habis. Jawabannya ' + k.word + '.');
      setTimeout(() => akhiri(false, 'Nyawa habis.'), 900);
    } else {
      s.ketik = k.word[0]; // sisakan huruf bantuan, ubin lain dikosongkan
      tulisUbin();
    }
  }

  // Gambar isi ubin sesuai huruf yang sudah dipilih.
  function tulisUbin() {
    const k = s.daftar[s.i];
    [...k.word].forEach((c, i) => {
      const t = $('ubin').children[i];
      if (i < s.ketik.length) {
        t.textContent = s.ketik[i];
        t.classList.add('muncul');
      } else {
        t.textContent = '';
        t.classList.remove('muncul', 'kalah');
      }
    });
  }

  function menang() {
    clearInterval(s.timer);
    s.kunci = true;
    const sisaMs = Math.max(0, s.batas - Date.now());
    const poin = 100 + Math.ceil(sisaMs / 1000) * 5;
    s.skor += poin; s.benar++;
    s.total += (cfg.waktu * 1000 - sisaMs) / 1000;
    $('ubin').classList.add('menang');
    pesan('Benar! +' + poin + ' poin');
    setTimeout(lanjut, 1400);
  }

  function habis() {
    clearInterval(s.timer);
    s.kunci = true;
    s.total += cfg.waktu;
    s.nyawa--;
    gambarNyawa();
    bukaJawaban();
    pesan('Waktu habis. Jawabannya ' + s.daftar[s.i].word + '.');
    if (s.nyawa <= 0) setTimeout(() => akhiri(false, 'Waktu habis dan nyawa habis.'), 1600);
    else setTimeout(lanjut, 1800);
  }

  function bukaJawaban() {
    [...s.daftar[s.i].word].forEach((c, i) => {
      const t = $('ubin').children[i];
      if (!t.textContent) { t.textContent = c; t.classList.add('kalah'); }
    });
  }

  function lanjut() {
    s.i++;
    if (s.i >= cfg.jumlah) akhiri(true, 'Semua kata sudah dimainkan.');
    else kata();
  }

  function akhiri(menangGame, alasan) {
    clearInterval(s.timer);
    s.kunci = true;
    if (!menangGame) bukaJawaban();
    const m = Math.floor(s.total / 60), d = Math.round(s.total % 60);
    $('judul-akhir').textContent = menangGame ? 'Selesai!' : 'Game over';
    $('ringkas').textContent = menangGame ? alasan
      : alasan + ' Jawaban kata terakhir: ' + s.daftar[s.i].word + '.';
    $('skor').textContent = s.skor;
    $('benar').textContent = s.benar + ' dari ' + cfg.jumlah;
    $('total').textContent = m + ' menit ' + d + ' detik';
    $('overlay').hidden = false;
    $('main-lagi').focus();
  }

  function keluar() {
    clearInterval(s.timer);
    sessionStorage.removeItem('tk_username');
    sessionStorage.removeItem('tk_level');
    window.location.href = 'index.html';
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; // jangan ganggu Ctrl+C, dll
    if (s.kunci) return;                            // kata udah selesai / game over

    if (e.key === 'Backspace') {
      e.preventDefault();   // cegah browser "back"
      hapus();
      return;
    }

    if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
      ketik(e.key.toUpperCase());   // WORDS isinya huruf kapital
    }
  });

  $('hapus').addEventListener('click', hapus);
  $('main-lagi').addEventListener('click', mulai);
  $('keluar').addEventListener('click', keluar);
  $('keluar2').addEventListener('click', keluar);
  mulai();
}
